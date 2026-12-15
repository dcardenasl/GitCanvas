import os from "node:os";
import path from "node:path";

import { browser, expect } from "@wdio/globals";

import { clickAndConfirm, setReactSelectValue } from "./interactions";
import { waitForHistory } from "./history";

// The commit list is the sidebar column; the diff of the picked commit is the centre.
const VIEW = '//aside[@class="file-history"]';
const DETAIL = '[aria-label="Detalle del commit"]';

/**
 * Selects a commit and opens its file's history from the detail panel. A file
 * history replaces the graph, so an open one is closed first to reach the rows.
 */
async function openFileHistory(summary: string, file: string): Promise<void> {
  if (await browser.$(VIEW).isExisting()) {
    await clickAndConfirm(
      '//button[normalize-space()="Volver al gráfico"]',
      async () => {
        await browser.$(VIEW).waitForExist({ reverse: true, timeout: 20_000 });
      },
    );
  }
  const moreSelector = `//*[@aria-label="Detalle del commit"]//button[@aria-label="Más acciones de ${file}"]`;
  await clickAndConfirm(
    `//*[@role="row"][contains(., "${summary}")]`,
    async () => {
      await browser.$(moreSelector).waitForDisplayed({ timeout: 20_000 });
    },
  );
  const historySelector = `${VIEW}[@aria-label="Historial de ${file}"]`;
  await clickAndConfirm(moreSelector, async () => {
    await browser
      .$('//*[@role="menuitem"][normalize-space()="Historial"]')
      .waitForDisplayed({ timeout: 20_000 });
  });
  await clickAndConfirm(
    '//*[@role="menuitem"][normalize-space()="Historial"]',
    async () => {
      await browser.$(historySelector).waitForDisplayed({ timeout: 20_000 });
    },
  );
}

/** The history rows as their visible text, in the order the engine returned them. */
async function historyRows(): Promise<string[]> {
  const selector = `${VIEW}//ul[contains(@class, "file-history__rows")]/li`;
  // The view opens before its first page of commits arrives.
  await browser.waitUntil(
    async () => {
      const found = await browser.$$(selector);
      return (await found.length) > 0;
    },
    { timeout: 20_000, timeoutMsg: "the history never listed a commit" },
  );
  const rows = await browser.$$(selector);
  const texts: string[] = [];
  for (const row of rows) texts.push(await row.getText());
  return texts;
}

