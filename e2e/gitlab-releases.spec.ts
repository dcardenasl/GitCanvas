import { browser, expect } from "@wdio/globals";

import { e2eApiBaseUrl } from "../wdio.conf";

describe("GitLab releases over the owned loopback fixture", () => {
  it("lists and opens a nested GitLab project release without credentials", async () => {
    if (e2eApiBaseUrl === null) {
      throw new Error(
        "the local release server was not injected for this spec",
      );
    }

    await browser.setWindowSize(940, 600);
    const panel = await browser.$(".tags-releases-panel");
    await browser.waitUntil(
      async () => (await panel.getText()).includes("Synthetic GitLab release"),
      { timeout: 20_000, timeoutMsg: "synthetic GitLab release did not load" },
    );

    await browser.$('[data-release-row="v1.0.0"]').click();
    const detail = await browser.$(".release-detail");
    await browser.waitUntil(
      async () =>
        (await detail.getText()).includes(
          "Release notes from the local GitLab test server.",
        ),
      { timeout: 20_000, timeoutMsg: "GitLab release detail did not load" },
    );

    const requestsResponse = await fetch(`${e2eApiBaseUrl}/_e2e/requests`);
    if (!requestsResponse.ok)
      throw new Error("could not inspect fake REST requests");
    const requests = (await requestsResponse.json()) as {
      path: string;
      authorization: string | null;
    }[];
    expect(
      requests.some(({ path }) =>
        path.startsWith("/api/v4/projects/e2e%2Fgroup%2Fe2e-repo/releases"),
      ),
    ).toBe(true);
    expect(requests.every(({ authorization }) => authorization === null)).toBe(
      true,
    );
  });
});
