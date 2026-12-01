import { execFileSync } from "node:child_process";
import { browser, expect } from "@wdio/globals";

import { e2eRepository } from "../wdio.conf";
import { waitForHistory } from "./history";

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
});