/** Exercises the per-file history on a fixture with each history shape. */
describe("file history", () => {
  before(async () => {
    await waitForHistory(4);
  });

  it("lists a deleted file's commits, including its merge and its earlier modification", async () => {
    await openFileHistory("delete notes.txt", "notes.txt");

    const rows = (await historyRows()).join("\n");
    expect(rows).toContain("delete notes.txt");
    expect(rows).toContain("resolve notes conflict");
    expect(rows).toContain("main change to notes");
    expect(rows).toContain("Fusión: comparada con su primer padre");
  });

  it("follows a rename and names the previous path of the row it came from", async () => {
    await openFileHistory("rename old.txt to renamed.txt", "renamed.txt");

    const rows = (await historyRows()).join("\n");
    expect(rows).toContain("Renombrado desde old.txt");
    expect(rows).toContain("base commit");
  });

  it("moves focus between rows with the keyboard", async () => {
    await openFileHistory("delete notes.txt", "notes.txt");

    const first = await browser.$(
      `${VIEW}//button[contains(., "delete notes.txt")]`,
    );
    await first.click();
    await browser.keys(["ArrowDown"]);
    const focused = await browser.execute(
      (): string => document.activeElement?.textContent ?? "",
    );
    expect(focused).toContain("resolve notes conflict");
  });

  it("shows a picked commit's change and jumps to it in the graph", async () => {
    await openFileHistory("delete notes.txt", "notes.txt");

    await clickAndConfirm(
      `${VIEW}//button[contains(., "resolve notes conflict")]`,
      async () => {
        await browser
          .$('//button[normalize-space()="Mostrar en el gráfico"]')
          .waitForDisplayed({ timeout: 20_000 });
      },
    );
    await clickAndConfirm(
      '//button[normalize-space()="Mostrar en el gráfico"]',
      async () => {
        await browser.$(VIEW).waitForExist({ reverse: true, timeout: 20_000 });
      },
    );
    expect(await (await browser.$(DETAIL)).getText()).toContain(
      "resolve notes conflict",
    );
  });

  it("keeps the file history inside a 940 by 600 window in light and dark themes", async () => {
    await browser.setWindowSize(940, 600);
    for (const theme of ["light", "dark"] as const) {
      await clickAndConfirm(
        ".preferences-menu__toggle",
        async () => await expect($(".preferences-menu__panel")).toBeDisplayed(),
      );
      await setReactSelectValue(".theme-selector__select", theme);
      await clickAndConfirm(
        ".preferences-menu__toggle",
        async () =>
          await expect($(".preferences-menu__panel")).not.toBeDisplayed(),
      );
      await openFileHistory("delete notes.txt", "notes.txt");

      const fits = await browser.execute(() => {
        const root = document.documentElement;
        return root.scrollWidth <= root.clientWidth;
      });
      expect(fits).toBe(true);
      await browser.saveScreenshot(
        path.join(os.tmpdir(), `gitcanvas-file-history-${theme}.png`),
      );
      await clickAndConfirm(
        '//button[normalize-space()="Volver al gráfico"]',
        async () => {
          await browser
            .$(VIEW)
            .waitForExist({ reverse: true, timeout: 20_000 });
        },
      );
    }
  });

  it("keeps the same control order when entering the history of a Markdown file", async () => {
    const toolbar = ".file-diff__head";
    const button = (label: string) =>
      `//header[contains(@class, 'file-diff__head')]//button[normalize-space()="${label}"]`;
    const labels = () =>
      browser.execute((selector) => {
        const header = document.querySelector(selector);
        if (header === null) throw new Error("File toolbar is missing");
        const bounds = header.getBoundingClientRect();
        const controls = [...header.querySelectorAll("button")];
        return {
          names: controls.map((control) => control.textContent?.trim()),
          fits: controls.every((control) => {
            const rect = control.getBoundingClientRect();
            return (
              rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
            );
          }),
        };
      }, toolbar);

    await browser.setWindowSize(940, 600);
    await clickAndConfirm(
      '//*[@role="row"][contains(., "main change to notes")]',
      async () => {
        await browser
          .$(
            '//*[@aria-label="Detalle del commit"]//button[contains(@class, "file-row")][contains(., "guia.md")]',
          )
          .waitForDisplayed();
      },
    );
    await clickAndConfirm(
      '//*[@aria-label="Detalle del commit"]//button[contains(@class, "file-row")][contains(., "guia.md")]',
      async () =>
        await expect(browser.$(".markdown-preview h1")).toHaveText(
          "Guía revisada",
        ),
    );
    const reading = ["Cambios", "Vista previa", "Archivo completo"];
    expect(await labels()).toEqual({
      names: ["Volver al gráfico", ...reading, "Historial"],
      fits: true,
    });

    // The history replaces the graph and its first page arrives over IPC. The
    // header is first drawn for the loading state and then replaced when the
    // diff view loads, so a reference taken early goes stale and never reads as
    // displayed again: the button is looked up again on every attempt.
    await clickAndConfirm(button("Historial"), async () => {
      await browser.waitUntil(
        async () => await browser.$(button("Volver al archivo")).isDisplayed(),
        {
          timeout: 20_000,
          timeoutMsg: "the history header never showed its back button",
        },
      );
      await expect(browser.$(".markdown-preview h1")).toHaveText(
        "Guía revisada",
        { wait: 20_000 },
      );
    });
    expect(await labels()).toEqual({
      names: ["Volver al archivo", ...reading, "Mostrar en el gráfico"],
      fits: true,
    });
    expect(
      await browser
        .$(`${VIEW}//button[starts-with(normalize-space(), "Volver")]`)
        .isExisting(),
    ).toBe(false);

    await clickAndConfirm(button("Archivo completo"), async () => {
      await expect(browser.$(button("Archivo completo"))).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
    await clickAndConfirm(
      `${VIEW}//button[contains(., "base commit")]`,
      async () => {
        await expect(browser.$(".diff-line__text")).toHaveText(
          "# Guía inicial",
        );
      },
    );
    for (const [width, height] of [
      [940, 600],
      [1440, 900],
    ] as const) {
      await browser.setWindowSize(width, height);
      expect(await labels()).toEqual({
        names: [
          "Volver al archivo",
          ...reading,
          "Ajustar líneas",
          "Mostrar en el gráfico",
        ],
        fits: true,
      });
      await browser.saveScreenshot(
        path.join(os.tmpdir(), `gitcanvas-history-controls-${width}.png`),
      );
    }

    await clickAndConfirm(button("Volver al archivo"), async () => {
      await browser.$(VIEW).waitForExist({ reverse: true });
      await expect(browser.$(".file-diff__path")).toHaveText("guia.md");
    });
  });
});
