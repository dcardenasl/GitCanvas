import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { hasGithubToken, listGithubRepositories } from "../../lib/ipc";
import { queryKeys } from "../../state/queryKeys";
import { useConnectOrigin } from "../../state/repoSetup";
import { ErrorMessage } from "../ErrorMessage";
import "./RemoteControls.css";

/** What the remote controls need to know about the open repository. */
export interface RemoteControlsProps {
  readonly path: string;
  /** URL of `origin`, or `null` when the repository has none. */
  readonly originUrl: string | null;
  /** A missing read or failed read must not be treated as an absent origin. */
  readonly canConnect?: boolean;
  /** Called after `origin` is connected so the owner can refresh its reads. */
  readonly onChanged?: () => void;
}

type ConnectMode = "github" | "manual";

function ConnectRemoteDialog({
  path,
  onClose,
  onConnected,
}: {
  readonly path: string;
  readonly onClose: () => void;
  readonly onConnected: () => void;
}) {
  const { t } = useTranslation("repoSetup");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [modeOverride, setModeOverride] = useState<ConnectMode | null>(null);
  const [search, setSearch] = useState("");
  const [url, setUrl] = useState("");
  const [existingOrigin, setExistingOrigin] = useState<string | null>(null);
  const connect = useConnectOrigin(path);

  const signedIn = useQuery({
    queryKey: queryKeys.githubToken(),
    queryFn: hasGithubToken,
  });

  const githubEnabled = signedIn.data === true;
  const repositories = useQuery({
    queryKey: queryKeys.githubRepositories(),
    enabled: githubEnabled,
    queryFn: listGithubRepositories,
  });

  const mode: ConnectMode =
    modeOverride ?? (githubEnabled ? "github" : "manual");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const filtered = useMemo(() => {
    const list = repositories.data?.repositories ?? [];
    const query = search.trim().toLowerCase();
    if (query === "") return list;
    return list.filter(
      (repo) =>
        repo.full_name.toLowerCase().includes(query) ||
        (repo.description?.toLowerCase().includes(query) ?? false),
    );
  }, [repositories.data?.repositories, search]);

  function connectAddress(address: string) {
    const trimmed = address.trim();
    if (trimmed === "" || connect.isPending) return;
    connect.mutate(trimmed, {
      onSuccess: (outcome) => {
        if (outcome.status === "Connected") onConnected();
        else setExistingOrigin(outcome.url);
      },
    });
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm remote-dialog"
      aria-labelledby="connect-remote-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!connect.isPending) onClose();
      }}
    >
      <h2 id="connect-remote-title" className="confirm__title">
        {t("connect.dialogTitle")}
      </h2>
      {existingOrigin !== null && (
        <p role="status">
          {t("connect.originExists", { url: existingOrigin })}
        </p>
      )}
      <div className="remote-dialog__body">
        {githubEnabled && (
          <div className="remote-dialog__tabs" role="group">
            <button
              type="button"
              className="button remote-dialog__tab"
              aria-pressed={mode === "github"}
              onClick={() => {
                setModeOverride("github");
              }}
            >
              {t("connect.modeGithub")}
            </button>
            <button
              type="button"
              className="button remote-dialog__tab"
              aria-pressed={mode === "manual"}
              onClick={() => {
                setModeOverride("manual");
              }}
            >
              {t("connect.modeManual")}
            </button>
          </div>
        )}

        {mode === "github" && githubEnabled ? (
          <>
            <label className="remote-dialog__field">
              {t("connect.searchLabel")}
              <input
                type="search"
                className="remote-dialog__input"
                value={search}
                placeholder={t("connect.searchPlaceholder")}
                onChange={(event) => {
                  setSearch(event.target.value);
                }}
              />
            </label>
            {repositories.isPending ? (
              <p className="remote-dialog__status" role="status">
                {t("connect.loadingGithub")}
              </p>
            ) : repositories.error !== null ? (
              <div role="alert">
                <ErrorMessage error={repositories.error} />
              </div>
            ) : filtered.length === 0 ? (
              <p className="remote-dialog__status">
                {t("connect.emptyGithub")}
              </p>
            ) : (
              <ul className="remote-dialog__list">
                {filtered.map((repo) => (
                  <li key={repo.full_name} className="remote-dialog__item">
                    <div className="remote-dialog__repo-info">
                      <span
                        className="remote-dialog__repo"
                        title={repo.full_name}
                      >
                        {repo.full_name}
                      </span>
                      <span className="remote-dialog__branch">
                        {repo.default_branch}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button button--primary"
                      disabled={connect.isPending}
                      onClick={() => {
                        connectAddress(
                          `https://github.com/${repo.full_name}.git`,
                        );
                      }}
                    >
                      {connect.isPending
                        ? t("connect.busy")
                        : t("connect.submit")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <form
            id="connect-remote-manual-form"
            onSubmit={(event) => {
              event.preventDefault();
              connectAddress(url);
            }}
          >
            <label className="remote-dialog__field">
              {t("connect.urlLabel")}
              <input
                className="remote-dialog__input"
                type="text"
                value={url}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  setUrl(event.target.value);
                }}
              />
            </label>
          </form>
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
            disabled={connect.isPending}
            onClick={onClose}
          >
            {t("actions.cancel", { ns: "common" })}
          </button>
          {mode === "manual" && (
            <button
              type="submit"
              form="connect-remote-manual-form"
              className="button button--primary"
              disabled={connect.isPending || url.trim() === ""}
            >
              {connect.isPending ? t("connect.busy") : t("connect.submit")}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

/**
 * `owner/repository` from an HTTPS or SSH remote URL (without `.git`), or the
 * URL itself when it does not have that shape.
 */
function shortRemote(url: string): string {
  const match =
    /^(?:https?:\/\/[^/]+\/|ssh:\/\/[^/]+\/|[^@/\s]+@[^:/\s]+:)([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(
      url.trim(),
    );
  const owner = match?.[1];
  const repository = match?.[2];
  return owner !== undefined && repository !== undefined
    ? `${owner}/${repository}`
    : url;
}

/**
 * Connect-remote and first-push controls.
 *
 * Without `origin` it offers to connect one; with `origin` it shows the URL
 * read-only (changing it is a later version). The first push is offered only
 * when the branch has a commit, and always asks before uploading.
 */
export function RemoteControls({
  path,
  originUrl,
  canConnect = true,
  onChanged,
}: RemoteControlsProps) {
  const { t } = useTranslation("repoSetup");
  const [connecting, setConnecting] = useState(false);

  return (
    <div className="remote-controls">
      {originUrl === null && canConnect ? (
        <button
          type="button"
          className="button"
          onClick={() => {
            setConnecting(true);
          }}
        >
          {t("connect.button")}
        </button>
      ) : (
        <p
          className="remote-controls__origin"
          title={`${originUrl ?? ""} — ${t("connect.originNote")}`}
        >
          <span>{t("connect.originLabel")}</span>
          <span className="remote-controls__detail">
            {": "}
            <code>{originUrl === null ? "" : shortRemote(originUrl)}</code>
          </span>
        </p>
      )}

      {connecting && (
        <ConnectRemoteDialog
          path={path}
          onClose={() => {
            setConnecting(false);
          }}
          onConnected={() => {
            setConnecting(false);
            onChanged?.();
          }}
        />
      )}
    </div>
  );
}
