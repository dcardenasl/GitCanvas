import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ContextMenu, type MenuItem } from "../ContextMenu";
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
  /** The stash the apply, pop and discard items act on; none offers only save. */
  readonly entry?: StashEntry | null;
  /** Message the save dialog starts with, usually the current branch. */
  readonly defaultMessage?: string;
  /** Offer the save item; rows of the list leave it to the section header. */
  readonly showSave?: boolean;
  /** Show the result of the last write and the undo; once per screen. */
  readonly showStatus?: boolean;
  /**
   * Where the three-dot button sits. A row also opens the menu from its own
   * content (right click, Shift+F10), so its content is passed as children.
   */
  readonly variant?: "row" | "header" | "inspector";
  readonly children?: ReactNode;
}

type Dialog = "save" | "drop" | null;

interface MenuAnchor {
  readonly x: number;
  readonly y: number;
}

function shortSha(id: string): string {
  return id.slice(0, 12);
}

/**
 * The stash writes behind one three-dot menu: save, apply, apply and remove,
 * and discard.
 *
 * Discarding asks first, naming the stash by message and SHA, and focus goes
 * back to the three-dot button once the dialog closes. The menu also opens
 * from a right click or Shift+F10 on the row content passed as children.
 */
export function StashActions({
  root,
  entry = null,
  defaultMessage = "WIP",
  showSave = true,
  showStatus = false,
  variant = "row",
  children,
}: StashActionsProps) {
  const { t } = useTranslation(["stash", "common"]);
  const writes = useStashWrites(root);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [menu, setMenu] = useState<MenuAnchor | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const target: StashTarget | null = entry === null ? null : stashTarget(entry);

  const close = () => {
    setDialog(null);
    // The dialog is still mounted for this frame; focus once it is gone.
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected === true) trigger.current.focus();
    });
  };

  const items: MenuItem[] = [];
  if (showSave) {
    items.push({
      label: t("actions.save"),
      onSelect: () => {
        setDialog("save");
      },
    });
  }
  if (target !== null) {
    items.push(
      {
        label: t("actions.apply"),
        onSelect: () => {
          if (!writes.busy) void writes.apply(target);
        },
      },
      {
        label: t("actions.pop"),
        onSelect: () => {
          if (!writes.busy) void writes.pop(target);
        },
      },
      {
        label: t("actions.drop"),
        startsGroup: true,
        onSelect: () => {
          setDialog("drop");
        },
      },
    );
  }
  if (items.length === 0 && !showStatus) return <>{children}</>;

  const label =
    variant === "row" && entry !== null
      ? t("actions.rowMenu", { stash: `stash@{${String(entry.index)}}` })
      : t("actions.group");

  const button = (
    <button
      ref={trigger}
      type="button"
      className={variant === "row" ? "sidebar__actions" : "sidebar__header-btn"}
      aria-label={label}
      title={label}
      aria-haspopup="menu"
      aria-busy={writes.busy}
      onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        setMenu({ x: bounds.left, y: bounds.bottom });
      }}
    >
      <span className="sidebar__dots" aria-hidden="true" />
    </button>
  );

  const dialogs = (
    <>
      {menu !== null && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={items}
          onClose={() => {
            setMenu(null);
          }}
        />
      )}
      {dialog === "save" &&
        createPortal(
          <SaveStashDialog
            defaultMessage={defaultMessage}
            busy={writes.busy}
            onCancel={close}
            onSave={(message, includeUntracked) => {
              void writes.save(message, includeUntracked).then(close);
            }}
          />,
          document.body,
        )}
      {dialog === "drop" &&
        target !== null &&
        createPortal(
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
          />,
          document.body,
        )}
      {showStatus && <StashStatus root={root} />}
    </>
  );

  if (children === undefined) {
    return (
      <>
        {items.length > 0 && button}
        {dialogs}
      </>
    );
  }
  return (
    <div
      className="sidebar__row"
      onContextMenu={(event) => {
        if (event.target instanceof Element && event.target.closest("dialog"))
          return;
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (
          event.key !== "ContextMenu" &&
          !(event.key === "F10" && event.shiftKey)
        )
          return;
        if (
          !(event.target instanceof Element) ||
          event.target.closest("[role='menu'], dialog") !== null
        )
          return;
        event.preventDefault();
        const bounds = event.target.getBoundingClientRect();
        setMenu({ x: bounds.left, y: bounds.bottom });
      }}
    >
      {children}
      {items.length > 0 && button}
      {dialogs}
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
        <span
          className="stash-actions__text"
          role={notice.tone === "error" ? "alert" : "status"}
        >
          {noticeText(notice, t as never)}
        </span>
      )}
      {notice?.content.code === "failed" && (
        <ErrorMessage error={notice.content.error} />
      )}
      {branchOffer !== null && (
        <button
          ref={offerButton}
          type="button"
          className="stash-actions__link"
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
          className="stash-actions__link"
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
        className="stash-actions__link stash-actions__dismiss"
        aria-label={t("actions.dismiss")}
        title={t("actions.dismiss")}
        onClick={() => {
          writes.clearNotice();
          writes.dismissUndo();
          writes.dismissBranchOffer();
        }}
      >
        ×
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
