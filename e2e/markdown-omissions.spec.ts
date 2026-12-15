import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { browser, expect } from "@wdio/globals";

import { e2eRepository } from "../wdio.conf";
import { waitForHistory } from "./history";
import { setReactSelectValue } from "./interactions";

describe("markdown typed omissions", () => {
  it("markdown_omissions_aviso_tipado", async () => {
    await waitForHistory();
    const stages = execFileSync(
      "git",
      ["-C", e2eRepository, "ls-files", "--stage", "conflict.md"],
      { encoding: "utf8" },
    );
    expect(stages).toContain(" 1\tconflict.md");
    expect(stages).toContain(" 2\tconflict.md");
    expect(stages).toContain(" 3\tconflict.md");

    const localChanges = await browser.$('[aria-label="Cambios locales"]');
    await expect(localChanges).toBeDisplayed();
    await browser.waitUntil(
      async () =>
        browser.execute(
          () =>
            document
              .querySelector('[aria-label="Cambios locales"]')
              ?.textContent?.includes("nul-byte.md") ?? false,
        ),
      {
        timeout: 20_000,
        timeoutMsg: "the NUL omission fixture never appeared",
      },
    );
    const stagedFile = await browser.$(
      '//*[@aria-label="Cambios locales"]//button[contains(., "nul-byte.md")]',
    );
    await stagedFile.click();
    await browser.waitUntil(
      async () => (await browser.$(".file-diff")).isDisplayed(),
      { timeout: 20_000 },
    );
    await browser.waitUntil(
      async () =>
        (await browser.$(".file-diff .diff-viewer__notice")).isDisplayed(),
      { timeout: 20_000, timeoutMsg: "the typed file notice was not rendered" },
    );
    const notice = await browser.$(".file-diff .diff-viewer__notice");
    expect(await notice.getText()).toMatch(/binari|binary/i);
    expect(await browser.$(".file-diff").getText()).not.toContain(
      "nul omitted",
    );
    await expect(browser.$(".file-diff .markdown-preview")).not.toExist();
    await expect(browser.$(".file-diff .diff-line")).not.toExist();
    await expect(
      browser.$(".file-diff [aria-label^='Vista previa de']"),
    ).not.toExist();
  });

  it("markdown_omissions_regresion_completa", async () => {
    const stages = execFileSync(
      "git",
      ["-C", e2eRepository, "ls-files", "--stage", "conflict.md"],
      { encoding: "utf8" },
    );
    for (const stage of [
      " 1\tconflict.md",
      " 2\tconflict.md",
      " 3\tconflict.md",
    ]) {
      expect(stages).toContain(stage);
    }
    const intentStatus = execFileSync(
      "git",
      ["-C", e2eRepository, "status", "--short", "--", "intent.md"],
      { encoding: "utf8" },
    );
    expect(intentStatus).toMatch(/^ A\s+intent\.md$/m);

    // Looks among every notice in the open file, not only the first one, and
    // waits until a notice of the expected type is present.
    const noticeTexts = async (): Promise<string[]> => {
      const elements = await browser.$$(".file-diff .diff-viewer__notice");
      const texts: string[] = [];
      for (const element of elements) {
        texts.push(await element.getText());
      }
      return texts;
    };
    const omitted = async (notice: RegExp) => {
      await browser.waitUntil(
        async () => (await noticeTexts()).some((text) => notice.test(text)),
        {
          timeout: 20_000,
          timeoutMsg: `typed notice ${String(notice)} did not appear`,
        },
      );
      const text = await browser.$(".file-diff").getText();
      expect(text).toMatch(notice);
      expect(text).not.toContain("vivo no guardado");
      await expect(browser.$(".file-diff .markdown-preview")).not.toExist();
      await expect(browser.$(".file-diff .diff-line")).not.toExist();
      await expect(
        browser.$(".file-diff [aria-label^='Vista previa de']"),
      ).not.toExist();
    };
    // Each open waits for the header to name the requested file, so a click that
    // leaves the previous file open cannot make the next assertion pass.
    const expectOpenFile = async (name: string) => {
      await browser.waitUntil(
        async () => (await browser.$(".file-diff__path").getText()) === name,
        { timeout: 20_000, timeoutMsg: `file ${name} did not open` },
      );
    };
    const toolbarButton = (label: string) =>
      browser.$(
        `//div[contains(@class, 'file-diff__controls')]//button[normalize-space()="${label}"]`,
      );
    const openMode = async (label: string) => {
      const button = await toolbarButton(label);
      await button.waitForDisplayed();
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
    };
    const render = () => browser.$(".file-diff .markdown-preview");
    const code = () => browser.$(".file-diff .diff-line");
    const expectSingleToolbar = async () => {
      await expect(browser.$(".file-diff__body .segmented")).not.toExist();
      for (const label of ["Render", "Código", "Anterior", "Guardada"]) {
        await expect(await toolbarButton(label)).not.toExist();
      }
    };
    const localFile = async (
      group: "Preparados" | "Sin preparar",
      name: string,
    ) => {
      await (
        await browser.$(
          `//*[@aria-label="${group}"]//button[contains(., "${name}")]`,
        )
      ).click();
      await expectOpenFile(name);
    };
    await localFile("Preparados", "nul-byte.md");
    await omitted(/binari|binary/i);
    await localFile("Preparados", "staged.md");
    await omitted(/binari|binary/i);
    await localFile("Sin preparar", "unstaged.md");
    await omitted(/binari|binary/i);
    await localFile("Preparados", "conflict.md");
    await omitted(/conflicto|conflict/i);
    await localFile("Sin preparar", "intent.md");
    await expect(await render()).toHaveText("intent to add content");
    await localFile("Preparados", "guia.md");
    await expect(await render()).toBeDisplayed();
    await expectSingleToolbar();

    await openMode("Archivo completo");
    await expect(await code()).toBeDisplayed();
    await expect(await render()).not.toExist();
    await openMode("Vista previa");
    await expect(await render()).toBeDisplayed();
    await expect(await code()).not.toExist();
    await expect(
      browser.$(".file-diff .markdown-preview .syntax-token--keyword"),
    ).toHaveText("const");
    await browser.setWindowSize(940, 600);
    const preferences = await browser.$(".preferences-menu__toggle");
    const setAppearance = async (
      language: "en" | "es",
      theme: "light" | "dark",
    ) => {
      await preferences.click();
      await setReactSelectValue(".language-selector__select", language);
      await setReactSelectValue(".theme-selector__select", theme);
      await browser.waitUntil(
        async () => (await browser.$("html").getAttribute("lang")) === language,
      );
      await browser.waitUntil(
        async () =>
          (await browser.execute(
            () => document.documentElement.dataset.theme,
          )) === theme,
      );
      await preferences.click();
    };
    const markdownRegion = await browser.$(
      '[role="region"][aria-label*="guia.md"]',
    );
    await expect(await toolbarButton("Vista previa")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(await markdownRegion.getAttribute("aria-label")).toContain(
      "guia.md",
    );
    await browser.waitUntil(
      async () =>
        (await browser
          .$(".file-diff .markdown-preview")
          .getAttribute("dir")) === "auto",
      { timeout: 20_000, timeoutMsg: "Markdown preview lacks dir=auto" },
    );
    for (const [language, theme] of [
      ["en", "light"],
      ["es", "light"],
      ["en", "dark"],
      ["es", "dark"],
    ] as const) {
      await setAppearance(language, theme);
      await expect(markdownRegion).toBeDisplayed();
      expect(
        await browser.execute(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(940);
      await browser.saveScreenshot(
        path.join(
          os.tmpdir(),
          `gitcanvas-mv16-markdown-local-${language}-${theme}.png`,
        ),
      );
    }
    await setAppearance("es", "light");
    const toolbarGeometry = () =>
      browser.execute(() => {
        const header = document.querySelector<HTMLElement>(".file-diff__head");
        const title = header?.querySelector<HTMLElement>(".file-diff__path");
        const identity = header?.querySelector(".file-diff__identity");
        const controls = header?.querySelector(".file-diff__controls");
        if (!header || !title || !identity || !controls)
          throw new Error("File header missing");
        const bounds = header.getBoundingClientRect();
        const buttons = [...header.querySelectorAll("button")].map((button) =>
          button.getBoundingClientRect(),
        );
        const originalTitle = title.textContent;
        title.textContent =
          "documentation/".repeat(12) + "getting-started.markdown";
        const longTitleStaysContained =
          title.scrollWidth > title.clientWidth &&
          header.scrollWidth <= header.clientWidth;
        title.textContent = originalTitle;
        const active = [
          ...controls.querySelectorAll(
            '[role="group"] button[aria-pressed="true"]',
          ),
        ];
        return {
          width: document.documentElement.clientWidth,
          viewportHeight: document.documentElement.clientHeight,
          screenWidth: window.screen.availWidth,
          screenHeight: window.screen.availHeight,
          headerWidth: header.clientWidth,
          buttonsStayContained: buttons.every(
            (rect) =>
              rect.left >= bounds.left - 1 &&
              rect.right <= bounds.right + 1 &&
              rect.top >= bounds.top - 1 &&
              rect.bottom <= bounds.bottom + 1,
          ),
          compactTargets: buttons.every(
            (rect) => rect.height >= 24 && rect.width >= 24,
          ),
          longTitleStaysContained,
          activeCount: active.length,
          modePositions: [
            ...controls.querySelectorAll('[role="group"] button'),
          ].map((button) => {
            const rect = button.getBoundingClientRect();
            return [Math.round(rect.left), Math.round(rect.top)];
          }),
          singleRow:
            controls.getBoundingClientRect().top <
            identity.getBoundingClientRect().bottom,
        };
      });

    for (const [width, height] of [
      [940, 600],
      [1280, 800],
      [1440, 900],
    ] as const) {
      await browser.setWindowSize(width, height);
      const previewLayout = await toolbarGeometry();
      // The window manager caps the window at the screen and adds its own
      // frame, so compare against what the screen can actually give.
      const reachableWidth = Math.min(width, previewLayout.screenWidth);
      const reachableHeight = Math.min(height, previewLayout.screenHeight);
      expect(previewLayout.width).toBeLessThanOrEqual(width);
      expect(previewLayout.width).toBeGreaterThanOrEqual(reachableWidth - 24);
      expect(previewLayout.viewportHeight).toBeGreaterThan(
        reachableHeight - 100,
      );
      expect(previewLayout.viewportHeight).toBeLessThanOrEqual(height);
      expect(previewLayout.buttonsStayContained).toBe(true);
      expect(previewLayout.compactTargets).toBe(true);
      expect(previewLayout.longTitleStaysContained).toBe(true);
      expect(previewLayout.activeCount).toBe(1);
      expect(previewLayout.singleRow).toBe(previewLayout.headerWidth >= 900);

      await openMode("Archivo completo");
      await expect(await code()).toBeDisplayed();
      const sourceLayout = await toolbarGeometry();
      expect(sourceLayout.activeCount).toBe(1);
      expect(sourceLayout.buttonsStayContained).toBe(true);
      expect(sourceLayout.modePositions).toEqual(previewLayout.modePositions);
      await openMode("Vista previa");
      await expect(await render()).toBeDisplayed();
      expect(
        await browser.execute(() => {
          const preview = document.querySelector(".markdown-preview");
          return preview === null ? null : getComputedStyle(preview).fontSize;
        }),
      ).toBe("13px");
      await browser.saveScreenshot(
        path.join(os.tmpdir(), `gitcanvas-file-toolbar-${width}.png`),
      );
    }
    await browser.setWindowSize(940, 600);
    await localFile("Sin preparar", "guia.md");
    await omitted(/binari|binary/i);
    await localFile("Sin preparar", "large.md");
    await expect(browser.$(".file-diff .diff-viewer__notice")).toHaveText(
      expect.stringContaining("límite de la vista previa Markdown"),
    );
    await openMode("Archivo completo");
    await (
      await browser.$(".file-diff__body .diff-viewer__notice button")
    ).click();
    await expect(await code()).toBeDisplayed();
    await openMode("Vista previa");
    await expect(await code()).not.toExist();
    await expect(await render()).not.toExist();

    await (await browser.$("[data-stash-row]")).click();
    const stashFile = async (name: string) => {
      await (
        await browser.$(
          `//aside[contains(@class,"stash-detail")]//button[contains(@class,"file-row")][.//span[normalize-space()="${name}"]]`,
        )
      ).click();
      await expectOpenFile(name);
    };
    // The live, uncommitted text must never surface in any stash view.
    const expectNoLiveWorktreeText = async () => {
      expect(await browser.$(".file-diff").getText()).not.toContain(
        "vivo no guardado",
      );
    };
    await stashFile("stash.md");
    await openMode("Vista previa");
    await omitted(/binari|binary/i);
    await expectNoLiveWorktreeText();
    await openMode("Versión anterior");
    await expect(await code()).toBeDisplayed();
    await expect(await render()).not.toExist();
    await expectNoLiveWorktreeText();
    await openMode("Versión guardada");
    await omitted(/binari|binary/i);
    await stashFile("stash-previous.markdown");
    await openMode("Versión anterior");
    await omitted(/binari|binary/i);
    await openMode("Vista previa");
    await expect(await render()).toBeDisplayed();
    await expectSingleToolbar();
    expect((await toolbarGeometry()).buttonsStayContained).toBe(true);
    await openMode("Versión guardada");
    await expect(await code()).toBeDisplayed();
    await expect(await render()).not.toExist();
    await stashFile("stash-nul.md");
    await openMode("Vista previa");
    await omitted(/binari|binary/i);
    await stashFile("stash-large.md");
    await openMode("Vista previa");
    await expect(browser.$(".file-diff__body")).toHaveText(
      expect.stringContaining("límite de la vista previa Markdown"),
    );
    await openMode("Versión guardada");
    await (
      await browser.$(".file-diff__body .diff-viewer__notice button")
    ).click();
    await expect(await code()).toBeDisplayed();
    await expect(await render()).not.toExist();
    await expectNoLiveWorktreeText();
  });
});
