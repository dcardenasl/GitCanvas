import { useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Root } from "mdast";
import { useTranslation } from "react-i18next";

import { openExternalUrl } from "../../lib/ipc";
import { resolveMarkdownLink } from "../TagsReleasesPanel/markdownLinks";
import { MarkdownFence } from "./MarkdownFence";
import { markHighlightableFences } from "./markHighlightableFences";

/** Determines which Markdown destinations may become external-link buttons. */
export type MarkdownLinkPolicy = "release-github" | "release-gitlab" | "file";

interface SafeMarkdownProps {
  readonly markdown: string;
  readonly policy: MarkdownLinkPolicy;
  readonly releaseUrl?: string | null;
  readonly onError?: (error: unknown) => void;
  readonly className?: string;
}

const blockedPrefix = "gitcanvas-blocked:";

function transformUrl(url: string, key: string): string {
  if (key !== "href" && key !== "src") return "";
  // Only inert sentinels for non-HTTPS values survive ReactMarkdown's URL pass.
  if (/^https:\/\//i.test(url) && !hasCredentials(url)) return url;
  return `${blockedPrefix}${encodeURIComponent(url)}`;
}

function hasCredentials(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.username !== "" || parsed.password !== "";
  } catch {
    return true;
  }
}

function originalDestination(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (!value.startsWith(blockedPrefix)) return value;
  try {
    return decodeURIComponent(value.slice(blockedPrefix.length));
  } catch {
    return value;
  }
}

interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
}

function removeHtml(nodes: MarkdownNode[]): boolean {
  let found = false;
  const pending = [nodes];
  while (pending.length > 0) {
    const siblings = pending.pop();
    if (siblings === undefined) continue;
    for (let index = siblings.length - 1; index >= 0; index -= 1) {
      const node = siblings[index];
      if (node === undefined) continue;
      if (node.type === "html") {
        found = true;
        siblings.splice(index, 1);
      } else if (node.children !== undefined) {
        pending.push(node.children);
      }
    }
  }
  return found;
}

function htmlNoticePlugin(message: string) {
  return () => (tree: Root) => {
    if (!removeHtml(tree.children)) return;
    tree.children.unshift({
      type: "paragraph",
      children: [{ type: "text", value: message }],
    });
  };
}

const MAX_MARKDOWN_NESTING = 64;

function clampPathologicalLines(markdown: string): {
  readonly text: string;
  readonly limited: boolean;
} {
  let limited = false;
  const lines = markdown.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === undefined) continue;
    let position = 0;
    let quotes = 0;
    while (position < line.length) {
      const code = line.charCodeAt(position);
      if (code === 32 || code === 9) {
        position += 1;
      } else if (code === 62) {
        quotes += 1;
        position += 1;
        if (quotes === MAX_MARKDOWN_NESTING) {
          let rest = position;
          let extra = false;
          while (rest < line.length) {
            const nextCode = line.charCodeAt(rest);
            if (nextCode === 32 || nextCode === 9) {
              rest += 1;
            } else if (nextCode === 62) {
              extra = true;
              rest += 1;
            } else {
              break;
            }
          }
          if (extra) {
            limited = true;
            lines[index] = `${line.slice(0, position)} ${line.slice(rest)}`;
          }
          break;
        }
      } else {
        break;
      }
    }
  }
  return { text: limited ? lines.join("\n") : markdown, limited };
}

function textFromTree(node: MarkdownNode): string {
  let text = "";
  const pending = [node];
  while (pending.length > 0) {
    const current = pending.pop();
    if (current === undefined) continue;
    if (typeof current.value === "string") text += current.value;
    if (current.children !== undefined) {
      for (let index = current.children.length - 1; index >= 0; index -= 1) {
        const child = current.children[index];
        if (child !== undefined) pending.push(child);
      }
    }
  }
  return text;
}

