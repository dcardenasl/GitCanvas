import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { browser, expect } from "@wdio/globals";
import { setOptions } from "expect-webdriverio";
import { e2eRepository } from "../wdio.conf";
import { waitForHistory } from "./history";
import { clickAndConfirm } from "./interactions";

// Saving and applying read and write the whole tree; give slow runners room.
setOptions({ wait: 20_000, interval: 250 });

const HEADER_MENU = '.stash-section [aria-label="Acciones del stash"]';
const STATUS = ".stash-actions__status";

/** Git runs only against this run's own synthetic repository. */
function git(...args: string[]): string {
  return execFileSync("git", ["-C", e2eRepository, ...args], {
    encoding: "utf8",
  });
}

function read(name: string): string {
  return fs.readFileSync(path.join(e2eRepository, name), "utf8");
}

function exists(name: string): boolean {
  return fs.existsSync(path.join(e2eRepository, name));
}

function write(name: string, content: string): void {
  fs.writeFileSync(path.join(e2eRepository, name), content);
}

/** Stash messages, newest first, as Git itself lists them. */
function stashSubjects(): string[] {
  return git("stash", "list", "--format=%gs")
    .split("\n")
    .filter((line) => line !== "");
}

/** Returns the working tree and index to the last commit, as a person would. */
function resetTree(): void {
  git("reset", "--hard");
  git("clean", "-fd");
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

/** Reads the inventory count in the page, avoiding driver differences when reading text. */
async function expectCount(expected: string): Promise<void> {
  const shown = () =>
    browser.execute(
      () =>
        document
          .querySelector(".stash-section .sidebar__count")
          ?.textContent?.trim() ?? null,
    );
  try {
    await browser.waitUntil(async () => (await shown()) === expected, {
      timeout: 20_000,
    });
  } catch (error) {
    const notice = await browser.execute(
      () => document.querySelector(".stash-actions__status")?.textContent ?? "",
    );
    throw new Error(
      `stash count is ${JSON.stringify(await shown())}, expected ${expected}; notice: ${JSON.stringify(notice)}; git: ${JSON.stringify(stashSubjects())}; reflog: ${JSON.stringify(exists(".git/logs/refs/stash") ? read(".git/logs/refs/stash") : null)}; refs: ${JSON.stringify(git("show-ref"))}`,
      { cause: error },
    );
  }
}

/** Opens a three-dot menu and picks one item by its exact text. */
async function chooseFromMenu(trigger: string, item: string): Promise<void> {
  await clickAndConfirm(trigger, async () => {
    await expect(browser.$(".context-menu")).toBeDisplayed();
  });
  await clickAndConfirm(
    `//button[@role="menuitem"][normalize-space()="${item}"]`,
    async () => {
      await expect(browser.$(".context-menu")).not.toExist();
    },
  );
}

function dialogButton(label: string): string {
  return `//dialog//button[normalize-space()="${label}"]`;
}

/** Saves the working tree through the header menu and its dialog. */
async function saveThroughTheApp(message: string): Promise<void> {
  await chooseFromMenu(HEADER_MENU, "Guardar cambios como stash");
  const input = await browser.$('dialog input[type="text"]');
  await input.waitForDisplayed({ timeout: 20_000 });
  await input.setValue(message);
  await (await browser.$(dialogButton("Guardar"))).click();
  await expect(browser.$("dialog")).not.toExist();
}

describe("stash writes through the native app", () => {
  let base = "";

  before(async () => {
    await waitForHistory(1);
    base = git("rev-parse", "HEAD").trim();
    await expectCount("0");
  });

  it("saves, applies and applies and removes", async () => {
    write("a.txt", "changed\n");
    write("new.txt", "untracked\n");
    await saveThroughTheApp("e2e saved");
    await expectCount("1");
    await eventually("the tree was not cleaned by saving", () => {
      return git("status", "--porcelain") === "";
    });
    expect(stashSubjects()).toHaveLength(1);
    expect(stashSubjects()[0]).toContain("e2e saved");
    // The untracked file went in with it: the box is checked by default.
    expect(exists("new.txt")).toBe(false);
    expect(read("a.txt")).toBe("base\n");
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("Stash guardado: e2e saved"),
    );

    await chooseFromMenu('[aria-label="Acciones de stash@{0}"]', "Aplicar");
    await eventually("apply did not restore the changes", () => {
      return read("a.txt") === "changed\n" && exists("new.txt");
    });
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("Stash aplicado. Sigue en la lista."),
    );
    // Apply keeps the entry.
    await expectCount("1");
    expect(stashSubjects()).toHaveLength(1);

    resetTree();
    await chooseFromMenu(
      '[aria-label="Acciones de stash@{0}"]',
      "Aplicar y quitar",
    );
    await eventually("apply and remove did not restore the changes", () => {
      return read("a.txt") === "changed\n" && exists("new.txt");
    });
    await expectCount("0");
    expect(stashSubjects()).toHaveLength(0);
    expect(git("rev-parse", "HEAD").trim()).toBe(base);
    resetTree();
  });

  it("discards a stash and undoes it", async () => {
    write("a.txt", "to discard\n");
    await saveThroughTheApp("e2e discard");
    await expectCount("1");
    const saved = git("rev-parse", "stash@{0}").trim();

    await chooseFromMenu('[aria-label="Acciones de stash@{0}"]', "Descartar");
    await expect(browser.$("dialog")).toHaveText(
      expect.stringContaining("e2e discard"),
    );
    // Cancelling leaves the stash alone.
    await (await browser.$(dialogButton("Cancelar"))).click();
    await expect(browser.$("dialog")).not.toExist();
    expect(stashSubjects()).toHaveLength(1);

    await chooseFromMenu('[aria-label="Acciones de stash@{0}"]', "Descartar");
    await (await browser.$(dialogButton("Descartar stash"))).click();
    await expect(browser.$("dialog")).not.toExist();
    await expectCount("0");
    expect(stashSubjects()).toHaveLength(0);
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("Stash descartado:"),
    );
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("e2e discard"),
    );

    await clickAndConfirm(
      `//div[contains(@class,"stash-actions__status")]//button[normalize-space()="Deshacer"]`,
      async () => {
        await expectCount("1");
      },
    );
    expect(stashSubjects()).toHaveLength(1);
    expect(stashSubjects()[0]).toContain("e2e discard");
    // Undo brings back the very same saved commit.
    expect(git("rev-parse", "stash@{0}").trim()).toBe(saved);
  });

  it("offers a branch for a stash that does not apply and keeps the changes there", async () => {
    // The kept stash changed a.txt from "base"; move HEAD past it so applying conflicts.
    write("a.txt", "moved on\n");
    git("commit", "-am", "moves a.txt on");
    const moved = git("rev-parse", "HEAD").trim();

    await chooseFromMenu('[aria-label="Acciones de stash@{0}"]', "Aplicar");
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("entra en conflicto"),
    );
    // Nothing was touched.
    expect(read("a.txt")).toBe("moved on\n");
    expect(git("status", "--porcelain")).toBe("");

    await clickAndConfirm(
      `//div[contains(@class,"stash-actions__status")]//button[normalize-space()="Crear una rama desde este stash…"]`,
      async () => {
        await expect(browser.$("dialog")).toBeDisplayed();
      },
    );
    const input = await browser.$('dialog input[type="text"]');
    await input.setValue("from-stash");
    await (await browser.$(dialogButton("Crear rama"))).click();
    await expect(browser.$("dialog")).not.toExist();

    await eventually("the branch from the stash was not created", () => {
      return git("branch", "--show-current").trim() === "from-stash";
    });
    // It starts at the commit the stash was made on, with its changes applied.
    expect(git("rev-parse", "from-stash").trim()).toBe(base);
    expect(git("rev-parse", "main").trim()).toBe(moved);
    expect(read("a.txt")).toBe("to discard\n");
    // The stash came from "apply", so it stays in the list.
    expect(stashSubjects()).toHaveLength(1);
    await expect(browser.$(STATUS)).toHaveText(
      expect.stringContaining("Cambiaste a la rama nueva from-stash"),
    );
  });
});
