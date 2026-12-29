import fs from "node:fs";
import path from "node:path";

import { $, $$, browser } from "@wdio/globals";
import { WebDriverVideoRecorder } from "../../../../bitacora-engine/core/video/adapters/wdio.mjs";

import { e2eRepository } from "../../wdio.conf";
import { setReactSelectValue } from "../../e2e/interactions";

const output = process.env.GITCANVAS_CAPTURE_OUTPUT;
const HEADER_MENU = '.stash-section [aria-label="Stash actions"]';

/** Menu items carry no stable selector, so the one to press is marked first. */
async function mark(selector: string, label: string): Promise<string> {
  await browser.waitUntil(
    () =>
      browser.execute(
        (s, text) => {
          const hit = [...document.querySelectorAll(s)].find(
            (node) => node.textContent?.trim() === text,
          );
          hit?.setAttribute("data-demo-target", text);
          return hit !== undefined;
        },
        selector,
        label,
      ),
    { timeoutMsg: `"${label}" did not appear` },
  );
  return `[data-demo-target="${label}"]`;
}

describe("GitCanvas stash demo recording", () => {
  it("records saving changes and bringing them back", async () => {
    if (output === undefined) {
      throw new Error("GITCANVAS_CAPTURE_OUTPUT is required for the recording");
    }
    const file = path.join(e2eRepository, "a.txt");
    const handles = await browser.getWindowHandles();
    if (handles[0] !== undefined) await browser.switchToWindow(handles[0]);
    await browser.setWindowSize(940, 600);
    await browser.waitUntil(
      async () => (await $$('[role="row"]').length) >= 1,
      { timeout: 20_000, timeoutMsg: "the repository history did not render" },
    );
    await $(".preferences-menu__toggle").click();
    await setReactSelectValue(".language-selector__select", "en");
    await setReactSelectValue(".theme-selector__select", "light");
    await $(".preferences-menu__toggle").click();
    fs.writeFileSync(file, "base\nwork in progress\n");
    await $(HEADER_MENU).waitForDisplayed({ timeout: 20_000 });

    const recorder = new WebDriverVideoRecorder({
      browser,
      outputPath: output,
      brandTag: "OFFLINE LOCAL DEMO · STASH",
      width: 940,
      height: 600,
      fps: 15,
    });
    await recorder.init();
    try {
      // No title card, and the banner sits on the right so it never covers the
      // sidebar, where this scene happens.
      await browser.execute(() => {
        document.querySelector("#demo-splash")?.remove();
        const banner = document.querySelector<HTMLElement>("#demo-banner");
        if (banner !== null) {
          banner.style.left = "auto";
          banner.style.right = "16px";
          banner.style.bottom = "16px";
        }
      });
      await recorder.banner(
        "Set your work aside",
        "Save uncommitted changes as a stash.",
        "STASH",
      );
      await recorder.click(HEADER_MENU);
      await recorder.click(
        await mark('[role="menuitem"]', "Save changes as stash"),
      );
      const input = await $('dialog input[type="text"]');
      await input.waitForDisplayed({ timeout: 20_000 });
      await input.setValue("Half-finished search filter");
      await recorder.hold(20);
      await recorder.click(await mark("dialog button", "Save"));
      await browser.waitUntil(
        () => Promise.resolve(fs.readFileSync(file, "utf8") === "base\n"),
        { timeoutMsg: "the changes were not stashed" },
      );
      await $("[data-stash-row]").waitForExist({ timeout: 20_000 });
      await recorder.hold(24);
      await recorder.banner(
        "Bring it back",
        "Apply and remove restores the changes. Discard can be undone.",
        "STASH",
      );
      await recorder.click('[aria-label="Actions for stash@{0}"]');
      await recorder.click(await mark('[role="menuitem"]', "Apply and remove"));
      await browser.waitUntil(
        () =>
          Promise.resolve(
            fs.readFileSync(file, "utf8") === "base\nwork in progress\n",
          ),
        { timeoutMsg: "the stash was not applied" },
      );
      await recorder.hold(36);
    } finally {
      await recorder.finish();
    }
  });
});
