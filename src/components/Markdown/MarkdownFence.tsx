import { Fragment, useMemo, type ComponentPropsWithoutRef } from "react";
import type { ExtraProps } from "react-markdown";
import { HighlightedText } from "../DiffViewer/HighlightedText";
import type { HighlightJob } from "../DiffViewer/highlightProtocol";
import {
  SYNTAX_HIGHLIGHT_CHARACTER_LIMIT,
  SYNTAX_HIGHLIGHT_LINE_LIMIT,
  syntaxLanguageForFence,
  type SyntaxLanguage,
} from "../DiffViewer/language";
import { useHighlightJob } from "../DiffViewer/useSyntaxHighlight";

function HighlightedFence({
  language,
  className,
  source,
}: {
  readonly language: SyntaxLanguage;
  readonly className: string | undefined;
  readonly source: string;
}) {
  const job = useMemo<Extract<HighlightJob, { mode: "source" }> | null>(() => {
    if (source.length > SYNTAX_HIGHLIGHT_CHARACTER_LIMIT) return null;
    const lines = source.split("\n", SYNTAX_HIGHLIGHT_LINE_LIMIT + 1);
    return lines.length > SYNTAX_HIGHLIGHT_LINE_LIMIT
      ? null
      : { mode: "source", language, lines };
  }, [language, source]);
  const highlighted = useHighlightJob(job);

  return (
    <code className={className}>
      {job === null || highlighted === null
        ? source
        : highlighted.map((row, index) => (
            <Fragment key={index}>
              {index > 0 ? "\n" : null}
              {row === null ? job.lines[index] : <HighlightedText row={row} />}
            </Fragment>
          ))}
    </code>
  );
}

/** Renders original code while the shared worker resolves its syntax colors. */
export function MarkdownFence({
  node,
  className,
  children,
}: ComponentPropsWithoutRef<"code"> & ExtraProps) {
  const markedLanguage = node?.properties.dataHighlightLanguage;
  const language =
    typeof markedLanguage === "string"
      ? syntaxLanguageForFence(markedLanguage)
      : null;
  return language !== null && typeof children === "string" ? (
    <HighlightedFence
      language={language}
      className={className}
      source={children}
    />
  ) : (
    <code className={className}>{children}</code>
  );
}
