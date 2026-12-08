// @vitest-environment jsdom
import { performance } from "node:perf_hooks";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runHighlightJob } from "../DiffViewer/highlightJob";
import { syntaxHighlighter } from "../DiffViewer/highlighter";
import { SafeMarkdown } from "./index";
import { isMarkdownPath } from "./isMarkdownPath";

const { openExternalUrl } = vi.hoisted(() => ({
  openExternalUrl: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../lib/ipc", () => ({ openExternalUrl }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  openExternalUrl.mockReset().mockResolvedValue(undefined);
});

describe("SafeMarkdown", () => {
  it("highlights a supported file fence with the shared tokens and preserves its text", async () => {
    const highlight = vi
      .spyOn(syntaxHighlighter, "highlight")
      .mockImplementation((job) => Promise.resolve(runHighlightJob(job)));
    const source = 'const branch = "main";\n\nconsole.log(branch);\n';
    const markdown = [
      "`const inline = 1;`",
      "```JS\n" + source + "```",
      "```unsupported\n" + source + "```",
      "```\n" + source + "```",
    ].join("\n\n");
    const { container, rerender } = render(
      <SafeMarkdown markdown={markdown} policy="file" />,
    );

    await waitFor(() => {
      expect(
        container.querySelector("pre code .syntax-token--keyword")?.textContent,
      ).toBe("const");
    });
    expect(
      Array.from(
        container.querySelectorAll("pre code"),
        (code) => code.textContent,
      ),
    ).toEqual([source, source, source]);
    expect(highlight).toHaveBeenCalledTimes(1);
    expect(highlight).toHaveBeenCalledWith(
      expect.objectContaining({ language: "javascript", mode: "source" }),
      expect.any(AbortSignal),
    );

    rerender(<SafeMarkdown markdown={markdown} policy="release-github" />);
    expect(container.querySelector(".syntax-token--keyword")).toBeNull();
    expect(highlight).toHaveBeenCalledTimes(1);
  });

  it("renders GFM tables, task lists, strike-through and autolinks", () => {
    const { container } = render(
      <SafeMarkdown
        markdown={
          "| A | B |\n|---|---|\n| x | y |\n\n- [x] done\n\n~~old~~\n\nhttps://example.com"
        }
        policy="file"
      />,
    );
    const table = screen.getByRole("table");
    expect(table.parentElement?.tabIndex).toBe(0);
    expect(screen.getByRole("columnheader", { name: "A" })).toBeTruthy();
    expect(container.querySelector('input[type="checkbox"]')).not.toBeNull();
    expect(container.querySelector("del")?.textContent).toBe("old");
    expect(
      screen.getByRole("button", { name: /https:\/\/example.com/ }),
    ).toBeTruthy();
  });

  it("bounds pathological blockquote nesting near two MiB within the 500 ms render budget", () => {
    const markdown = `${"> ".repeat(1_048_570)}nested text`;
    const byteLength = new TextEncoder().encode(markdown).byteLength;
    expect(byteLength).toBe(2_097_151);
    expect(byteLength).toBeLessThanOrEqual(2 * 1024 * 1024);
    const start = performance.now();
    const { container } = render(
      <SafeMarkdown markdown={markdown} policy="file" />,
    );
    const elapsedMs = performance.now() - start;
    expect(elapsedMs).toBeLessThanOrEqual(500);
    expect(container.textContent).toContain("nested text");
    expect(container.textContent).toContain("demasiados niveles");
    expect(container.querySelectorAll("blockquote").length).toBeLessThan(64);
  });

  it("flattens AST structures that exceed the nesting limit", () => {
    const nestedLists = Array.from(
      { length: 40 },
      (_, index) => `${"  ".repeat(index)}- level ${String(index)}`,
    ).join("\n");
    const { container } = render(
      <SafeMarkdown markdown={`${nestedLists}\n  - deep`} policy="file" />,
    );
    expect(container.textContent).toContain("deep");
    expect(container.textContent).toContain("demasiados niveles");
    expect(container.querySelectorAll("ul").length).toBeLessThan(64);
  });

  it("keeps HTML inert and reports HTML nodes present in react-markdown 10", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(
      <SafeMarkdown
        markdown={
          '<script>alert(1)</script><iframe src="x"></iframe><object></object><embed><style>body{}</style><img onerror="alert(1)" src="x"><form><input></form>'
        }
        policy="file"
      />,
    );
    expect(
      container.querySelector(
        "script,iframe,object,embed,style,img,form,[onerror]",
      ),
    ).toBeNull();
    expect(
      [...container.querySelectorAll("*")].some((element) =>
        [...element.attributes].some((attribute) =>
          /^on/i.test(attribute.name),
        ),
      ),
    ).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByText(/HTML/)).toBeTruthy();
  });

  it("removes inline HTML from paragraphs and reports it", () => {
    const { container } = render(
      <SafeMarkdown
        markdown={
          "texto <img src=x onerror=alert(1)> fin\n\n<span onclick=x>a</span>"
        }
        policy="file"
      />,
    );

    expect(container.querySelector("img,span,[onerror],[onclick]")).toBeNull();
    expect(container.textContent).toContain("texto  fin");
    expect(container.textContent).toContain("a");
    expect(
      [...container.querySelectorAll("*")].some((element) =>
        [...element.attributes].some((attribute) =>
          /^on/i.test(attribute.name),
        ),
      ),
    ).toBe(false);
    expect(screen.getByText(/HTML/)).toBeTruthy();
  });

  it("shows every image as inert alt text with its destination", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(
      <SafeMarkdown
        markdown={
          "![local](./a.png) ![remote](https://e.test/a.png) ![data](data:image/png,x)"
        }
        policy="file"
      />,
    );
    expect(container.querySelector("img")).toBeNull();
    const markers = [...container.querySelectorAll(".markdown-image")].map(
      (node) => node.textContent,
    );
    expect(markers).toEqual([
      "local ./a.png",
      "remote https://e.test/a.png",
      "data data:image/png,x",
    ]);
    expect(fetch).not.toHaveBeenCalled();
    expect(openExternalUrl).not.toHaveBeenCalled();
  });

  it("shows GitLab images as inert alt text with every destination", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(
      <SafeMarkdown
        markdown={
          "![local](./a.png) ![remote](https://e.test/a.png) ![data](data:image/png,x)"
        }
        policy="release-gitlab"
        releaseUrl="https://gitlab.com/o/r/-/releases/v1"
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(
      [...container.querySelectorAll(".markdown-image")].map(
        (node) => node.textContent,
      ),
    ).toEqual([
      "local ./a.png",
      "remote https://e.test/a.png",
      "data data:image/png,x",
    ]);
    expect(fetch).not.toHaveBeenCalled();
    expect(openExternalUrl).not.toHaveBeenCalled();
  });

  it("keeps GitHub release images hidden as in v0.9", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(
      <SafeMarkdown
        markdown="![remote](https://e.test/a.png)"
        policy="release-github"
        releaseUrl="https://github.com/o/r/releases/tag/v1"
      />,
    );
    expect(container.querySelector("img,.markdown-image")).toBeNull();
    expect(screen.queryByText("remote")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(openExternalUrl).not.toHaveBeenCalled();
  });

  it("opens only absolute credential-free HTTPS links after activation", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    render(
      <SafeMarkdown
        markdown={
          "[safe](https://example.com) [relative](../x) [anchor](#x) [mail](mailto:a@b.test) [http](http://e.test) [js](javascript:alert(1)) [auth](https://u:p@e.test)"
        }
        policy="file"
      />,
    );
    const inertLinks: [string, string][] = [
      ["relative", "../x"],
      ["anchor", "#x"],
      ["mail", "mailto:a@b.test"],
      ["http", "http://e.test"],
      ["js", "javascript:alert(1)"],
      ["auth", "https://u:p@e.test"],
    ];
    const renderedInertLinks = [
      ...document.querySelectorAll<HTMLElement>(".release-detail__link-text"),
    ].map((node) => node.textContent);
    for (const [label, destination] of inertLinks) {
      expect(renderedInertLinks).toContain(`${label}${destination}`);
    }
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(openExternalUrl).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button"));
    expect(openExternalUrl).toHaveBeenCalledWith("https://example.com/");
  });

  it("preserves GitHub relative links and shows GitLab relatives as text", () => {
    const { rerender } = render(
      <SafeMarkdown
        markdown="[compare](../compare/v1)"
        policy="release-github"
        releaseUrl="https://github.com/o/r/releases/tag/v1"
      />,
    );
    expect(screen.getByRole("button")).toBeTruthy();
    rerender(
      <SafeMarkdown
        markdown="[compare](../compare/v1)"
        policy="release-gitlab"
        releaseUrl="https://gitlab.com/o/r/-/releases/v1"
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    const inertLinks: [string, string][] = [
      ["compare", "../compare/v1"],
      ["upload", "/uploads/image.png"],
    ];
    rerender(
      <SafeMarkdown
        markdown="[compare](../compare/v1) [upload](/uploads/image.png)"
        policy="release-gitlab"
        releaseUrl="https://gitlab.com/o/r/-/releases/v1"
      />,
    );
    const renderedInertLinks = [
      ...document.querySelectorAll<HTMLElement>(".release-detail__link-text"),
    ].map((node) => node.textContent);
    for (const [label, destination] of inertLinks) {
      expect(renderedInertLinks).toContain(`${label}${destination}`);
    }
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

describe("isMarkdownPath", () => {
  it.each(["README.MD", "notas.Markdown", "folder/file.md", ".markdown"])(
    "accepts %s",
    (path) => {
      expect(isMarkdownPath(path)).toBe(true);
    },
  );
  it.each(["readme.mdx", "md.txt", "folder.md/file", ""])(
    "rejects %s",
    (path) => {
      expect(isMarkdownPath(path)).toBe(false);
    },
  );
});
