import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import "./FileDiffView.css";

/** File identity, view choices and auxiliary actions have the same reading order. */
export function FileViewerHeader({
  path,
  summary,
  back,
  status,
  views,
  actions,
}: {
  readonly path: string;
  readonly summary: string;
  readonly back?: ReactNode;
  readonly status?: ReactNode;
  readonly views: ReactNode;
  readonly actions?: ReactNode;
}) {
  return (
    <header className="file-diff__head">
      <div className="file-diff__identity">
        {back}
        <div className="file-diff__title">
          <span className="file-diff__path" title={path}>
            {path}
          </span>
          <span className="file-diff__commit" title={summary}>
            {summary}
          </span>
        </div>
        {status && <span className="file-diff__stat">{status}</span>}
      </div>
      <div className="file-diff__controls">
        {views}
        {actions && <div className="file-diff__actions">{actions}</div>}
      </div>
    </header>
  );
}

/** Line wrapping is a reading preference in both working and saved files. */
export function FileViewerWrap({
  pressed,
  onToggle,
}: {
  readonly pressed: boolean;
  readonly onToggle: () => void;
}) {
  const { t } = useTranslation("files");
  return (
    <button
      type="button"
      className="button"
      aria-pressed={pressed}
      title={t("diff.wrapHint")}
      onClick={onToggle}
    >
      {t("diff.wrap")}
    </button>
  );
}
