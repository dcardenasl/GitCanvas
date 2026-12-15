import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { ErrorMessage } from "../ErrorMessage";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  pushOffer,
  useConnectOrigin,
  usePushFirst,
} from "../../state/repoSetup";

/** What the remote controls need to know about the open repository. */
export interface RemoteControlsProps {
  readonly path: string;
  /** URL of `origin`, or `null` when the repository has none. */
  readonly originUrl: string | null;
  /** Whether the current branch has at least one commit. */
  readonly hasCommits: boolean;
  /** The current branch, or `null` when HEAD is detached. */
  readonly branch: string | null;
  /** Called after `origin` is connected so the owner can refresh its reads. */
  readonly onChanged?: () => void;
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
  hasCommits,
  branch,
  onChanged,
}: RemoteControlsProps) {
  const { t } = useTranslation("repoSetup");
  const [connecting, setConnecting] = useState(false);
  const [url, setUrl] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<"pushed" | "rejected" | null>(null);
  const [pushedTo, setPushedTo] = useState<{ branch: string; remote: string }>({
    branch: "",
    remote: "",
  });
  const connect = useConnectOrigin(path);
  const push = usePushFirst(path);

  const offer = pushOffer(originUrl, hasCommits);

  return (
    <div className="remote-controls">
      {originUrl === null ? (
        connecting ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = url.trim();
              if (trimmed === "" || connect.isPending) return;
              connect.mutate(trimmed, {
                onSuccess: () => {
                  setConnecting(false);
                  onChanged?.();
                },
              });
            }}
          >
            <label>
              {t("connect.urlLabel")}
              <input
                type="text"
                value={url}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  setUrl(event.target.value);
                }}
              />
            </label>
            <button
              type="submit"
              className="button button--primary"
              disabled={connect.isPending || url.trim() === ""}
            >
              {connect.isPending ? t("connect.busy") : t("connect.submit")}
            </button>
            <button
              type="button"
              className="button"
              disabled={connect.isPending}
              onClick={() => {
                setConnecting(false);
              }}
            >
              {t("actions.cancel", { ns: "common" })}
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="button"
            onClick={() => {
              setConnecting(true);
            }}
          >
            {t("connect.button")}
          </button>
        )
      ) : (
        <p>
          <span>{t("connect.originLabel")}: </span>
          <code title={t("connect.originNote")}>{originUrl}</code>
        </p>
      )}

      {connect.error !== null && (
        <div role="alert">
          <ErrorMessage error={connect.error} />
        </div>
      )}

      {offer === "needsCommit" && <p role="status">{t("push.needsCommit")}</p>}
      {offer === "ready" && branch !== null && (
        <button
          type="button"
          className="button"
          disabled={push.isPending}
          onClick={() => {
            setConfirming(true);
          }}
        >
          {push.isPending ? t("push.busy") : t("push.button")}
        </button>
      )}

      {push.error !== null && (
        <div role="alert">
          <ErrorMessage error={push.error} />
        </div>
      )}
      {notice === "pushed" && <p role="status">{t("push.pushed", pushedTo)}</p>}
      {notice === "rejected" && (
        <p role="alert">{t("push.rejected", pushedTo)}</p>
      )}

      {confirming && branch !== null && originUrl !== null && (
        <ConfirmDialog
          title={t("push.confirmTitle")}
          body={
            <p>
              <Trans
                t={t}
                i18nKey="push.confirmBody"
                values={{ branch, url: originUrl }}
                components={{ strong: <strong /> }}
              />
            </p>
          }
          confirmLabel={t("push.confirm")}
          onCancel={() => {
            setConfirming(false);
          }}
          onConfirm={() => {
            setConfirming(false);
            setNotice(null);
            push.mutate(undefined, {
              onSuccess: (outcome) => {
                if (outcome.kind === "Pushed") {
                  setPushedTo({
                    branch: outcome.branch,
                    remote: outcome.remote,
                  });
                  setNotice("pushed");
                  onChanged?.();
                } else {
                  setPushedTo({ branch: outcome.branch, remote: "" });
                  setNotice("rejected");
                }
              },
            });
          }}
        />
      )}
    </div>
  );
}
