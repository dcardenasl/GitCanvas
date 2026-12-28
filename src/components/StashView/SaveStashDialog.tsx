import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";

/** Input for the dialog that saves local changes as a stash. */
export interface SaveStashDialogProps {
  /** Message the field starts with. */
  readonly defaultMessage: string;
  readonly busy?: boolean;
  readonly onSave: (message: string, includeUntracked: boolean) => void;
  readonly onCancel: () => void;
}

/**
 * Asks for the message of a new stash. New files are included unless the
 * person unticks the box, and Enter in the message field saves.
 */
export function SaveStashDialog({
  defaultMessage,
  busy = false,
  onSave,
  onCancel,
}: SaveStashDialogProps) {
  const { t } = useTranslation(["stash", "common"]);
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState(defaultMessage);
  const [includeUntracked, setIncludeUntracked] = useState(true);

  useEffect(() => {
    ref.current?.showModal();
    input.current?.select();
  }, []);

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!busy) onSave(message.trim(), includeUntracked);
  };

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="save-stash-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <form onSubmit={submit}>
        <h2 id="save-stash-title" className="confirm__title">
          {t("actions.saveTitle")}
        </h2>
        <div className="confirm__body">
          <label className="remote-dialog__field">
            {t("actions.saveMessage")}
            <input
              ref={input}
              type="text"
              className="remote-dialog__input"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
              }}
            />
          </label>
          <p>
            <label>
              <input
                type="checkbox"
                checked={includeUntracked}
                onChange={(event) => {
                  setIncludeUntracked(event.target.checked);
                }}
              />{" "}
              {t("actions.saveUntracked")}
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
            disabled={busy}
          >
            {t("actions.saveConfirm")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
