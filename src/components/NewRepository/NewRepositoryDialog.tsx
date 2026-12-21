import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { ErrorMessage } from "../ErrorMessage";
import { useOpenFolder } from "../AppShell/useOpenFolder";
import { openExternalUrl, storeGithubToken } from "../../lib/ipc";
import { queryKeys } from "../../state/queryKeys";
import {
  CreateRepositoryFailure,
  DEFAULT_PRIVATE,
  OTHER_ORGANIZATION_VALUE,
  isValidRepositoryName,
  resolveSelectedOwner,
  suggestRepositoryName,
  summaryTarget,
  useConnectOrigin,
  useCreateRepository,
  useInitRepository,
  useRepositoryOwners,
  type NewRepositoryMode,
} from "../../state/repoSetup";
import "./NewRepositoryDialog.css";

/** What the new repository dialog needs and what it notifies when finished. */
export interface NewRepositoryDialogProps {
  /** Optional preselected folder path (primarily for tests or future callers). */
  readonly initialPath?: string;
  /** Closes without creating anything, or after the user cancels. */
  readonly onClose: () => void;
  /** Called once the local repository (and optional `origin`) is ready to open. */
  readonly onCompleted: (path: string) => void;
}

/**
 * Guides creating a local Git repository and, optionally, publishing it to GitHub.
 *
 * Does not touch the disk until the user confirms the final action.
 */
