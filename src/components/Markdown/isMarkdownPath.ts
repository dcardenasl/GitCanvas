/** True when the final path segment has a Markdown extension. */
export function isMarkdownPath(path: string): boolean {
  const filename = path.split(/[\\/]/).at(-1) ?? "";
  return /\.(?:md|markdown)$/i.test(filename);
}
