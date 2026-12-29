import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(
  new URL("../../src-tauri/src/e2e_renderer_errors.js", import.meta.url),
  "utf8",
);

type Listener = (event: Record<string, unknown>) => void;

function makeDocument(
  storage: Map<string, string>,
  fetchImpl?: (input: unknown) => Promise<Response>,
) {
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
    fetch: fetchImpl,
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

  describe("IPC calls", () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    async function call(
      response: Response,
      url = "http://ipc.localhost/get_x",
    ) {
      const page = makeDocument(new Map(), () => Promise.resolve(response));
      const returned = await (
        page.window.fetch as unknown as (u: string) => Promise<Response>
      )(url);
      await flush();
      return { page, returned };
    }

    it("records a failed call with JSON error and keeps the response readable", async () => {
      const { page, returned } = await call(
        new Response("JSON error: invalid type: null, expected u32", {
          status: 500,
        }),
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([
        "IPC get_x failed: JSON error: invalid type: null, expected u32",
      ]);
      expect(await returned.text()).toBe(
        "JSON error: invalid type: null, expected u32",
      );
    });

    it("names the command on the ipc:// scheme too", async () => {
      const { page } = await call(
        new Response("JSON error: x", { status: 500 }),
        "ipc://localhost/open_repo?a=1",
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([
        "IPC open_repo failed: JSON error: x",
      ]);
    });

    it("does not record a failed call without JSON error", async () => {
      const { page, returned } = await call(
        new Response("repository not found", { status: 500 }),
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([]);
      expect(await returned.text()).toBe("repository not found");
    });

    it("does not record a successful call", async () => {
      const { page } = await call(new Response("JSON error", { status: 200 }));
      expect(page.window.__gitcanvasE2EErrors).toEqual([]);
    });

    it("records a 200 response marked Tauri-Response: error", async () => {
      const { page, returned } = await call(
        new Response("JSON error: bad", {
          status: 200,
          headers: { "Tauri-Response": "error" },
        }),
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([
        "IPC get_x failed: JSON error: bad",
      ]);
      expect(await returned.text()).toBe("JSON error: bad");
    });

    it("does not record a 200 response marked Tauri-Response: ok", async () => {
      const { page } = await call(
        new Response("JSON error: bad", {
          status: 200,
          headers: { "Tauri-Response": "ok" },
        }),
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([]);
    });

    it("ignores fetches that are not IPC calls", async () => {
      const { page } = await call(
        new Response("JSON error", { status: 500 }),
        "https://example.com/x",
      );
      expect(page.window.__gitcanvasE2EErrors).toEqual([]);
    });
  });

  describe("WebDriver IPC noise on Windows", () => {
    const noise =
      "JSON error: invalid type: null, expected u32 at line 1 column 42";

    function makeWith(webview: boolean) {
      const listeners = new Map<string, Listener>();
      const logged: string[] = [];
      const window = {
        sessionStorage: { getItem: () => null, setItem: () => undefined },
        addEventListener: (type: string, l: Listener) => listeners.set(type, l),
        __gitcanvasE2EErrors: undefined as unknown,
        chrome: webview ? { webview: {} } : undefined,
      };
      const console = {
        error: (...args: unknown[]) => logged.push(args.join(" ")),
        warn: (...args: unknown[]) => logged.push(args.join(" ")),
      };
      vm.runInNewContext(script, { window, console });
      return { window, console, logged };
    }

    it("ignores the message when chrome.webview exists, not other JSON errors", () => {
      const page = makeWith(true);
      page.console.error(noise);
      page.console.error(
        "JSON error: invalid type: null, expected u64 at line 1 column 42",
      );
      page.console.error(`prefix ${noise}`);
      expect(page.window.__gitcanvasE2EErrors).toEqual([
        "JSON error: invalid type: null, expected u64 at line 1 column 42",
        `prefix ${noise}`,
      ]);
      expect(page.logged).toHaveLength(3);
    });

    it("records the same message without chrome.webview", () => {
      const page = makeWith(false);
      page.console.error(noise);
      expect(page.window.__gitcanvasE2EErrors).toEqual([noise]);
    });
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