function boundedNestingPlugin(message: string, preLimited = false) {
  return () => (tree: Root) => {
    const root = tree as unknown as MarkdownNode;
    const pending: {
      node: MarkdownNode;
      parent: MarkdownNode;
      depth: number;
    }[] = [];
    for (let index = root.children?.length ?? 0; index > 0; index -= 1) {
      const node = root.children?.[index - 1];
      if (node !== undefined) pending.push({ node, parent: root, depth: 1 });
    }
    let limited = preLimited;
    while (pending.length > 0) {
      const entry = pending.pop();
      if (entry === undefined) continue;
      const { node, parent, depth } = entry;
      if (depth >= MAX_MARKDOWN_NESTING && node.children !== undefined) {
        const value = textFromTree(node);
        const replacement: MarkdownNode =
          parent.type === "list"
            ? {
                type: "listItem",
                children: [
                  { type: "paragraph", children: [{ type: "text", value }] },
                ],
              }
            : parent.type === "paragraph" ||
                parent.type === "heading" ||
                parent.type === "emphasis" ||
                parent.type === "strong" ||
                parent.type === "delete" ||
                parent.type === "link"
              ? { type: "text", value }
              : { type: "paragraph", children: [{ type: "text", value }] };
        const siblings = parent.children;
        if (siblings !== undefined) {
          const index = siblings.indexOf(node);
          if (index >= 0) siblings[index] = replacement;
        }
        limited = true;
        continue;
      }
      if (node.children !== undefined) {
        for (let index = node.children.length - 1; index >= 0; index -= 1) {
          const child = node.children[index];
          if (child !== undefined) {
            pending.push({ node: child, parent: node, depth: depth + 1 });
          }
        }
      }
    }
    if (limited) {
      root.children?.unshift({
        type: "paragraph",
        children: [{ type: "text", value: message }],
      });
    }
  };
}

function MarkdownLink({
  href,
  children,
  policy,
  releaseUrl,
  onError,
}: {
  readonly href: string | undefined;
  readonly children: ReactNode;
  readonly policy: MarkdownLinkPolicy;
  readonly releaseUrl?: string | null;
  readonly onError: (error: unknown) => void;
}) {
  const { t } = useTranslation("releases");
  const destination = originalDestination(href);
  const allowRelative = policy === "release-github";
  const target =
    destination === undefined
      ? null
      : allowRelative
        ? resolveMarkdownLink(destination, releaseUrl)
        : resolveAbsoluteHttps(destination);
  const shownDestination = target ?? destination;
  const [opening, setOpening] = useState(false);

  if (target === null)
    return (
      <span className="release-detail__link-text">
        {children}
        {shownDestination && (
          <code className="release-detail__link-destination">
            {shownDestination}
          </code>
        )}
      </span>
    );

  return (
    <span className="release-detail__link-group">
      <button
        type="button"
        className="release-detail__link"
        aria-label={t("openExternalLink", { url: target })}
        aria-busy={opening}
        disabled={opening}
        onClick={() => {
          onError(null);
          setOpening(true);
          void openExternalUrl(target)
            .then(() => {
              setOpening(false);
            })
            .catch((error: unknown) => {
              onError(error);
              setOpening(false);
            });
        }}
      >
        {children}
      </button>
      {target !== children && (
        <code className="release-detail__link-destination">{target}</code>
      )}
    </span>
  );
}

function resolveAbsoluteHttps(destination: string): string | null {
  if (!/^https:\/\//i.test(destination)) return null;
  return resolveMarkdownLink(destination, null);
}

/** Shared inert Markdown renderer for untrusted release notes and file contents. */
export function SafeMarkdown({
  markdown,
  policy,
  releaseUrl = null,
  onError = () => undefined,
  className,
}: SafeMarkdownProps) {
  const { t } = useTranslation("releases");
  const clamped = clampPathologicalLines(markdown);
  const components: Components = {
    ...(policy === "file"
      ? {
          code: MarkdownFence,
          table: ({ children }) => (
            <div
              className="markdown-table"
              tabIndex={0}
              onKeyDown={(event) => {
                const table = event.currentTarget;
                if (
                  event.target !== table ||
                  (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
                  table.scrollWidth <= table.clientWidth
                )
                  return;
                event.preventDefault();
                table.scrollBy(event.key === "ArrowLeft" ? -40 : 40, 0);
              }}
            >
              <table>{children}</table>
            </div>
          ),
        }
      : {}),
    a: ({ href, children }) => (
      <MarkdownLink
        href={href}
        policy={policy}
        releaseUrl={releaseUrl}
        onError={onError}
      >
        {children}
      </MarkdownLink>
    ),
    img: ({ src, alt }) =>
      policy === "release-github" ? null : (
        <span className="markdown-image">
          {alt ?? t("imageWithoutAlt")}{" "}
          {src && <code>{originalDestination(src)}</code>}
        </span>
      ),
  };
  return (
    <div className={className} dir="auto">
      <ReactMarkdown
        remarkPlugins={[
          remarkGfm,
          htmlNoticePlugin(t("htmlNotShown")),
          boundedNestingPlugin(t("nestingLimited"), clamped.limited),
        ]}
        rehypePlugins={policy === "file" ? [markHighlightableFences] : []}
        urlTransform={transformUrl}
        components={components}
      >
        {clamped.text}
      </ReactMarkdown>
    </div>
  );
}
