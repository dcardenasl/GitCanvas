import { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { ErrorMessage } from "../ErrorMessage";
import {
  CreateRepositoryFailure,
  DEFAULT_PRIVATE,
  chooseOwner,
  isValidRepositoryName,
  suggestRepositoryName,
  summaryTarget,
  useConnectOrigin,
  useCreateRepository,
  useRepositoryOwners,
} from "../../state/repoSetup";

/** The folder to publish and what to do when the dialog ends. */
export interface NewRepositoryDialogProps {
  /** A folder that is already a repository the app may write to. */
  readonly path: string;
  /** Closes without creating anything, or after the user is done. */
  readonly onClose: () => void;
  /** Called once `origin` is connected, whether created or already existing. */
  readonly onConnected: (path: string) => void;
}

/**
 * Creates a GitHub repository for a local folder and connects it as `origin`.
 *
 * The name starts as the folder's, visibility starts private, and the summary
 * of what will happen is on screen before the create button can be pressed.
 */
export function NewRepositoryDialog({
  path,
  onClose,
  onConnected,
}: NewRepositoryDialogProps) {
  const { t } = useTranslation("repoSetup");
  const ref = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(() => suggestRepositoryName(path));
  const [isPrivate, setIsPrivate] = useState(DEFAULT_PRIVATE);
  const [selected, setSelected] = useState("");
  const [typed, setTyped] = useState("");
  const [existing, setExisting] = useState<string | null>(null);

  const owners = useRepositoryOwners(true);
  const create = useCreateRepository(path);
  const connect = useConnectOrigin(path);

  useEffect(() => {
    ref.current?.showModal();
    nameRef.current?.focus();
  }, []);

  const owner = chooseOwner(selected, typed);
  const valid = isValidRepositoryName(name);
  const working = create.isPending || connect.isPending;
  const failure =
    create.error instanceof CreateRepositoryFailure ? create.error : null;
  const connectUrl = existing ?? failure?.cloneUrl ?? null;

  function submit() {
    if (!valid || owners.data === undefined || working) return;
    create.mutate(
      { owner, name, isPrivate },
      {
        onSuccess: (outcome) => {
          if (outcome.status === "Created") onConnected(path);
          else setExisting(outcome.clone_url);
        },
      },
    );
  }

  function connectExisting(url: string) {
    connect.mutate(url, {
      onSuccess: () => {
        onConnected(path);
      },
    });
  }

  return (
    <dialog
      ref={ref}
      className="confirm"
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
        className="confirm__body"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {owners.isPending ? (
          <p role="status">{t("create.ownersLoading")}</p>
        ) : owners.error !== null ? (
          <div role="alert">
            <ErrorMessage error={owners.error} />
          </div>
        ) : (
          <>
            <p>
              <label>
                {t("create.ownerLabel")}
                <select
                  value={selected}
                  onChange={(event) => {
                    setSelected(event.target.value);
                  }}
                >
                  <option value="">
                    {t("create.accountOption", { login: owners.data.account })}
                  </option>
                  {owners.data.organizations.map((login) => (
                    <option key={login} value={login}>
                      {login}
                    </option>
                  ))}
                </select>
              </label>
            </p>
            <p>
              <label>
                {t("create.otherOrganization")}
                <input
                  type="text"
                  value={typed}
                  aria-describedby="new-repository-org-hint"
                  autoComplete="off"
                  onChange={(event) => {
                    setTyped(event.target.value);
                  }}
                />
              </label>
              <small id="new-repository-org-hint">
                {t("create.otherOrganizationHint")}
              </small>
            </p>
          </>
        )}
        <p>
          <label>
            {t("create.nameLabel")}
            <input
              ref={nameRef}
              type="text"
              value={name}
              aria-invalid={!valid}
              aria-describedby={valid ? undefined : "new-repository-name-hint"}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
          </label>
          {!valid && (
            <small id="new-repository-name-hint" role="alert">
              {t("create.nameInvalid")}
            </small>
          )}
        </p>
        <p>
          <label>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(event) => {
                setIsPrivate(event.target.checked);
              }}
            />
            {t("create.private")}
          </label>
        </p>
        {owners.data !== undefined && (
          <section aria-label={t("create.summaryTitle")}>
            <h3>{t("create.summaryTitle")}</h3>
            <p data-testid="new-repository-summary">
              <Trans
                t={t}
                i18nKey="create.summaryBody"
                values={{
                  target: summaryTarget(owner, owners.data.account, name),
                  visibility: isPrivate
                    ? t("create.visibilityPrivate")
                    : t("create.visibilityPublic"),
                }}
                components={{ strong: <strong /> }}
              />
            </p>
          </section>
        )}

        {existing !== null && <p role="status">{t("create.existsBody")}</p>}
        {failure?.cloneUrl != null && (
          <p role="alert">{t("create.localFailedBody")}</p>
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
              disabled={!valid || owners.data === undefined || working}
            >
              {create.isPending ? t("create.busy") : t("create.submit")}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
