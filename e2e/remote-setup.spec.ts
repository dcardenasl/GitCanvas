import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

import { $, $$, browser, expect } from "@wdio/globals";
import { setOptions } from "expect-webdriverio";

import { e2eRemoteBare, e2eRepository } from "../wdio.conf";
import { waitForHistory } from "./history";
import { setReactSelectValue } from "./interactions";

setOptions({ wait: 20_000, interval: 250 });

// Never contacted: connecting a remote only stores the address.
const EXAMPLE_URL = "https://example.invalid/e2e/remote-setup.git";

/** Git against the owned fixture; nothing here touches a developer repository. */
function git(...args: string[]): string {
  return execFileSync("git", ["-C", e2eRepository, ...args], {
    encoding: "utf8",
  }).trim();
}

/** Git against the local bare target, by explicit git directory. */
function bare(...args: string[]): string {
  return execFileSync("git", [`--git-dir=${e2eRemoteBare}`, ...args], {
    encoding: "utf8",
  }).trim();
}

function configValue(key: string): string | null {
  try {
    return git("config", "--get", key);
  } catch {
    return null;
  }
}

async function setAppearance(
  language: "en" | "es",
  theme: "light" | "dark",
): Promise<void> {
  const preferences = await $(".preferences-menu__toggle");
  await preferences.click();
  await setReactSelectValue(".language-selector__select", language);
  await setReactSelectValue(".theme-selector__select", theme);
  await browser.waitUntil(
    async () => (await $("html").getAttribute("lang")) === language,
    { timeoutMsg: `expected ${language} interface` },
  );
  await browser.waitUntil(
    async () =>
      (await browser.execute(() => document.documentElement.dataset.theme)) ===
      theme,
    { timeoutMsg: `expected ${theme} theme` },
  );
  await preferences.click();
}

/** The toolbar's push button, found by its text in either language. */
async function pushButton() {
  return $(
    '//header//button[normalize-space()="Enviar cambios" or normalize-space()="Push changes"]',
  );
}

async function openDialog(selector: string): Promise<void> {
  await browser.waitUntil(
    async () =>
      (await $(selector).isExisting()) && (await $(selector).isDisplayed()),
    { timeout: 10_000, timeoutMsg: `dialog did not open: ${selector}` },
  );
}

/** Cancel is the first action button of the open modal. */
async function cancelDialog(): Promise<void> {
  await $(
    "dialog[open] .confirm__actions .button:not(.button--primary)",
  ).click();
  await browser.waitUntil(async () => !(await $("dialog[open]").isExisting()), {
    timeoutMsg: "dialog did not close",
  });
}

async function reopen(): Promise<void> {
  await browser.refresh();
  await waitForHistory(1);
}