export function NewRepositoryDialog({
  initialPath = "",
  onClose,
  onCompleted,
}: NewRepositoryDialogProps) {
  const { t } = useTranslation("repoSetup");
  const ref = useRef<HTMLDialogElement>(null);
  const folderButtonRef = useRef<HTMLButtonElement>(null);

  const [folderPath, setFolderPath] = useState(initialPath);
  const [mode, setMode] = useState<NewRepositoryMode>("local");
  const [name, setName] = useState(() =>
    initialPath === "" ? "" : suggestRepositoryName(initialPath),
  );
  const [nameEdited, setNameEdited] = useState(false);
  const [isPrivate, setIsPrivate] = useState(DEFAULT_PRIVATE);
  const [selectedOwner, setSelectedOwner] = useState("");
  const [typedOrg, setTypedOrg] = useState("");
  const [initializedPath, setInitializedPath] = useState<string | null>(null);
  const [existing, setExisting] = useState<string | null>(null);
  const [inlineToken, setInlineToken] = useState("");

  const queryClient = useQueryClient();
  const init = useInitRepository();
  const owners = useRepositoryOwners(mode === "github");
  const create = useCreateRepository(folderPath);
  const connect = useConnectOrigin(folderPath);
  const saveToken = useMutation({
    mutationFn: (value: string) => storeGithubToken(value.trim()),
    onSuccess: async () => {
      setInlineToken("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.github() }),
        queryClient.invalidateQueries({ queryKey: ["repository-owners"] }),
      ]);
    },
  });

  const folderPicker = useOpenFolder((selected) => {
    setFolderPath(selected);
    if (!nameEdited) {
      setName(suggestRepositoryName(selected));
    }
    if (selected !== initializedPath) {
      setInitializedPath(null);
      setExisting(null);
    }
    init.reset();
    create.reset();
    connect.reset();
    return Promise.resolve();
  });

  useEffect(() => {
    ref.current?.showModal();
    folderButtonRef.current?.focus();
  }, []);

  const wasChoosing = useRef(false);
  useEffect(() => {
    if (folderPicker.phase === "choosing") {
      wasChoosing.current = true;
    } else if (wasChoosing.current && folderPicker.phase === "idle") {
      wasChoosing.current = false;
      folderButtonRef.current?.focus();
    }
  }, [folderPicker.phase]);

  const isGithub = mode === "github";
  const resolvedOwner = resolveSelectedOwner(selectedOwner, typedOrg);
  const validName = isValidRepositoryName(name);
  const working =
    init.isPending ||
    create.isPending ||
    connect.isPending ||
    saveToken.isPending ||
    folderPicker.phase !== "idle";
  const failure =
    create.error instanceof CreateRepositoryFailure ? create.error : null;
  const connectUrl = existing ?? failure?.cloneUrl ?? null;

  const canSubmit =
    folderPath !== "" &&
    !working &&
    (!isGithub ||
      (validName && owners.data !== undefined && resolvedOwner !== null));

  async function submit() {
    if (!canSubmit) return;
    if (!isGithub) {
      init.mutate(folderPath, {
        onSuccess: () => {
          onCompleted(folderPath);
        },
      });
      return;
    }
    if (resolvedOwner === null) return;
    try {
      if (initializedPath !== folderPath) {
        await init.mutateAsync(folderPath);
        setInitializedPath(folderPath);
      }
    } catch {
      return;
    }
    create.mutate(
      { path: folderPath, owner: resolvedOwner, name, isPrivate },
      {
        onSuccess: (outcome) => {
          if (outcome.status === "AlreadyExists") {
            setExisting(outcome.clone_url);
          } else if (outcome.origin.status === "Connected") {
            onCompleted(folderPath);
          } else {
            setExisting(outcome.origin.url);
          }
        },
      },
    );
  }

  function connectExisting(url: string) {
    if (folderPath === "" || working) return;
    connect.mutate(
      { path: folderPath, url },
      {
        onSuccess: (outcome) => {
          if (outcome.status === "Connected") onCompleted(folderPath);
          else setExisting(outcome.url);
        },
      },
    );
  }

  const primaryLabel = init.isPending
    ? t("create.busyInit")
    : create.isPending
      ? t("create.busy")
      : isGithub
        ? t("create.submit")
        : t("create.submitLocal");

  return (
    <dialog
      ref={ref}
      className="confirm new-repo-dialog"
      aria-labelledby="new-repository-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!working) onClose();
      }}
    >
      <h2 id="new-repository-title" className="confirm__title">
        {t("create.title")}
      </h2>
      <form
        className="new-repo-dialog__form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <section className="new-repo-dialog__section">
          <span className="new-repo-dialog__label" id="new-repo-folder-label">
            {t("create.folderLabel")}
          </span>
          <div className="new-repo-dialog__folder-row">
            <span
              className={
                folderPath === ""
                  ? "new-repo-dialog__path new-repo-dialog__path--empty"
                  : "new-repo-dialog__path"
              }
              title={folderPath === "" ? undefined : folderPath}
              aria-labelledby="new-repo-folder-label"
            >
              {folderPath === "" ? t("create.folderMissing") : folderPath}
            </span>
            <button
              ref={folderButtonRef}
              type="button"
              className={folderPath === "" ? "button button--accent" : "button"}
              disabled={working}
              onClick={folderPicker.choose}
            >
              {folderPicker.phase === "choosing"
                ? t("library.choosing")
                : folderPath === ""
                  ? t("create.chooseFolder")
                  : t("create.changeFolder")}
            </button>
          </div>
          {folderPicker.error !== null && (
            <div role="alert">
              <ErrorMessage error={folderPicker.error.cause} />
            </div>
          )}
        </section>

        <fieldset className="new-repo-dialog__modes">
          <legend className="new-repo-dialog__label">
            {t("create.modeLabel")}
          </legend>
          <label
            className={
              mode === "local"
                ? "new-repo-dialog__mode new-repo-dialog__mode--selected"
                : "new-repo-dialog__mode"
            }
          >
            <input
              type="radio"
              name="new-repository-mode"
              value="local"
              checked={mode === "local"}
              disabled={working}
              onChange={() => {
                setMode("local");
              }}
            />
            <span className="new-repo-dialog__mode-text">
              <strong>{t("create.modeLocal")}</strong>
              <small>{t("create.modeLocalHint")}</small>
            </span>
          </label>
          <label
            className={
              mode === "github"
                ? "new-repo-dialog__mode new-repo-dialog__mode--selected"
                : "new-repo-dialog__mode"
            }
          >
            <input
              type="radio"
              name="new-repository-mode"
              value="github"
              checked={mode === "github"}
              disabled={working}
              onChange={() => {
                setMode("github");
              }}
            />
            <span className="new-repo-dialog__mode-text">
              <strong>{t("create.modeGithub")}</strong>
              <small>{t("create.modeGithubHint")}</small>
            </span>
          </label>
        </fieldset>

        {isGithub && (
          <div className="new-repo-dialog__github">
            {owners.isPending ? (
              <p role="status" className="new-repo-dialog__status">
                {t("create.ownersLoading")}
              </p>
            ) : owners.error !== null ? (
              <div role="alert" className="new-repo-dialog__auth-recovery">
                <ErrorMessage error={owners.error} />
                <div>
                  <button
                    type="button"
                    className="button button--accent"
                    disabled={working}
                    onClick={() => {
                      void openExternalUrl(
                        "https://github.com/settings/tokens/new?description=GitCanvas&scopes=repo",
                      );
                    }}
                  >
                    {t("create.createToken")}
                  </button>
                </div>
                <div className="new-repo-dialog__token-row">
                  <input
                    className="new-repo-dialog__control"
                    type="password"
                    autoComplete="off"
                    placeholder={t("create.tokenPlaceholder")}
                    aria-label={t("create.tokenLabel")}
                    value={inlineToken}
                    disabled={working}
                    onChange={(event) => {
                      setInlineToken(event.target.value);
                    }}
                  />
                  <button
                    type="button"
                    className="button button--primary"
                    disabled={working || inlineToken.trim() === ""}
                    onClick={() => {
                      saveToken.mutate(inlineToken);
                    }}
                  >
                    {saveToken.isPending
                      ? t("create.connectingToken")
                      : t("create.connectToken")}
                  </button>
                </div>
                {saveToken.error !== null && (
                  <div role="alert">
                    <ErrorMessage error={saveToken.error} />
                  </div>
                )}
              </div>
            ) : (
              <div className="new-repo-dialog__field">
                <label className="new-repo-dialog__label">
                  {t("create.ownerLabel")}
                  <select
                    className="new-repo-dialog__control"
                    value={selectedOwner}
                    disabled={working}
                    onChange={(event) => {
                      setSelectedOwner(event.target.value);
                    }}
                  >
                    <option value="">
                      {t("create.accountOption", {
                        login: owners.data.account,
                      })}
                    </option>
                    {owners.data.organizations.map((login) => (
                      <option key={login} value={login}>
                        {login}
                      </option>
                    ))}
                    <option value={OTHER_ORGANIZATION_VALUE}>
                      {t("create.otherOrganizationOption")}
                    </option>
                  </select>
                </label>
                {selectedOwner === OTHER_ORGANIZATION_VALUE && (
                  <div className="new-repo-dialog__subfield">
                    <label className="new-repo-dialog__label">
                      {t("create.otherOrganization")}
                      <input
                        className="new-repo-dialog__control"
                        type="text"
                        value={typedOrg}
                        disabled={working}
                        aria-describedby="new-repository-org-hint"
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) => {
                          setTypedOrg(event.target.value);
                        }}
                      />
                    </label>
                    <small
                      id="new-repository-org-hint"
                      className="new-repo-dialog__hint"
                    >
                      {t("create.otherOrganizationHint")}
                    </small>
                  </div>
                )}
              </div>
            )}

            <div className="new-repo-dialog__field">
              <label className="new-repo-dialog__label">
                {t("create.nameLabel")}
                <input
                  className="new-repo-dialog__control"
                  type="text"
                  value={name}
                  disabled={working}
                  aria-invalid={name !== "" && !validName}
                  aria-describedby={
                    validName ? undefined : "new-repository-name-hint"
                  }
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => {
                    setNameEdited(true);
                    setName(event.target.value);
                  }}
                />
              </label>
              {name !== "" && !validName && (
                <small
                  id="new-repository-name-hint"
                  className="new-repo-dialog__error-hint"
                  role="alert"
                >
                  {t("create.nameInvalid")}
                </small>
              )}
            </div>

            <label className="new-repo-dialog__checkbox">
              <input
                type="checkbox"
                checked={isPrivate}
                disabled={working}
                onChange={(event) => {
                  setIsPrivate(event.target.checked);
                }}
              />
              <span>{t("create.private")}</span>
            </label>
          </div>
        )}

        {folderPath !== "" && (!isGithub || owners.data !== undefined) && (
          <section
            className="new-repo-dialog__summary"
            aria-label={t("create.summaryTitle")}
          >
            <h3 className="new-repo-dialog__summary-title">
              {t("create.summaryTitle")}
            </h3>
            <p
              className="new-repo-dialog__summary-body"
              data-testid="new-repository-summary"
            >
              {isGithub && owners.data !== undefined ? (
                <Trans
                  t={t}
                  i18nKey="create.summaryBody"
                  values={{
                    target:
                      resolvedOwner === null
                        ? name
                        : summaryTarget(
                            resolvedOwner,
                            owners.data.account,
                            name,
                          ),
                    visibility: isPrivate
                      ? t("create.visibilityPrivate")
                      : t("create.visibilityPublic"),
                  }}
                  components={{ strong: <strong /> }}
                />
              ) : (
                <Trans
                  t={t}
                  i18nKey="create.summaryLocalBody"
                  values={{ folder: folderPath }}
                  components={{ strong: <strong /> }}
                />
              )}
            </p>
          </section>
        )}

        {init.error !== null && (
          <div role="alert">
            <ErrorMessage error={init.error} />
          </div>
        )}
        {existing !== null && (
          <p role="status" className="new-repo-dialog__status">
            {t("create.existsBody")}
          </p>
        )}
        {failure?.cloneUrl != null && (
          <p role="alert" className="new-repo-dialog__error-hint">
            {t("create.localFailedBody")}
          </p>
        )}
        {failure !== null && failure.cloneUrl === null && (
          <div role="alert">
            <ErrorMessage error={failure} />
          </div>
        )}
        {connect.error !== null && (
          <div role="alert">
            <ErrorMessage error={connect.error} />
          </div>
        )}

        <div className="confirm__actions">
          <button
            type="button"
            className="button"
            disabled={working}
            onClick={onClose}
          >
            {t("actions.cancel", { ns: "common" })}
          </button>
          {connectUrl !== null ? (
            <button
              type="button"
              className="button button--primary"
              disabled={working}
              onClick={() => {
                connectExisting(connectUrl);
              }}
            >
              {connect.isPending
                ? t("connect.busy")
                : t("create.connectExisting")}
            </button>
          ) : (
            <button
              type="submit"
              className="button button--primary"
              disabled={!canSubmit}
            >
              {primaryLabel}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
