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
  it("puts the full URL and the note in the title", () => {
    render(<RemoteControls path="/r" originUrl={LONG_URL} />);

    const line = screen.getByText(LONG_URL).closest("p");
    expect(line?.getAttribute("title")).toContain(LONG_URL);
    expect(line?.className).toContain("remote-controls__origin");
  });
});
