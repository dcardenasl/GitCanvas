import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../Toolbar/ConfirmDialog";
import { ErrorMessage } from "../ErrorMessage";
import {
  stashTarget,
  useStashWrites,
  type StashNotice,
  type StashTarget,
} from "../../state/stashWrites";
import type { StashEntry } from "../../bindings";
import { BranchFromStashDialog } from "./BranchFromStashDialog";
import { SaveStashDialog } from "./SaveStashDialog";

/** Which controls to offer, and for which stash. */
export interface StashActionsProps {
  readonly root: string;
  /** The stash the apply, pop and discard controls act on; none offers only save. */
  readonly entry?: StashEntry | null;
  /** Message the save dialog starts with, usually the current branch. */
  readonly defaultMessage?: string;
  /** Offer the save control; rows of the list leave it to the section. */
  readonly showSave?: boolean;
  /** Show the result of the last write and the undo; once per screen. */
  readonly showStatus?: boolean;
}

type Dialog = "save" | "drop" | null;

function shortSha(id: string): string {
  return id.slice(0, 12);
}

/**
 * Save, apply, apply and remove, and discard for the stash writes.
 *
 * Every control is a button, so the keyboard operates all of them. Discarding
 * asks first, naming the stash by message and SHA, and focus goes back to the
 * control that asked once the dialog closes.
 */
export function StashActions({
  root,
  entry = null,
  defaultMessage = "WIP",
  showSave = true,
  showStatus = false,
}: StashActionsProps) {
  const { t } = useTranslation(["stash", "common"]);
  const writes = useStashWrites(root);
  const [dialog, setDialog] = useState<Dialog>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const target: StashTarget | null = entry === null ? null : stashTarget(entry);

  const open = (kind: Dialog, button: HTMLButtonElement) => {
    trigger.current = button;
    setDialog(kind);
  };
  const close = () => {
    setDialog(null);
    const button = trigger.current;
    // The dialog is still mounted for this frame; focus once it is gone.
    requestAnimationFrame(() => {
      if (button?.isConnected === true) button.focus();
    });
  };

  return (
    <div
      className="stash-actions"
      role="group"
      aria-label={t("actions.group")}
      aria-busy={writes.busy}
    >
      {showSave && (
        <button
          type="button"
          className="button"
          disabled={writes.busy}
          onClick={(event) => {
            open("save", event.currentTarget);
          }}
        >
          {t("actions.save")}
        </button>
      )}
      {target !== null && (
        <>
          <button
            type="button"
            className="button"
            disabled={writes.busy}
            onClick={() => {
              void writes.apply(target);
            }}
          >
            {t("actions.apply")}
          </button>
          <button
            type="button"
            className="button"
            disabled={writes.busy}
            onClick={() => {
              void writes.pop(target);
            }}
          >
            {t("actions.pop")}
          </button>
          <button
            type="button"
            className="button button--destructive"
            disabled={writes.busy}
            onClick={(event) => {
              open("drop", event.currentTarget);
            }}
          >
            {t("actions.drop")}
          </button>
        </>
      )}
      {showStatus && <StashStatus root={root} />}
      {dialog === "save" && (
        <SaveStashDialog
          defaultMessage={defaultMessage}
          busy={writes.busy}
          onCancel={close}
          onSave={(message, includeUntracked) => {
            void writes.save(message, includeUntracked).then(close);
          }}
        />
      )}
      {dialog === "drop" && target !== null && (
        <ConfirmDialog
          title={t("actions.dropTitle")}
          destructive
          confirmLabel={t("actions.dropConfirm")}
          body={
            <>
              <p>{target.message ?? t("noMessage")}</p>
              <p>
                <code title={target.id}>
                  {t("actions.dropSha", { sha: shortSha(target.id) })}
                </code>
              </p>
              <p>{t("actions.dropHint")}</p>
            </>
          }
          onCancel={close}
          onConfirm={() => {
            void writes.drop(target).then(close);
          }}
        />
      )}
    </div>
  );
}

function noticeText(
  notice: StashNotice,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  const content = notice.content;
  switch (content.code) {
    case "refused":
      return t(`actions.notice.refused_${content.reason}`);
    case "branched":
      return t(
        content.savedLocal
          ? "actions.notice.branchedSaved"
          : "actions.notice.branched",
        { branch: content.branch },
      );
    case "failed":
      return t("actions.notice.failed");
    default:
      return t(`actions.notice.${content.code}`, content);
  }
}

/** The last write's result, the undo while the dropped object exists, and the branch way out. */
export function StashStatus({ root }: { readonly root: string }) {
  const { t } = useTranslation(["stash", "common"]);
  const writes = useStashWrites(root);
  const [branching, setBranching] = useState(false);
  const offerButton = useRef<HTMLButtonElement>(null);
  const { notice, undo, branchOffer } = writes;
  if (notice === null && undo === null && branchOffer === null) return null;
  const closeBranch = () => {
    setBranching(false);
    requestAnimationFrame(() => {
      offerButton.current?.focus();
    });
  };
  return (
    <div className="stash-actions__status">
      {notice !== null && (
        <p role={notice.tone === "error" ? "alert" : "status"}>
          {noticeText(notice, t as never)}
        </p>
      )}
      {notice?.content.code === "failed" && (
        <ErrorMessage error={notice.content.error} />
      )}
      {branchOffer !== null && (
        <button
          ref={offerButton}
          type="button"
          className="button"
          disabled={writes.busy}
          onClick={() => {
            setBranching(true);
          }}
        >
          {t("actions.branchOffer")}
        </button>
      )}
      {undo !== null && (
        <button
          type="button"
          className="button"
          disabled={writes.busy}
          onClick={() => {
            void writes.undoDrop();
          }}
        >
          {t("actions.undo")}
        </button>
      )}
      <button
        type="button"
        className="button"
        onClick={() => {
          writes.clearNotice();
          writes.dismissUndo();
          writes.dismissBranchOffer();
        }}
      >
        {t("actions.dismiss")}
      </button>
      {branching && branchOffer !== null && (
        <BranchFromStashDialog
          offer={branchOffer}
          busy={writes.busy}
          onCancel={closeBranch}
          onCreate={(name) => {
            void writes.branchFrom(name).then(() => {
              setBranching(false);
            });
          }}
        />
      )}
    </div>
  );
}
