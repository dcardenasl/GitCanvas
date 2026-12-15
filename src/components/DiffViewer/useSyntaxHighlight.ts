import { useEffect, useMemo, useState } from "react";

import { syntaxHighlighter } from "./highlighter";
import type {
  HighlightJob,
  HighlightMode,
  HighlightRows,
} from "./highlightProtocol";
import { canHighlightPath, syntaxLanguageForPath } from "./language";
import type { DiffLine } from "./parse";

/** Which file the lines belong to and how they are laid out. */
export interface HighlightTarget {
  readonly path: string;
  readonly mode: HighlightMode;
}

/** Runs a bounded highlight job and exposes only its current result. */
export function useHighlightJob(
  job: HighlightJob | null,
): HighlightRows | null {
  const [highlighted, setHighlighted] = useState<{
    readonly job: HighlightJob;
    readonly rows: HighlightRows;
  } | null>(null);

  useEffect(() => {
    if (job === null) return;
    const controller = new AbortController();
    void syntaxHighlighter.highlight(job, controller.signal).then(
      (rows) => {
        if (!controller.signal.aborted) setHighlighted({ job, rows });
      },
      () => {
        // The original source stays readable when the worker is unavailable.
      },
    );
    return () => {
      controller.abort();
    };
  }, [job]);

  return highlighted?.job === job ? highlighted.rows : null;
}

/**
 * Tokenizes `lines` of the `target` file off the interface thread.
 *
 * Returns `null` — plain text — while the worker is busy, when the path has no
 * grammar or exceeds the budgets, and when highlighting fails; the content is
 * never withheld. A result is used only for the exact lines, path and mode it
 * was computed for, so a quick change of selection cannot show another file's
 * colors.
 */
export function useSyntaxHighlight(
  lines: readonly DiffLine[],
  target: HighlightTarget | undefined,
): HighlightRows | null {
  const path = target?.path;
  const mode = target?.mode;
  const job = useMemo<HighlightJob | null>(() => {
    if (path === undefined || mode === undefined) return null;
    const language = syntaxLanguageForPath(path);
    const characterCount = lines.reduce(
      (total, line) => total + line.text.length,
      0,
    );
    if (
      language === null ||
      !canHighlightPath(path, lines.length, characterCount)
    )
      return null;

    return mode === "diff"
      ? {
          mode,
          language,
          lines: lines.map(({ kind, text }) => ({ kind, text })),
        }
      : { mode, language, lines: lines.map(({ text }) => text) };
  }, [lines, mode, path]);

  return useHighlightJob(job);
}
