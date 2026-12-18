import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  forgetGithubToken,
  forgetGitlabToken,
  hasGithubToken,
  hasGitlabToken,
  openExternalUrl,
  storeGithubToken,
  storeGitlabToken,
} from "../../lib/ipc";
import { queryKeys } from "../../state/queryKeys";
import { ErrorMessage } from "../ErrorMessage";

type Provider = "github" | "gitlab";
type AccountStatus = "loading" | "saved" | "missing" | "error";

const TOKEN_CREATION_URL: Record<Provider, string> = {
  github:
    "https://github.com/settings/tokens/new?description=GitCanvas&scopes=repo",
  gitlab:
    "https://gitlab.com/-/user_settings/personal_access_tokens?name=GitCanvas&scopes=read_api",
};

const TOKEN_PLACEHOLDER: Record<Provider, string> = {
  github: "ghp_…",
  gitlab: "glpat-…",
};

/** Provider-scoped keychain settings. Secrets remain in this transient form. */
export function AccountsControl() {
  const { t } = useTranslation("shell");
  const queryClient = useQueryClient();
  const tokenId = useId();
  const [status, setStatus] = useState<Record<Provider, AccountStatus>>({
    github: "loading",
    gitlab: "loading",
  });
  const [tokens, setTokens] = useState<Record<Provider, string>>({
    github: "",
    gitlab: "",
  });
  const [editing, setEditing] = useState<Record<Provider, boolean>>({
    github: false,
    gitlab: false,
  });
  const [busy, setBusy] = useState<Provider | null>(null);
  const [confirmingForget, setConfirmingForget] = useState<Provider | null>(
    null,
  );
  const [error, setError] = useState<Partial<Record<Provider, unknown>>>({});

  useEffect(() => {
    let current = true;
    void Promise.allSettled([hasGithubToken(), hasGitlabToken()]).then(
      ([github, gitlab]) => {
        if (!current) return;
        setStatus({
          github:
            github.status === "fulfilled"
              ? github.value
                ? "saved"
                : "missing"
              : "error",
          gitlab:
            gitlab.status === "fulfilled"
              ? gitlab.value
                ? "saved"
                : "missing"
              : "error",
        });
      },
    );
    return () => {
      current = false;
    };
  }, []);

  async function invalidateProviderQueries(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.github() }),
      queryClient.invalidateQueries({ queryKey: ["repository-owners"] }),
      queryClient.invalidateQueries({ queryKey: ["releases"] }),
    ]);
  }

  async function save(provider: Provider): Promise<void> {
    const token = tokens[provider].trim();
    if (!token) return;
    setBusy(provider);
    setError((current) => ({ ...current, [provider]: undefined }));
    try {
      if (provider === "github") await storeGithubToken(token);
      else await storeGitlabToken(token);
      setTokens((value) => ({ ...value, [provider]: "" }));
      setEditing((value) => ({ ...value, [provider]: false }));
      setStatus((value) => ({ ...value, [provider]: "saved" }));
      await invalidateProviderQueries();
    } catch (cause) {
      setError((current) => ({ ...current, [provider]: cause }));
    } finally {
      setBusy(null);
    }
  }

  async function forget(provider: Provider): Promise<void> {
    setBusy(provider);
    setError((current) => ({ ...current, [provider]: undefined }));
    try {
      if (provider === "github") await forgetGithubToken();
      else await forgetGitlabToken();
      setConfirmingForget(null);
      setEditing((value) => ({ ...value, [provider]: false }));
      setStatus((value) => ({ ...value, [provider]: "missing" }));
      await invalidateProviderQueries();
    } catch (cause) {
      setError((current) => ({ ...current, [provider]: cause }));
    } finally {
      setBusy(null);
    }
  }

  function openTokenPage(provider: Provider): void {
    setError((current) => ({ ...current, [provider]: undefined }));
    void openExternalUrl(TOKEN_CREATION_URL[provider]).catch(
      (cause: unknown) => {
        setError((current) => ({ ...current, [provider]: cause }));
      },
    );
  }

  return (
    <section
      className="accounts-control"
      aria-labelledby="accounts-control-title"
    >
      <h2 id="accounts-control-title" className="accounts-control__title">
        {t("accounts.title")}
      </h2>
      {(["github", "gitlab"] as const).map((provider) => {
        const isSaved = status[provider] === "saved";
        const showForm = !isSaved || editing[provider];
        const providerName = t(`accounts.${provider}`);

        return (
          <div className="accounts-control__row" key={provider}>
            <div className="accounts-control__heading">
              <strong>{providerName}</strong>
              <span
                className={
                  isSaved
                    ? "accounts-control__badge accounts-control__badge--saved"
                    : "accounts-control__badge"
                }
                role={status[provider] === "error" ? "alert" : "status"}
              >
                {t(`accounts.status.${status[provider]}`)}
              </span>
            </div>

            {isSaved && !editing[provider] ? (
              <div className="accounts-control__actions">
                <button
                  type="button"
                  className="button"
                  disabled={busy !== null}
                  onClick={() => {
                    setConfirmingForget(null);
                    setEditing((value) => ({ ...value, [provider]: true }));
                  }}
                >
                  {t("accounts.change")}
                </button>
                {confirmingForget === provider ? (
                  <>
                    <button
                      type="button"
                      className="button button--destructive"
                      disabled={busy !== null}
                      onClick={() => void forget(provider)}
                    >
                      {t("accounts.confirmForget")}
                    </button>
                    <button
                      type="button"
                      className="button"
                      disabled={busy !== null}
                      onClick={() => {
                        setConfirmingForget(null);
                      }}
                    >
                      {t("accounts.cancel")}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="button button--danger-subtle"
                    disabled={busy !== null}
                    onClick={() => {
                      setConfirmingForget(provider);
                    }}
                  >
                    {t("accounts.forget")}
                  </button>
                )}
              </div>
            ) : (
              showForm && (
                <>
                  <button
                    type="button"
                    className="button button--accent accounts-control__guide"
                    disabled={busy !== null}
                    onClick={() => {
                      openTokenPage(provider);
                    }}
                  >
                    {t("accounts.createToken", { provider: providerName })}
                  </button>
                  <label
                    className="accounts-control__input-label"
                    htmlFor={`${tokenId}-${provider}`}
                  >
                    {t("accounts.tokenLabel", { provider: providerName })}
                  </label>
                  <div className="accounts-control__editor">
                    <input
                      id={`${tokenId}-${provider}`}
                      type="password"
                      autoComplete="off"
                      placeholder={TOKEN_PLACEHOLDER[provider]}
                      value={tokens[provider]}
                      onChange={(event) => {
                        const token = event.currentTarget.value;
                        setTokens((value) => ({
                          ...value,
                          [provider]: token,
                        }));
                      }}
                    />
                    <button
                      type="button"
                      className="button button--primary"
                      disabled={busy !== null || !tokens[provider].trim()}
                      onClick={() => void save(provider)}
                    >
                      {busy === provider
                        ? t("accounts.saving")
                        : t("accounts.save")}
                    </button>
                    {isSaved && (
                      <button
                        type="button"
                        className="button"
                        disabled={busy !== null}
                        onClick={() => {
                          setEditing((value) => ({
                            ...value,
                            [provider]: false,
                          }));
                          setTokens((value) => ({
                            ...value,
                            [provider]: "",
                          }));
                        }}
                      >
                        {t("accounts.cancel")}
                      </button>
                    )}
                  </div>
                </>
              )
            )}

            {error[provider] !== undefined && (
              <div className="accounts-control__error" role="alert">
                <ErrorMessage error={error[provider]} />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
