import {
  useEffect,
  useId,
  useRef,
  useState,
  type SyntheticEvent,
  type ReactNode,
} from "react";
import { Trans, useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import type { BranchDeletionPreview } from "../../bindings";
import type { BlockedCheckout } from "../../state/gitActionState";
import type { GitActions } from "../../state/gitActions";
import {
  useBranchUi,
  useBranchWrites,
  type BranchStatus,
} from "../../state/branchWrites";
import { shortId } from "../CommitTable/format";
import { ErrorMessage } from "../ErrorMessage";

/** How many conflicting paths the blocked dialog lists before summarising. */
const CONFLICTS_SHOWN = 10;

/** Frame shared by the dialogs here: a native modal, closed by Escape. */
function ModalFrame({
  title,
  titleId,
  onClose,
  children,
}: {
  readonly title: string;
  readonly titleId: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId} className="confirm__title">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

function CreateBranchDialog({
  from,
  actions,
  onClose,
}: {
  readonly from: string | null;
  readonly actions: GitActions;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation("refs", { keyPrefix: "branch" });
  const { t: tc } = useTranslation("common");
  const titleId = useId();
  const writes = useBranchWrites(actions.root);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [source, setSource] = useState<"commit" | "head">(
    from === null ? "head" : "commit",
  );
  const [switchAfter, setSwitchAfter] = useState(false);
  const { setStatus } = useBranchUi.getState();

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === "" || writes.pending || actions.busy) return;
    const outcome = await writes.create({
      name: trimmed,
      from: source === "commit" ? from : null,
      checkout: switchAfter,
    });
    if (outcome === null) return;
    if (outcome.kind === "CreatedCheckoutBlocked") {
      setStatus({ code: "createdNotSwitched", branch: outcome.branch });
      actions.offerBlockedSwitch(outcome.branch, outcome.conflicts);
    } else {
      setStatus({
        code: outcome.kind === "Created" ? "created" : "createdAndSwitched",
        branch: outcome.branch,
      });
    }
    actions.branchChanged();
    onClose();
  };

  return (
    <ModalFrame title={t("create.title")} titleId={titleId} onClose={onClose}>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <div className="confirm__body">
          <label>
            {t("name")}
            <input
              ref={nameRef}
              className="remote-dialog__input"
              type="text"
              value={name}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setName(event.target.value);
                writes.clearError();
              }}
            />
          </label>
          <fieldset>
            <legend>{t("create.source")}</legend>
            {from !== null && (
              <label>
                <input
                  type="radio"
                  name="branch-source"
                  checked={source === "commit"}
                  onChange={() => {
                    setSource("commit");
                  }}
                />{" "}
                {t("create.fromCommit", { id: shortId(from) })}
              </label>
            )}
            <label>
              <input
                type="radio"
                name="branch-source"
                checked={source === "head"}
                onChange={() => {
                  setSource("head");
                }}
              />{" "}
              {t("create.fromHead")}
            </label>
          </fieldset>
          <label>
            <input
              type="checkbox"
              checked={switchAfter}
              onChange={(event) => {
                setSwitchAfter(event.target.checked);
              }}
            />{" "}
            {t("create.switchAfter")}
          </label>
          {writes.error !== null && (
            <div role="alert">
              <ErrorMessage error={writes.error} />
            </div>
          )}
        </div>
        <div className="confirm__actions">
          <button
            type="button"
            className="button"
            disabled={writes.pending}
            onClick={onClose}
          >
            {tc("actions.cancel")}
          </button>
          <button
            type="submit"
            className="button button--primary"
            disabled={name.trim() === "" || writes.pending || actions.busy}
          >
            {writes.pending ? t("create.busy") : t("create.submit")}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function RenameBranchDialog({
  branch,
  actions,
  onClose,
}: {
  readonly branch: string;
  readonly actions: GitActions;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation("refs", { keyPrefix: "branch" });
  const { t: tc } = useTranslation("common");
  const titleId = useId();
  const writes = useBranchWrites(actions.root);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(branch);
  const { setStatus } = useBranchUi.getState();

  useEffect(() => {
    nameRef.current?.focus();
    nameRef.current?.select();
  }, []);

  const trimmed = name.trim();
  const unchanged = trimmed === "" || trimmed === branch;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (unchanged || writes.pending || actions.busy) return;
    const renamed = await writes.rename(branch, trimmed);
    if (renamed === null) return;
    setStatus({ code: "renamed", from: branch, to: renamed });
    actions.branchChanged();
    onClose();
  };

  return (
    <ModalFrame
      title={t("renameDialog.title", { branch })}
      titleId={titleId}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <div className="confirm__body">
          <label>
            {t("name")}
            <input
              ref={nameRef}
              className="remote-dialog__input"
              type="text"
              value={name}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setName(event.target.value);
                writes.clearError();
              }}
            />
          </label>
          <p>{t("renameDialog.note")}</p>
          {writes.error !== null && (
            <div role="alert">
              <ErrorMessage error={writes.error} />
            </div>
          )}
        </div>
        <div className="confirm__actions">
          <button
            type="button"
            className="button"
            disabled={writes.pending}
            onClick={onClose}
          >
            {tc("actions.cancel")}
          </button>
          <button
            type="submit"
            className="button button--primary"
            disabled={unchanged || writes.pending || actions.busy}
          >
            {writes.pending ? t("renameDialog.busy") : t("renameDialog.submit")}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/** The branch is checked out elsewhere: explain, and only offer to close. */
function BranchInWorktreeDialog({
  branch,
  worktree,
  onClose,
}: {
  readonly branch: string;
  readonly worktree: string;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation("refs", { keyPrefix: "branch" });
  const { t: tc } = useTranslation("common");
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <ModalFrame
      title={t("deleteDialog.title", { branch })}
      titleId={titleId}
      onClose={onClose}
    >
      <div className="confirm__body">
        <p>{t("deleteDialog.inWorktree", { branch, worktree })}</p>
      </div>
      <div className="confirm__actions">
        <button
          ref={closeRef}
          type="button"
          className="button"
          onClick={onClose}
        >
          {tc("actions.close")}
        </button>
      </div>
    </ModalFrame>
  );
}

function DeleteBranchDialog({
  branch,
  actions,
  onClose,
}: {
  readonly branch: string;
  readonly actions: GitActions;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation("refs", { keyPrefix: "branch" });
  const { t: tc } = useTranslation("common");
  const titleId = useId();
  const writes = useBranchWrites(actions.root);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [preview, setPreview] = useState<BranchDeletionPreview | null>(null);
  const { setStatus } = useBranchUi.getState();
  const { preview: readPreview } = writes;

  useEffect(() => {
    cancelRef.current?.focus();
    let current = true;
    void readPreview(branch).then((read) => {
      if (current) setPreview(read);
    });
    return () => {
      current = false;
    };
  }, [branch, readPreview]);

  const confirm = async () => {
    if (preview === null || writes.pending || actions.busy) return;
    const outcome = await writes.remove({
      name: branch,
      tip: preview.tip,
      confirm_unmerged: preview.unmerged,
    });
    if (outcome === null) return;
    if (outcome.kind === "NeedsConfirmation") {
      // The branch moved since it was read: show the new count and tip.
      setPreview(outcome.preview);
      return;
    }
    setStatus({
      code: "deleted",
      branch: outcome.branch,
      tip: outcome.tip,
      recoveryId: outcome.recovery_id,
      notice: outcome.notice,
    });
    actions.branchChanged();
    onClose();
  };

  return (
    <ModalFrame
      title={t("deleteDialog.title", { branch })}
      titleId={titleId}
      onClose={onClose}
    >
      <div className="confirm__body">
        {preview === null && writes.error === null && (
          <p role="status">{t("deleteDialog.checking")}</p>
        )}
        {preview !== null && (
          <>
            <p>
              <code>{t("deleteDialog.tip", { id: preview.tip })}</code>
            </p>
            <p>
              {preview.unmerged
                ? t(
                    preview.limit_reached
                      ? "deleteDialog.unmergedAtLeast"
                      : "deleteDialog.unmerged",
                    { count: preview.unmerged_commits },
                  )
                : t("deleteDialog.reachable")}
            </p>
            <p>{t("deleteDialog.undoNote")}</p>
          </>
        )}
        {writes.error !== null && (
          <div role="alert">
            <ErrorMessage error={writes.error} />
          </div>
        )}
      </div>
      <div className="confirm__actions">
        <button
          ref={cancelRef}
          type="button"
          className="button"
          disabled={writes.pending}
          onClick={onClose}
        >
          {tc("actions.cancel")}
        </button>
        <button
          type="button"
          className="button button--destructive"
          disabled={preview === null || writes.pending || actions.busy}
          onClick={() => {
            void confirm();
          }}
        >
          {writes.pending
            ? t("deleteDialog.busy")
            : preview?.unmerged === true
              ? t("deleteDialog.submitUnmerged")
              : t("deleteDialog.submit")}
        </button>
      </div>
    </ModalFrame>
  );
}

function statusText(
  t: TFunction<"refs", "branch">,
  status: BranchStatus,
): string {
  switch (status.code) {
    case "created":
    case "createdAndSwitched":
    case "createdNotSwitched":
    case "restored":
    case "notRecoverable":
      return t(`status.${status.code}`, { branch: status.branch });
    case "renamed":
      return t("status.renamed", { from: status.from, to: status.to });
    case "deleted":
      return [
        t("status.deleted", {
          branch: status.branch,
          tip: shortId(status.tip),
        }),
        status.notice === null
          ? ""
          : t("status.deletedNotice", { notice: status.notice }),
      ]
        .filter((part) => part !== "")
        .join(" ");
    case "savedAndSwitched":
      return t(
        status.saved ? "status.savedAndSwitched" : "status.nothingSaved",
        {
          branch: status.branch,
        },
      );
    case "switchFailed":
      return t("status.switchFailed", {
        branch: status.branch,
        detail: status.detail,
      });
  }
}

/** What the last branch write said, with the undo while a deletion can be undone. */
function BranchStatusMessage({
  status,
  actions,
}: {
  readonly status: BranchStatus;
  readonly actions: GitActions;
}) {
  const { t } = useTranslation("refs", { keyPrefix: "branch" });
  const writes = useBranchWrites(actions.root);
  const { setStatus } = useBranchUi.getState();
  const failed = status.code === "switchFailed";
  const undoable = status.code === "deleted" ? status.recoveryId : null;

  const undo = async () => {
    if (status.code !== "deleted" || status.recoveryId === null) return;
    const outcome = await writes.undo(status.recoveryId);
    if (outcome === null) return;
    if (outcome.kind === "Restored") {
      setStatus({ code: "restored", branch: outcome.branch });
      actions.branchChanged();
    } else {
      setStatus({ code: "notRecoverable", branch: status.branch });
    }
  };

  return (
    <div
      className={
        failed || status.code === "notRecoverable"
          ? "actions__notice actions__notice--error"
          : "actions__notice"
      }
      role={failed ? "alert" : "status"}
    >
      <div>
        {statusText(t, status)}
        {writes.error !== null && <ErrorMessage error={writes.error} />}
      </div>
      {undoable !== null && (
        <button
          type="button"
          className="button"
          disabled={writes.pending || actions.busy}
          onClick={() => {
            void undo();
          }}
        >
          {t("status.undo")}
        </button>
      )}
      <button
        type="button"
        className="actions__notice-close"
        aria-label={t("dismiss")}
        onClick={() => {
          setStatus(null);
        }}
      >
        ×
      </button>
    </div>
  );
}

/**
 * The dialogs and the status line of the branch writes.
 *
 * Rendered once per window; the toolbar, the reference list and the history
 * rows open them through `useBranchUi`, so each action looks the same wherever
 * it starts.
 */
export function BranchActions({ actions }: { readonly actions: GitActions }) {
  const dialog = useBranchUi((state) => state.dialog);
  const status = useBranchUi((state) => state.status);
  const { root } = actions;

  // Another project must not inherit this one's dialog or message.
  useEffect(() => {
    return () => {
      useBranchUi.setState({ dialog: null, status: null });
    };
  }, [root]);

  const close = () => {
    useBranchUi.getState().close();
  };

  return (
    <>
      {status !== null && (
        <BranchStatusMessage status={status} actions={actions} />
      )}
      {dialog?.kind === "create" && (
        <CreateBranchDialog
          from={dialog.from}
          actions={actions}
          onClose={close}
        />
      )}
      {dialog?.kind === "rename" && (
        <RenameBranchDialog
          key={dialog.branch}
          branch={dialog.branch}
          actions={actions}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && dialog.worktree !== undefined && (
        <BranchInWorktreeDialog
          key={dialog.branch}
          branch={dialog.branch}
          worktree={dialog.worktree}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && dialog.worktree === undefined && (
        <DeleteBranchDialog
          key={dialog.branch}
          branch={dialog.branch}
          actions={actions}
          onClose={close}
        />
      )}
    </>
  );
}

/**
 * A checkout the backend refused because it would discard work.
 *
 * Offers the safe way out first — save the changes as a stash and switch, with
 * a message the person can edit and untracked files included — and keeps the
 * discarding switch as the explicit, destructive alternative.
 */
export function BlockedCheckoutDialog({
  blocked,
  currentBranch,
  actions,
}: {
  readonly blocked: BlockedCheckout;
  readonly currentBranch: string | null;
  readonly actions: GitActions;
}) {
  const { t } = useTranslation("git");
  const { t: tr } = useTranslation("refs", { keyPrefix: "branch" });
  const { t: tc } = useTranslation("common");
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [message, setMessage] = useState(currentBranch ?? "");
  const [includeUntracked, setIncludeUntracked] = useState(true);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <ModalFrame
      title={t("blocked.title")}
      titleId={titleId}
      onClose={actions.cancelBlocked}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          actions.saveAndSwitch(message.trim(), includeUntracked);
        }}
      >
        <div className="confirm__body">
          <p>
            <Trans
              t={t}
              i18nKey="blocked.body"
              values={{ branch: blocked.branch }}
              components={{ strong: <strong /> }}
            />
          </p>
          <ul className="actions__conflicts">
            {blocked.conflicts.slice(0, CONFLICTS_SHOWN).map((conflict) => (
              <li key={conflict.path}>
                {conflict.path}
                {conflict.staged && (
                  <span className="actions__staged">
                    {" "}
                    · {t("blocked.staged")}
                  </span>
                )}
              </li>
            ))}
            {blocked.conflicts.length > CONFLICTS_SHOWN && (
              <li>
                {t("blocked.more", {
                  count: blocked.conflicts.length - CONFLICTS_SHOWN,
                })}
              </li>
            )}
          </ul>
          <label>
            {tr("saveAndSwitch.message")}
            <input
              className="remote-dialog__input"
              type="text"
              value={message}
              autoComplete="off"
              onChange={(event) => {
                setMessage(event.target.value);
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={includeUntracked}
              onChange={(event) => {
                setIncludeUntracked(event.target.checked);
              }}
            />{" "}
            {tr("saveAndSwitch.includeUntracked")}
          </label>
          <p>{tr("saveAndSwitch.note", { branch: blocked.branch })}</p>
          <p>{t("blocked.irreversible")}</p>
        </div>
        <div className="confirm__actions">
          <button
            ref={cancelRef}
            type="button"
            className="button"
            onClick={actions.cancelBlocked}
          >
            {tc("actions.cancel")}
          </button>
          <button
            type="button"
            className="button button--destructive"
            onClick={actions.confirmDiscardAndCheckout}
          >
            {t("blocked.confirm")}
          </button>
          <button type="submit" className="button button--primary">
            {tr("saveAndSwitch.action")}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
