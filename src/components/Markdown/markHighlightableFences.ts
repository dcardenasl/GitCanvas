import type { Element, Root } from "hast";
import { syntaxLanguageForFence } from "../DiffViewer/language";

const MAX_HIGHLIGHTED_FENCES = 32;

/** Selects a bounded number of fenced blocks before React mounts the preview. */
export function markHighlightableFences() {
  return (tree: Root) => {
    const pending: (Root | Element)[] = [tree];
    let remaining = MAX_HIGHLIGHTED_FENCES;
    while (pending.length > 0 && remaining > 0) {
      const node = pending.pop();
      if (node === undefined) break;
      if (node.type === "element" && node.tagName === "pre") {
        const code = node.children[0];
        if (code?.type !== "element" || code.tagName !== "code") continue;
        const classes = code.properties.className;
        if (!Array.isArray(classes)) continue;
        const label = classes.find(
          (item) => typeof item === "string" && item.startsWith("language-"),
        );
        if (typeof label !== "string") continue;
        const language = syntaxLanguageForFence(
          label.slice("language-".length),
        );
        if (language === null) continue;

        code.properties.dataHighlightLanguage = language;
        remaining -= 1;
        continue;
      }

      for (let index = node.children.length - 1; index >= 0; index -= 1) {
        const child = node.children[index];
        if (child?.type === "element") pending.push(child);
      }
    }
  };
}
