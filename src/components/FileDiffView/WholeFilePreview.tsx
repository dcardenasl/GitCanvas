import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { FileContentFields } from "../../bindings";
import { LineTable, parseWholeFile } from "../DiffViewer";
import { SafeMarkdown } from "../Markdown";

/** Source-independent rendering for bounded saved and local whole-file reads. */
export function WholeFilePreview({
  content,
  path,
  wrap,
  fetching,
  expanded,
  onExpand,
  markdownLabel,
}: {
  readonly content: FileContentFields;
  readonly path: string;
  readonly wrap: boolean;
  readonly fetching: boolean;
  readonly expanded: boolean;
  readonly onExpand: () => void;
  readonly markdownLabel?: string | undefined;
}) {
  const { t } = useTranslation(["files", "common", "stash"]);
  const lines = useMemo(
    () =>
      markdownLabel === undefined && content.text !== null
        ? parseWholeFile(content.text)
        : [],
    [content.text, markdownLabel],
  );
  if (content.omitted === "Binary")
    return (
      <p className="diff-viewer__notice">
        {t("diff.binaryFile", { count: Number(content.bytes) })}
      </p>
    );
  if (content.omitted === "Conflict")
    return <p className="diff-viewer__notice">{t("diff.conflictFile")}</p>;
  if (content.omitted === "IntentToAdd")
    return <p className="diff-viewer__notice">{t("diff.intentToAddFile")}</p>;
  if (content.omitted === "NoPrevious")
    return <p className="diff-viewer__notice">{t("diff.noPreviousFile")}</p>;
  if (
    markdownLabel !== undefined &&
    (content.omitted === "TooLarge" ||
      BigInt(content.bytes) > 2n * 1024n * 1024n)
  )
    return <p className="diff-viewer__notice">{t("diff.previewLimit")}</p>;
  if (content.omitted === "TooLarge")
    return (
      <div className="diff-viewer__notice">
        <p className="diff-viewer__notice-text">
          {t("diff.tooLarge", { count: Number(content.bytes) })}
        </p>
        {expanded ? (
          <p>{t("stash:hardLimit")}</p>
        ) : (
          <button
            type="button"
            className="button"
            disabled={fetching}
            onClick={onExpand}
          >
            {fetching ? t("common:actions.loading") : t("diff.loadWhole")}
          </button>
        )}
      </div>
    );
  if (content.text === "")
    return <p className="state file-diff__state">{t("diff.emptyFile")}</p>;
  if (markdownLabel !== undefined && content.text !== null)
    return (
      <div role="region" aria-label={markdownLabel}>
        <SafeMarkdown
          className="markdown-preview"
          markdown={content.text}
          policy="file"
        />
      </div>
    );
  return lines.length === 0 ? null : (
    <LineTable lines={lines} wrap={wrap} highlight={{ path, mode: "source" }} />
  );
}
