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
              ?.textContent?.includes("nul.md") ?? false,
        ),
      {
        timeout: 20_000,
        timeoutMsg: "the NUL omission fixture never appeared",
      },
    );
    const stagedFile = await browser.$(
      '//*[@aria-label="Cambios locales"]//button[contains(., "nul.md")]',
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
      const render = await browser.$(
        "//*[@class='file-diff']//*[@aria-label='Formato de vista previa Markdown']//button[normalize-space()='Render']",
      );
      if (await render.isExisting()) await expect(render).toBeDisabled();
    };
    // Each open waits for the header to name the requested file, so a click that
    // leaves the previous file open cannot make the next assertion pass.
    const expectOpenFile = async (name: string) => {
      await browser.waitUntil(
        async () => (await browser.$(".file-diff__path").getText()) === name,
        { timeout: 20_000, timeoutMsg: `file ${name} did not open` },
      );
    };
    // Reads the Render/Código controls of the open file; null when absent.
    const previewControls = () =>
      browser.execute(() => {
        const group = document.querySelector(
          '[aria-label="Formato de vista previa Markdown"]',
        );
        const buttons = [...(group?.querySelectorAll("button") ?? [])];
        const find = (label: string) =>
          buttons.find((button) => button.textContent?.trim() === label);
        return {
          codePressed: find("Código")?.getAttribute("aria-pressed") ?? null,
          renderDisabled: find("Render")?.disabled ?? null,
        };
      });
    // Local large file: after the whole-file expansion, Code stays pressed and
    // Render is blocked (MV20R-D03).
    const expectCodeWithRenderDisabled = async () => {
      expect(await previewControls()).toEqual({
        codePressed: "true",
        renderDisabled: true,
      });
    };
    // Stash TooLarge: the diff marks the file omitted, so no format control is
    // offered (MV20R-D05); a control that does exist must be blocked.
    const expectStashRenderBlocked = async () => {
      const controls = await previewControls();
      expect(controls.codePressed).toBeNull();
      expect(controls.renderDisabled).not.toBe(false);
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
    const localSide = async (side: "Anterior" | "Guardada") => {
      await (
        await browser.$(
          `//*[@class='file-diff']//*[@aria-label='Lado de vista previa Markdown']//button[normalize-space()='${side}']`,
        )
      ).click();
      await browser.waitUntil(
        async () =>
          browser.execute((wanted) => {
            const group = document.querySelector(
              '[aria-label="Lado de vista previa Markdown"]',
            );
            return [...(group?.querySelectorAll("button") ?? [])].some(
              (button) =>
                button.textContent?.trim() === wanted &&
                button.getAttribute("aria-pressed") === "true",
            );
          }, side),
        { timeout: 20_000 },
      );
    };

    await localFile("Preparados", "nul.md");
    await omitted(/binari|binary/i);
    await localFile("Preparados", "staged.md");
    await localSide("Guardada");
    await omitted(/binari|binary/i);
    await localSide("Anterior");
    await expect(browser.$(".file-diff .markdown-preview")).toBeDisplayed();
    await localSide("Guardada");
    await omitted(/binari|binary/i);
    await localFile("Sin preparar", "unstaged.md");
    await localSide("Guardada");
    await omitted(/binari|binary/i);
    await localFile("Preparados", "conflict.md");
    await omitted(/conflicto|conflict/i);
    await localSide("Guardada");
    await omitted(/conflicto|conflict/i);
    await localFile("Sin preparar", "intent.md");
    await localSide("Anterior");
    // The index side of an intent-to-add entry is typed IntentToAdd (worktree.rs).
    await omitted(/intent|marcado para añadir/i);
    await localFile("Preparados", "lados.markdown");
    await localSide("Anterior");
    await omitted(/binari|binary/i);
    await localSide("Guardada");
    await expect(browser.$(".file-diff .markdown-preview")).toBeDisplayed();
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
      '[role="region"][aria-label*="lados.markdown"]',
    );
    const renderButton = await browser.$(
      '//*[@aria-label="Formato de vista previa Markdown"]//button[normalize-space()="Render"]',
    );
    await browser.waitUntil(
      async () => (await renderButton.getAttribute("aria-pressed")) === "true",
      { timeout: 20_000, timeoutMsg: "Render button lacks its pressed state" },
    );
    expect(await markdownRegion.getAttribute("aria-label")).toContain(
      "lados.markdown",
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
    await localFile("Sin preparar", "lados.markdown");
    await localSide("Anterior");
    await expect(browser.$(".file-diff .markdown-preview")).toBeDisplayed();
    await localSide("Guardada");
    await omitted(/binari|binary/i);
    await localFile("Sin preparar", "large.md");
    await expect(browser.$(".file-diff .diff-viewer__notice")).toBeDisplayed();
    await (
      await browser.$(
        "//*[@class='file-diff']//button[normalize-space()='Ver archivo completo']",
      )
    ).click();
    await browser.waitUntil(
      async () => (await browser.$(".file-diff .diff-line")).isDisplayed(),
      { timeout: 20_000 },
    );
    await expectCodeWithRenderDisabled();

    await (await browser.$("[data-stash-row]")).click();
    const stashFile = async (name: string) => {
      await (
        await browser.$(
          `//aside[contains(@class,"stash-detail")]//button[contains(@class,"file-row")][.//span[normalize-space()="${name}"]]`,
        )
      ).click();
      await expectOpenFile(name);
    };
    const stashSide = async (side: "Versión anterior" | "Versión guardada") => {
      await (
        await browser.$(
          `//*[@class='file-diff']//*[@aria-label='Vista de lectura']//button[normalize-space()='${side}']`,
        )
      ).click();
    };
    // The live, uncommitted text must never surface in any stash view.
    const expectNoLiveWorktreeText = async () => {
      expect(await browser.$(".file-diff").getText()).not.toContain(
        "vivo no guardado",
      );
    };
    await stashFile("stash.md");
    await stashSide("Versión guardada");
    await omitted(/binari|binary/i);
    await expectNoLiveWorktreeText();
    await stashSide("Versión anterior");
    await expect(browser.$(".file-diff .markdown-preview")).toBeDisplayed();
    await expectNoLiveWorktreeText();
    await stashSide("Versión guardada");
    await omitted(/binari|binary/i);
    await stashFile("stash-previous.markdown");
    await stashSide("Versión anterior");
    await omitted(/binari|binary/i);
    await stashSide("Versión guardada");
    await expect(browser.$(".file-diff .markdown-preview")).toBeDisplayed();
    await stashFile("stash-nul.md");
    await stashSide("Versión guardada");
    await omitted(/binari|binary/i);
    await stashFile("stash-large.md");
    await stashSide("Versión guardada");
    await expect(browser.$(".file-diff .diff-viewer__notice")).toBeDisplayed();
    await (
      await browser.$(
        "//*[@class='file-diff']//button[normalize-space()='Ver archivo completo']",
      )
    ).click();
    await browser.waitUntil(
      async () => (await browser.$(".file-diff .diff-line")).isDisplayed(),
      { timeout: 20_000 },
    );
    await expectStashRenderBlocked();
    await expectNoLiveWorktreeText();
  });
});
