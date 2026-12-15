import type { HighlightedRow } from "./tokens";

/** A row's text, split into the colored runs the highlighter found. */
export function HighlightedText({ row }: { readonly row: HighlightedRow }) {
  return row.map((segment, index) =>
    segment.categories.length === 0 ? (
      segment.text
    ) : (
      <span
        key={index}
        className={segment.categories
          .map((category) => `syntax-token--${category}`)
          .join(" ")}
      >
        {segment.text}
      </span>
    ),
  );
}
