import { useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Root } from "mdast";
import { useTranslation } from "react-i18next";

import { openExternalUrl } from "../../lib/ipc";
import { resolveMarkdownLink } from "../TagsReleasesPanel/markdownLinks";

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
  children?: MarkdownNode[];
}

function removeHtml(nodes: MarkdownNode[]): boolean {
  let found = false;
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    if (node === undefined) continue;
    if (node.type === "html") {
      found = true;
      nodes.splice(index, 1);
    } else if (node.children !== undefined) {
      found = removeHtml(node.children) || found;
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
  const components: Components = {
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
        remarkPlugins={[remarkGfm, htmlNoticePlugin(t("htmlNotShown"))]}
        urlTransform={transformUrl}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
