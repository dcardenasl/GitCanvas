// @vitest-environment node
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { afterEach, describe, expect, it } from "vitest";
import { mochaHooks } from "../../e2e/health";

interface Page {
  captured?: unknown;
  overlay?: boolean;
  shell?: boolean;
  title?: string;
}

/** A browser whose `execute` evaluates the script against a fake page. */
function installBrowser(page: Page) {
  const document = {
    title: page.title ?? "GitCanvas",
    querySelector: (selector: string) => {
      if (selector === "vite-error-overlay") return page.overlay ? {} : null;
      if (selector === ".app-shell") return page.shell === false ? null : {};
      return null;
    },
  };
  const window = { __gitcanvasE2EErrors: page.captured };
  Object.assign(globalThis, {
    browser: {
      execute: (script: string) =>
        Promise.resolve(
          vm.runInNewContext(`(function () {${script}})()`, {
            window,
            document,
          }),
        ),
    },
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "browser");
});

describe("health root hook", () => {
  it("resolves for a healthy application", async () => {
    installBrowser({ captured: [] });
    await expect(mochaHooks.afterAll()).resolves.toBeUndefined();
  });

  it("rejects when the capture is missing", async () => {
    installBrowser({});
    await expect(mochaHooks.afterAll()).rejects.toThrow(/health check failed/);
  });

  it("rejects when errors were captured", async () => {
    installBrowser({ captured: ["boom"] });
    await expect(mochaHooks.afterAll()).rejects.toThrow(/boom/);
  });

  it("rejects when the Vite overlay is present", async () => {
    installBrowser({ captured: [], overlay: true });
    await expect(mochaHooks.afterAll()).rejects.toThrow(/health check failed/);
  });

  it("rejects when the title does not say GitCanvas", async () => {
    installBrowser({ captured: [], title: "" });
    await expect(mochaHooks.afterAll()).rejects.toThrow(/health check failed/);
    installBrowser({ captured: [], title: "Something else" });
    await expect(mochaHooks.afterAll()).rejects.toThrow(/health check failed/);
  });

  it("rejects when the app shell is missing", async () => {
    installBrowser({ captured: [], shell: false });
    await expect(mochaHooks.afterAll()).rejects.toThrow(/health check failed/);
  });
});

describe("wdio configuration", () => {
  const config = readFileSync(
    new URL("../../wdio.conf.ts", import.meta.url),
    "utf8",
  );

  it("loads the hook with mochaOpts.require", () => {
    expect(config).toMatch(/mochaOpts:[^\n]*require:\s*\[[^\]]*e2e\/health/);
  });

  it("no longer keeps the WDIO after hook", () => {
    expect(config).not.toMatch(/^\s*async after\(/m);
  });
});
