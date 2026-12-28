// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RemoteControls } from "./Toolbar";

vi.mock("../../lib/ipc", () => ({
  hasGithubToken: vi.fn(),
  listGithubRepositories: vi.fn(),
}));
vi.mock("../../state/repoSetup", () => ({
  useConnectOrigin: () => ({ isPending: false, error: null, mutate: vi.fn() }),
}));

afterEach(cleanup);

const LONG_URL =
  "https://github.com/an-organization-with-a-long-name/a-repository-with-an-even-longer-name.git";

describe("RemoteControls origin line", () => {
  it("shows owner/repository and keeps the full URL in the title", () => {
    render(<RemoteControls path="/r" originUrl={LONG_URL} />);

    const line = screen
      .getByText(
        "an-organization-with-a-long-name/a-repository-with-an-even-longer-name",
      )
      .closest("p");
    expect(line?.getAttribute("title")).toContain(LONG_URL);
    expect(line?.className).toContain("remote-controls__origin");
  });

  it("puts the colon and owner/repository in a detail element apart from the label", () => {
    render(
      <RemoteControls path="/r" originUrl="https://github.com/acme/app.git" />,
    );

    const detail = screen
      .getByText("acme/app")
      .closest(".remote-controls__detail");
    expect(detail).not.toBeNull();
    expect(detail?.textContent).toBe(": acme/app");
    const label = screen.getByText("origin");
    expect(label.closest(".remote-controls__detail")).toBeNull();
  });

  it.each([
    ["https://github.com/acme/app.git", "acme/app"],
    ["https://github.com/acme/app", "acme/app"],
    ["git@github.com:acme/app.git", "acme/app"],
    ["ssh://git@github.com/acme/app.git", "acme/app"],
  ])("derives owner/repository from %s", (url, short) => {
    render(<RemoteControls path="/r" originUrl={url} />);
    const line = screen.getByText(short).closest("p");
    expect(line?.getAttribute("title")).toContain(url);
  });

  it("shows a URL without that shape whole", () => {
    render(<RemoteControls path="/r" originUrl="/srv/git/app.git" />);
    expect(screen.getByText("/srv/git/app.git")).toBeTruthy();
  });
});
