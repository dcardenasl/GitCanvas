/**
 * Root Mocha hook: after the whole run, the renderer must still be healthy.
 *
 * It is a Mocha hook rather than the WDIO `after` hook because WDIO only logs
 * an error thrown from `after`, so the run still exits with code 0. A rejected
 * Mocha root hook fails the run. Loaded with `mochaOpts.require`.
 */

/**
 * Evaluated in the page. A string, not a function: the test runner transpiles
 * named functions into calls to a `__name` helper that does not exist in the
 * page, and a reload removes anything defined on `window` earlier.
 */
const HEALTH_SCRIPT = `
  var captured = window.__gitcanvasE2EErrors;
  if (!Array.isArray(captured)) return { captured: false, title: document.title, errors: [], overlay: false, content: false };
  return {
    captured: true,
    title: document.title,
    errors: captured.map(String),
    overlay: document.querySelector("vite-error-overlay") !== null,
    content: document.querySelector(".app-shell") !== null,
  };
`;

interface Health {
  readonly captured: boolean;
  readonly title: string;
  readonly errors: readonly string[];
  readonly overlay: boolean;
  readonly content: boolean;
}

interface HealthBrowser {
  execute(script: string): Promise<Health>;
}

function currentBrowser(): HealthBrowser {
  const browser: unknown = Reflect.get(globalThis, "browser");
  if (
    typeof browser !== "object" ||
    browser === null ||
    typeof Reflect.get(browser, "execute") !== "function"
  ) {
    throw new Error("Application health check failed: no browser session");
  }
  return browser as HealthBrowser;
}

export const mochaHooks = {
  async afterAll(): Promise<void> {
    const health = await currentBrowser().execute(HEALTH_SCRIPT);
    if (
      !health.captured ||
      !health.title.includes("GitCanvas") ||
      health.errors.length > 0 ||
      health.overlay ||
      !health.content
    ) {
      throw new Error(
        `Application health check failed: ${JSON.stringify(health)}`,
      );
    }
  },
};
