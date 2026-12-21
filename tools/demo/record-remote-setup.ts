import { execFileSync } from "node:child_process";
import fs from "node:fs";

import { $, $$, browser } from "@wdio/globals";
import { WebDriverVideoRecorder } from "../../../../bitacora-engine/core/video/adapters/wdio.mjs";

import { e2eRemoteBare, e2eRepository } from "../../wdio.conf";
import { setReactSelectValue } from "../../e2e/interactions";

const output = process.env.GITCANVAS_CAPTURE_OUTPUT;
const stage = process.env.GITCANVAS_DEMO_STAGE;
const fps = 15;

function git(...args: string[]): string {
  return execFileSync("git", ["-C", e2eRepository, ...args], {
    encoding: "utf8",
  }).trim();
}

function bare(...args: string[]): string {
  return execFileSync("git", [`--git-dir=${e2eRemoteBare}`, ...args], {
    encoding: "utf8",
  }).trim();
}

function remoteUrl(): string | null {
  try {
    return git("config", "--get", "remote.origin.url");
  } catch {
    return null;
  }
}

async function setEnglishLightAppearance(): Promise<void> {
  await $(".preferences-menu__toggle").click();
  await setReactSelectValue(".language-selector__select", "en");
  await setReactSelectValue(".theme-selector__select", "light");
  await browser.waitUntil(
    async () =>
      (await $("html").getAttribute("lang")) === "en" &&
      (await browser.execute(() => document.documentElement.dataset.theme)) ===
        "light",
    { timeoutMsg: "the demo appearance did not switch to English and light" },
  );
  await $(".preferences-menu__toggle").click();
}

describe("GitCanvas remote setup demo recording", () => {
  it(`records the ${stage ?? "remote setup"} scene`, async () => {
    if (output === undefined) {
      throw new Error("GITCANVAS_CAPTURE_OUTPUT is required for the recording");
    }
    if (stage !== "connect" && stage !== "first-push") {
      throw new Error("GITCANVAS_DEMO_STAGE must be connect or first-push");
    }

    const handles = await browser.getWindowHandles();
    if (handles[0] !== undefined) await browser.switchToWindow(handles[0]);
    await browser.setWindowSize(940, 600);
    await browser.waitUntil(
      async () => (await $$('[role="row"]').length) >= 1,
      { timeout: 20_000, timeoutMsg: "the repository history did not render" },
    );
    await setEnglishLightAppearance();

    const recorder = new WebDriverVideoRecorder({
      browser,
      outputPath: output,
      brandTag: "OFFLINE LOCAL DEMO · FIRST PUSH",
      width: 940,
      height: 600,
      fps,
    });

    await recorder.init();
    try {
      await recorder.hold(1);
      await browser.execute(() =>
        document.querySelector("#demo-splash")?.remove(),
      );
      if (stage === "connect") {
        if (remoteUrl() !== null) {
          throw new Error("the connection scene must start without an origin");
        }
        await recorder.banner(
          "Connect your repository",
          "Add a remote from the project you already have open.",
          "REMOTE SETUP",
        );
        await recorder.click(".remote-controls .button");
        await browser.waitUntil(async () => await $("dialog[open]").isDisplayed(), {
          timeoutMsg: "the remote connection dialog did not open",
        });
        const tabs = await $$("dialog[open] .remote-dialog__tab");
        if (tabs.length > 1) await tabs[tabs.length - 1]?.click();
        const input = await $(
          'dialog[open] #connect-remote-manual-form input',
        );
        await input.waitForDisplayed({ timeout: 10_000 });
        await recorder.click(
          'dialog[open] #connect-remote-manual-form input',
        );
        await input.setValue("https://example.invalid/gitcanvas-demo.git");
        const submit = await $(
          'dialog[open] .confirm__actions .button--primary',
        );
        await browser.waitUntil(async () => await submit.isEnabled(), {
          timeoutMsg: "the remote address was not accepted",
        });
        await recorder.banner(
          "Ready to connect",
          "Review the remote address before saving it.",
          "REMOTE SETUP",
        );
        await recorder.hold(30);
        return;
      }

      const configuredRemote = remoteUrl();
      if (
        configuredRemote === null ||
        fs.realpathSync(configuredRemote) !== fs.realpathSync(e2eRemoteBare)
      ) {
        throw new Error("the first-push scene must target the temporary local bare");
      }
      await recorder.banner(
        "Review the first push",
        "GitCanvas shows the branch and asks before sending anything.",
        "FIRST PUSH",
      );
      const push = await $(
        '//header//button[normalize-space()="Push changes" or normalize-space()="Enviar cambios"]',
      );
      await push.waitForDisplayed({ timeout: 20_000 });
      await browser.waitUntil(async () => await push.isEnabled(), {
        timeoutMsg: "the first push action was not enabled",
      });
      await browser.execute(() => {
        const button = [...document.querySelectorAll("header button")].find(
          (candidate) =>
            ["Push changes", "Enviar cambios"].includes(
              candidate.textContent?.trim() ?? "",
            ),
        );
        button?.setAttribute("data-demo-target", "first-push");
      });
      await recorder.click('[data-demo-target="first-push"]');
      await browser.waitUntil(async () => await $("dialog[open]").isDisplayed(), {
        timeoutMsg: "the first push confirmation did not open",
      });
      await recorder.hold(20);
      await recorder.click('dialog[open] .confirm__actions .button--primary');
      await browser.waitUntil(
        () => bare("for-each-ref", "--format=%(refname)") === "refs/heads/main",
        { timeoutMsg: "the local bare did not receive the planned branch" },
      );
      await browser.waitUntil(
        async () => !(await $("dialog[open]").isExisting()),
        { timeoutMsg: "the confirmation dialog stayed open after the push" },
      );
      await recorder.banner(
        "Your branch is published",
        "The upstream is saved for the next push.",
        "READY TO PUSH",
      );
      await recorder.hold(24);
    } finally {
      await recorder.finish();
    }
  });
});
