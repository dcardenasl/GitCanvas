import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  forgetGithubToken,
  forgetGitlabToken,
  hasGithubToken,
  hasGitlabToken,
  storeGithubToken,
  storeGitlabToken,
} from "../../lib/ipc";

type Provider = "github" | "gitlab";
type AccountStatus = "loading" | "saved" | "missing" | "error";

/** Provider-scoped keychain settings. Secrets remain in this transient form. */
export function AccountsControl() {
  const { t } = useTranslation("shell");
  const tokenId = useId();
  const [status, setStatus] = useState<Record<Provider, AccountStatus>>({
    github: "loading",
    gitlab: "loading",
  });
  const [tokens, setTokens] = useState<Record<Provider, string>>({
    github: "",
    gitlab: "",
  });
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<Provider | null>(null);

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

  async function save(provider: Provider): Promise<void> {
    const token = tokens[provider].trim();
    if (!token) return;
    setBusy(provider);
    setError(null);
    try {
      if (provider === "github") await storeGithubToken(token);
      else await storeGitlabToken(token);
      setTokens((value) => ({ ...value, [provider]: "" }));
      setStatus((value) => ({ ...value, [provider]: "saved" }));
    } catch {
      setError(provider);
    } finally {
      setBusy(null);
    }
  }

  async function forget(provider: Provider): Promise<void> {
    setBusy(provider);
    setError(null);
    try {
      if (provider === "github") await forgetGithubToken();
      else await forgetGitlabToken();
      setStatus((value) => ({ ...value, [provider]: "missing" }));
    } catch {
      setError(provider);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      className="accounts-control"
      aria-labelledby="accounts-control-title"
    >
      <h2 id="accounts-control-title" className="accounts-control__title">
        {t("accounts.title")}
      </h2>
      {(["github", "gitlab"] as const).map((provider) => (
        <div className="accounts-control__row" key={provider}>
          <div className="accounts-control__heading">
            <strong>{t(`accounts.${provider}`)}</strong>
            <span role={status[provider] === "error" ? "alert" : "status"}>
              {t(`accounts.status.${status[provider]}`)}
            </span>
          </div>
          <label
            className="accounts-control__input-label"
            htmlFor={`${tokenId}-${provider}`}
          >
            {t("accounts.tokenLabel", { provider: t(`accounts.${provider}`) })}
          </label>
          <div className="accounts-control__editor">
            <input
              id={`${tokenId}-${provider}`}
              type="password"
              autoComplete="off"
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
              className="button"
              disabled={busy !== null || !tokens[provider].trim()}
              onClick={() => void save(provider)}
            >
              {busy === provider ? t("accounts.saving") : t("accounts.save")}
            </button>
            {status[provider] === "saved" && (
              <button
                type="button"
                className="button"
                disabled={busy !== null}
                onClick={() => void forget(provider)}
              >
                {t("accounts.forget")}
              </button>
            )}
          </div>
          {error === provider && (
            <p className="accounts-control__error" role="alert">
              {t("accounts.error")}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}
