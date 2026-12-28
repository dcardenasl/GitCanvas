import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { browser, expect } from "@wdio/globals";
import { setOptions } from "expect-webdriverio";
import { e2eRepository } from "../wdio.conf";
import { waitForHistory } from "./history";
import { clickAndConfirm } from "./interactions";

setOptions({ wait: 20_000, interval: 250 });

const NOTICE = ".actions__notice";

/** Git runs only against this run's own synthetic repository. */
function git(...args: string[]): string {
  return execFileSync("git", ["-C", e2eRepository, ...args], {
    encoding: "utf8",
  });
}

function read(name: string): string {
  return fs.readFileSync(path.join(e2eRepository, name), "utf8");
}

/** Local branch names, as Git lists them. */
function branches(): string[] {
  return git("branch", "--format=%(refname:short)")
    .split("\n")
    .filter((line) => line !== "");
}

/** Waits for a condition on the repository, which the app changes asynchronously. */
async function eventually(
  description: string,
  condition: () => boolean,
): Promise<void> {
  await browser.waitUntil(async () => Promise.resolve(condition()), {
    timeout: 20_000,
    timeoutMsg: description,
  });
}

function dialogButton(label: string): string {
  return `//dialog//button[normalize-space()="${label}"]`;
}

/** Opens a branch's three-dot menu and picks one item by its exact text. */
async function chooseFromBranchMenu(
  branch: string,
  item: string,
): Promise<void> {
  const trigger = `[aria-label="Acciones de ${branch}"]`;
  await browser.$(trigger).waitForExist({ timeout: 20_000 });
  await clickAndConfirm(trigger, async () => {
    await expect(browser.$(".context-menu")).toBeDisplayed();
  });
  await clickAndConfirm(
    `//button[@role="menuitem"][contains(normalize-space(.), "${item}")]`,
    async () => {
      await expect(browser.$(".context-menu")).not.toExist();
    },
  );
}

/** Types into the single text field of the open dialog, replacing what is there. */
async function typeInDialog(value: string): Promise<void> {
  const input = await browser.$('dialog input[type="text"]');
  await input.waitForDisplayed({ timeout: 20_000 });
  await input.setValue(value);
}

describe("branch writes through the native app", () => {
  before(async () => {
    await waitForHistory(1);
  });

  it("creates, renames, deletes and undoes the deletion of a branch", async () => {
    const head = git("rev-parse", "HEAD").trim();

    await clickAndConfirm(
      '//button[normalize-space()="Nueva rama"]',
      async () => {
        await expect(browser.$("dialog")).toBeDisplayed();
      },
    );
    await typeInDialog("feature");
    await (await browser.$(dialogButton("Crear rama"))).click();
    await expect(browser.$("dialog")).not.toExist();
    await eventually("the branch was not created", () =>
      branches().includes("feature"),
    );
    // Creating does not switch unless asked.
    expect(git("branch", "--show-current").trim()).toBe("main");
    expect(git("rev-parse", "feature").trim()).toBe(head);
    await expect(browser.$(NOTICE)).toHaveText(
      expect.stringContaining("Se creó feature."),
    );

    await chooseFromBranchMenu("feature", "Renombrar rama…");
    await typeInDialog("renamed");
    await (await browser.$(dialogButton("Renombrar"))).click();
    await expect(browser.$("dialog")).not.toExist();
    await eventually("the branch was not renamed", () => {
      const names = branches();
      return names.includes("renamed") && !names.includes("feature");
    });
    expect(git("rev-parse", "renamed").trim()).toBe(head);
    await expect(browser.$(NOTICE)).toHaveText(
      expect.stringContaining("Se renombró feature a renamed."),
    );

    await chooseFromBranchMenu("renamed", "Eliminar rama…");
    const confirm = await browser.$(dialogButton("Eliminar rama"));
    await confirm.waitForEnabled({ timeout: 20_000 });
    await confirm.click();
    await expect(browser.$("dialog")).not.toExist();
    await eventually(
      "the branch was not deleted",
      () => !branches().includes("renamed"),
    );
    await expect(browser.$(NOTICE)).toHaveText(
      expect.stringContaining("Se eliminó renamed"),
    );

    await clickAndConfirm(
      `//div[contains(@class,"actions__notice")]//button[normalize-space()="Deshacer"]`,
      async () => {
        await expect(browser.$(NOTICE)).toHaveText(
          expect.stringContaining("Se restauró renamed."),
        );
      },
    );
    expect(branches()).toContain("renamed");
    expect(git("rev-parse", "renamed").trim()).toBe(head);
  });

  it("saves local changes as a stash and switches when the switch would discard them", async () => {
    const side = git("rev-parse", "side").trim();
    fs.writeFileSync(path.join(e2eRepository, "a.txt"), "local work\n");
    fs.writeFileSync(path.join(e2eRepository, "scratch.txt"), "untracked\n");

    await chooseFromBranchMenu("side", "Cambiar a side");
    await expect(browser.$("dialog")).toHaveText(
      expect.stringContaining("Hay cambios sin guardar"),
    );
    // Nothing moved while the dialog is open.
    expect(git("branch", "--show-current").trim()).toBe("main");
    expect(read("a.txt")).toBe("local work\n");

    await typeInDialog("e2e switch");
    await (await browser.$(dialogButton("Guardar y cambiar"))).click();
    await expect(browser.$("dialog")).not.toExist();

    await eventually("the switch to side did not happen", () => {
      return git("branch", "--show-current").trim() === "side";
    });
    expect(git("rev-parse", "HEAD").trim()).toBe(side);
    expect(read("a.txt")).toBe("side\n");
    expect(git("status", "--porcelain")).toBe("");
    // The work is in a stash, untracked file included, and was not applied on side.
    const subjects = git("stash", "list", "--format=%gs")
      .split("\n")
      .filter((line) => line !== "");
    expect(subjects).toHaveLength(1);
    expect(subjects[0]).toContain("e2e switch");
    expect(git("show", "stash@{0}:a.txt")).toBe("local work\n");
    expect(git("show", "stash@{0}^3:scratch.txt")).toBe("untracked\n");
    await expect(browser.$(NOTICE)).toHaveText(
      expect.stringContaining("Se guardaron tus cambios como stash"),
    );
  });
});
