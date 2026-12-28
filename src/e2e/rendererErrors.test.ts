import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(
  new URL("../../src-tauri/src/e2e_renderer_errors.js", import.meta.url),
  "utf8",
);

type Listener = (event: Record<string, unknown>) => void;

function makeDocument(storage: Map<string, string>) {
  const listeners = new Map<string, Listener>();
  const logged: string[] = [];
  const window = {
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    },
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, listener);
    },
    __gitcanvasE2EErrors: undefined as unknown,
  };
  const console = {
    error: (...args: unknown[]) => logged.push(`error:${args.join(" ")}`),
    warn: (...args: unknown[]) => logged.push(`warn:${args.join(" ")}`),
  };
  vm.runInNewContext(script, { window, console });
  return { window, console, listeners, logged };
}

describe("renderer error capture script", () => {
  it("captures errors, rejections, console.error and console.warn", () => {
    const page = makeDocument(new Map());
    page.listeners.get("error")?.({ message: "boom" });
    page.listeners.get("unhandledrejection")?.({ reason: "nope" });
    page.console.error("bad", 1);
    page.console.warn("careful");
    expect(page.window.__gitcanvasE2EErrors).toEqual([
      "boom",
      "nope",
      "bad 1",
      "careful",
    ]);
    // The original console still receives the message.
    expect(page.logged).toEqual(["error:bad 1", "warn:careful"]);
  });

  it("ignores the driver's stale element error only on the error event", () => {
    const stale = "Error: stale element reference";
    const page = makeDocument(new Map());
    page.listeners.get("error")?.({ message: stale });
    expect(page.window.__gitcanvasE2EErrors).toEqual([]);
    page.listeners.get("error")?.({ message: `${stale}: element 5` });
    page.listeners.get("error")?.({ message: `Uncaught ${stale}` });
    expect(page.window.__gitcanvasE2EErrors).toEqual([
      `${stale}: element 5`,
      `Uncaught ${stale}`,
    ]);
  });

  it("still records the stale text from rejections and console", () => {
    const stale = "Error: stale element reference";
    const page = makeDocument(new Map());
    page.listeners.get("unhandledrejection")?.({ reason: stale });
    page.console.error(stale);
    page.console.warn(stale);
    expect(page.window.__gitcanvasE2EErrors).toEqual([stale, stale, stale]);
  });

  it("keeps earlier errors when evaluated again with the same storage", () => {
    const storage = new Map<string, string>();
    const first = makeDocument(storage);
    first.console.error("before reload");
    const second = makeDocument(storage);
    expect(second.window.__gitcanvasE2EErrors).toEqual(["before reload"]);
    second.console.warn("after reload");
    const third = makeDocument(storage);
    expect(third.window.__gitcanvasE2EErrors).toEqual([
      "before reload",
      "after reload",
    ]);
  });

  it("stops recording at 50 messages", () => {
    const storage = new Map<string, string>();
    const first = makeDocument(storage);
    for (let index = 0; index < 80; index += 1) first.console.error(index);
    expect(first.window.__gitcanvasE2EErrors).toHaveLength(50);
    const second = makeDocument(storage);
    second.console.error("extra");
    expect(second.window.__gitcanvasE2EErrors).toHaveLength(50);
  });
});
