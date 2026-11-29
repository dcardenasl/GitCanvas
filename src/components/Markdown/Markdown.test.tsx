// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SafeMarkdown } from "./index";
import { isMarkdownPath } from "./isMarkdownPath";

const { openExternalUrl } = vi.hoisted(() => ({
  openExternalUrl: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../lib/ipc", () => ({ openExternalUrl }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  openExternalUrl.mockReset().mockResolvedValue(undefined);
});

describe("SafeMarkdown", () => {
  it("renders GFM tables, task lists, strike-through and autolinks", () => {
    const { container } = render(
      <SafeMarkdown
        markdown={
          "| A | B |\n|---|---|\n| x | y |\n\n- [x] done\n\n~~old~~\n\nhttps://example.com"
        }
        policy="file"
      />,
    );
    expect(container.querySelector("table")).not.toBeNull();
    expect(container.querySelector('input[type="checkbox"]')).not.toBeNull();
    expect(container.querySelector("del")?.textContent).toBe("old");
    expect(
      screen.getByRole("button", { name: /https:\/\/example.com/ }),
    ).toBeTruthy();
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