describe("remote setup from the active tab", () => {
  let destinationVerified = false;

  before(async () => {
    await waitForHistory(1);
    await browser.setWindowSize(940, 600);
  });

  it("starts without origin and leaves the bare empty", () => {
    expect(configValue("remote.origin.url")).toBeNull();
    expect(bare("for-each-ref")).toBe("");
    expect(git("rev-parse", "--abbrev-ref", "HEAD")).toBe("main");
    expect(git("tag", "--list")).toBe("witness");
    expect(git("branch", "--list", "secondary")).toContain("secondary");
  });

  it("cancels the connection and then stores an HTTPS address without pushing", async () => {
    await setAppearance("es", "light");
    const connect = await $(".remote-controls .button");
    await connect.waitForDisplayed({ timeout: 20_000 });

    await connect.click();
    await openDialog("dialog[open].remote-dialog");
    await cancelDialog();
    expect(configValue("remote.origin.url")).toBeNull();

    await $(".remote-controls .button").click();
    await openDialog("dialog[open].remote-dialog");
    // With a stored GitHub token the dialog opens on the account picker.
    const tabs = await $$("dialog[open] .remote-dialog__tab");
    const manual = tabs[1];
    if (manual !== undefined) await manual.click();
    const input = await $("dialog[open] #connect-remote-manual-form input");
    await input.waitForDisplayed({ timeout: 10_000 });
    // React tracks the value through the native setter, so type it that way.
    await browser.execute(
      (element, value) => {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )?.set;
        if (setter === undefined) throw new Error("Input value setter missing");
        setter.call(element, value);
        element.dispatchEvent(new Event("input", { bubbles: true }));
      },
      input as unknown as HTMLInputElement,
      EXAMPLE_URL,
    );
    const submit = await $('dialog[open] button[type="submit"]');
    await submit.waitForExist({ timeout: 10_000 });
    await browser.waitUntil(async () => await submit.isEnabled(), {
      timeoutMsg: "the connect button stayed disabled",
    });
    await submit.click();
    await browser.waitUntil(
      async () => !(await $("dialog[open]").isExisting()),
      {
        timeoutMsg: "connect dialog did not close",
      },
    );

    expect(configValue("remote.origin.url")).toBe(EXAMPLE_URL);
    expect(bare("for-each-ref")).toBe("");
    expect(configValue("branch.main.remote")).toBeNull();
  });

  it("offers the first push to the local bare and cancels without sending", async () => {
    // The manual connection is local; point origin at the local bare outside
    // the app, then reopen so the toolbar reads the new destination.
    git("remote", "set-url", "origin", e2eRemoteBare);
    await reopen();

    await browser.waitUntil(
      async () =>
        (await browser.execute(
          () =>
            document.querySelector(".remote-controls code")?.textContent ?? "",
        )) !== "",
      { timeoutMsg: "the toolbar never showed the origin" },
    );
    const shown = await browser.execute(
      () => document.querySelector(".remote-controls code")?.textContent ?? "",
    );
    // Abort before any push unless the destination is exactly the local bare.
    if (path.basename(shown) !== "e2e-remote.git") {
      throw new Error(`unexpected push destination: ${shown}`);
    }
    destinationVerified = true;
    expect(configValue("remote.origin.url")).toBe(e2eRemoteBare);

    const button = await pushButton();
    await browser.waitUntil(async () => await button.isEnabled(), {
      timeoutMsg: "the first push was not offered",
    });

    for (const [language, theme] of [
      ["en", "light"],
      ["es", "light"],
      ["en", "dark"],
      ["es", "dark"],
    ] as const) {
      await setAppearance(language, theme);
      await browser.setWindowSize(940, 600);
      await browser.saveScreenshot(
        path.join(os.tmpdir(), `gitcanvas-rp4-bar-${language}-${theme}.png`),
      );
      await (await pushButton()).click();
      await openDialog("dialog[open]");
      await expect($("dialog[open]")).toHaveText(
        expect.stringContaining("main"),
      );
      await browser.saveScreenshot(
        path.join(os.tmpdir(), `gitcanvas-rp4-dialog-${language}-${theme}.png`),
      );
      await cancelDialog();
    }

    expect(bare("for-each-ref")).toBe("");
    expect(configValue("branch.main.remote")).toBeNull();
  });

  it("confirms once, sends only the current branch and saves tracking", async () => {
    if (!destinationVerified) throw new Error("destination was not verified");
    await setAppearance("es", "light");
    await (await pushButton()).click();
    await openDialog("dialog[open]");
    await $("dialog[open] .confirm__actions .button--primary").click();
    await browser.waitUntil(
      async () => !(await $("dialog[open]").isExisting()),
      {
        timeoutMsg: "push dialog did not close",
      },
    );
    await browser.waitUntil(() => bare("for-each-ref") !== "", {
      timeoutMsg: "the bare never received the branch",
    });

    const head = git("rev-parse", "HEAD");
    expect(bare("rev-parse", "refs/heads/main")).toBe(head);
    expect(bare("for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
    expect(bare("tag", "--list")).toBe("");
    expect(bare("branch", "--list", "secondary")).toBe("");
    expect(configValue("branch.main.remote")).toBe("origin");
    expect(configValue("branch.main.merge")).toBe("refs/heads/main");
  });

  it("offers the habitual push after reopening", async () => {
    await reopen();
    const button = await pushButton();
    await button.waitForDisplayed({ timeout: 20_000 });
    await browser.waitUntil(async () => await button.isEnabled(), {
      timeoutMsg: "the habitual push was not offered",
    });
    await button.click();
    await openDialog("dialog[open]");
    await expect($("dialog[open]")).toHaveText(
      expect.stringContaining("Enviar cambios"),
    );
    await cancelDialog();
    // Cancelling the habitual push changed nothing in the bare.
    expect(bare("for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
  });
});
