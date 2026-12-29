import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import type { BranchOffer } from "../../state/stashWrites";

/** Input for the dialog offered when a stash cannot be applied. */
export interface BranchFromStashDialogProps {
  readonly offer: BranchOffer;
  readonly busy?: boolean;
  readonly onCreate: (name: string) => void;
  readonly onCancel: () => void;
}

/**
 * Offers a new branch at the stash's base commit. Says up front whether local
 * changes will be saved first: always for the refusals caused by them, and as a
 * possibility for the rest, since the command saves whatever is there.
 */
export function BranchFromStashDialog({
  offer,
  busy = false,
  onCreate,
  onCancel,
}: BranchFromStashDialogProps) {
  const { t } = useTranslation(["stash", "common"]);
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    ref.current?.showModal();
    input.current?.focus();
  }, []);

  const localChanges =
    offer.reason === "LocalChanges" || offer.reason === "UntrackedCollision";
  const trimmed = name.trim();
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!busy && trimmed !== "") onCreate(trimmed);
  };

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="branch-stash-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <form onSubmit={submit}>
        <h2 id="branch-stash-title" className="confirm__title">
          {t("actions.branchTitle")}
        </h2>
        <div className="confirm__body">
          <p>{t("actions.branchBody")}</p>
          <p role="note">
            {t(
              localChanges
                ? "actions.branchSavesLocal"
                : "actions.branchMaySaveLocal",
            )}
          </p>
          <p>
            <label>
              {t("actions.branchName")}
              <input
                ref={input}
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                }}
              />
            </label>
          </p>
        </div>
        <div className="confirm__actions">
          <button type="button" className="button" onClick={onCancel}>
            {t("common:actions.cancel")}
          </button>
          <button
            type="submit"
            className="button button--primary"
            disabled={busy || trimmed === ""}
          >
            {t("actions.branchConfirm")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
