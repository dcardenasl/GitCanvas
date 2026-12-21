// @vitest-environment jsdom
import { cleanup, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changeLanguage } from "../i18n";
import { invalidateLive } from "./queryKeys";
import {
  createQueryClientWrapper,
  createTestQueryClient,
  renderWithQueryClient,
} from "../test/test-utils";

const mocks = vi.hoisted(() => ({
  connectOrigin: vi.fn(),
  pushFirst: vi.fn(),
  getRemoteSetup: vi.fn(),
}));
const ipcMocks = vi.hoisted(() => ({
  hasGithubToken: vi.fn(),
  listGithubRepositories: vi.fn(),
}));

vi.mock("../bindings", () => ({ commands: mocks }));
vi.mock("../lib/ipc", () => ipcMocks);

const {
  OTHER_ORGANIZATION_VALUE,
  chooseOwner,
  isValidRepositoryName,
  pushOffer,
  useRemoteSetup,
  resolveSelectedOwner,
  suggestRepositoryName,
  summaryTarget,
} = await import("./repoSetup");
const { RemoteControls } = await import("../components/Toolbar/Toolbar");

beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = vi.fn();
  ipcMocks.hasGithubToken.mockResolvedValue(false);
  ipcMocks.listGithubRepositories.mockResolvedValue({
    repositories: [],
    truncated: false,
  });
  void changeLanguage("en");
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

describe("repository setup rules", () => {
  it("does not read remote setup until a repository root is available", () => {
    renderHook(() => useRemoteSetup(null), {
      wrapper: createQueryClientWrapper(),
    });
    expect(mocks.getRemoteSetup).not.toHaveBeenCalled();
  });

  it("refreshes only the active root and hides its previous setup after an error", async () => {
    const client = createTestQueryClient();
    const setup = {
      root: "/repo",
      head: { kind: "Branch", branch: "main", tip: "a".repeat(40) },
      origin: { kind: "Present", url: "https://example.com/repo.git" },
      offer: { kind: "Blocked", reason: { kind: "UnsafeDestination" } },
    };
    mocks.getRemoteSetup.mockResolvedValue({ status: "ok", data: setup });
    const { result } = renderHook(() => useRemoteSetup("/repo"), {
      wrapper: createQueryClientWrapper(client),
    });
    await waitFor(() => {
      expect(result.current.data).toEqual(setup);
    });
    expect(mocks.getRemoteSetup).toHaveBeenCalledWith("/repo");

    mocks.getRemoteSetup.mockResolvedValue({
      status: "error",
      error: { kind: "Git", message: "refresh failed" },
    });
    await invalidateLive(client, "/repo", "metadata");
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.data).toBeUndefined();
    expect(mocks.getRemoteSetup).toHaveBeenCalledTimes(2);
    client.clear();
  });

  it("proposes the folder name and checks names conservatively", () => {
    expect(suggestRepositoryName("/a/b/mi-proyecto")).toBe("mi-proyecto");
    for (const bad of ["..", ".", "a b", "x.git", "", "a".repeat(101)]) {
      expect(isValidRepositoryName(bad)).toBe(false);
    }
    expect(isValidRepositoryName("a".repeat(100))).toBe(true);
    expect(isValidRepositoryName("my_repo-1.0")).toBe(true);
  });

  it("chooses the owner from the list or the typed organization", () => {
    expect(chooseOwner("", "")).toEqual({ kind: "Account" });
    expect(chooseOwner("cittvm", "")).toEqual({
      kind: "Organization",
      login: "cittvm",
    });
    expect(chooseOwner("cittvm", " other ")).toEqual({
      kind: "Organization",
      login: "other",
    });
    expect(summaryTarget({ kind: "Account" }, "ana", "x")).toBe("ana/x");
  });

  it("resolves the unified owner select including the manual organization option", () => {
    expect(resolveSelectedOwner("", "ignored")).toEqual({ kind: "Account" });
    expect(resolveSelectedOwner("cittvm", "ignored")).toEqual({
      kind: "Organization",
      login: "cittvm",
    });
    expect(resolveSelectedOwner(OTHER_ORGANIZATION_VALUE, "  ")).toBeNull();
    expect(resolveSelectedOwner(OTHER_ORGANIZATION_VALUE, " acme ")).toEqual({
      kind: "Organization",
      login: "acme",
    });
  });

  it("offers the push only with an origin and a commit", () => {
    expect(pushOffer(null, true)).toBe("noOrigin");
    expect(pushOffer("https://github.com/a/b.git", false)).toBe("needsCommit");
    expect(pushOffer("https://github.com/a/b.git", true)).toBe("ready");
  });
});

describe("RemoteControls", () => {
  const ORIGIN = "https://github.com/ana/repo.git";

  it("without commits explains the missing commit and offers no push", () => {
    renderWithQueryClient(
      <RemoteControls
        path="/r"
        originUrl={ORIGIN}
        hasCommits={false}
        branch="main"
      />,
    );

    expect(screen.getByRole("status").textContent).toContain("no commit");
    expect(screen.queryByRole("button", { name: "First push" })).toBeNull();
  });

  it("with commits asks for confirmation before pushing", async () => {
    const user = userEvent.setup();
    mocks.pushFirst.mockResolvedValue({
      status: "ok",
      data: { kind: "Pushed", branch: "main", remote: "origin" },
    });
    renderWithQueryClient(
      <RemoteControls path="/r" originUrl={ORIGIN} hasCommits branch="main" />,
    );

    await user.click(screen.getByRole("button", { name: "First push" }));
    expect(mocks.pushFirst).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Push" }));
    await waitFor(() => {
      expect(mocks.pushFirst).toHaveBeenCalledWith("/r");
    });
    expect((await screen.findByRole("status")).textContent).toContain(
      "main pushed to origin",
    );
  });

  it("cancelling the confirmation pushes nothing", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <RemoteControls path="/r" originUrl={ORIGIN} hasCommits branch="main" />,
    );

    await user.click(screen.getByRole("button", { name: "First push" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(mocks.pushFirst).not.toHaveBeenCalled();
  });

  it("without origin offers to connect a remote and no push", async () => {
    const user = userEvent.setup();
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: { status: "Connected", url: ORIGIN },
    });
    const onChanged = vi.fn();
    renderWithQueryClient(
      <RemoteControls
        path="/r"
        originUrl={null}
        hasCommits
        branch="main"
        onChanged={onChanged}
      />,
    );

    expect(screen.queryByRole("button", { name: "First push" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Connect remote" }));
    await user.type(await screen.findByLabelText(/Remote address/), ORIGIN);
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => {
      expect(mocks.connectOrigin).toHaveBeenCalledWith("/r", ORIGIN);
    });
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });
  });

  it("lets the user pick a GitHub repository when signed in", async () => {
    const user = userEvent.setup();
    ipcMocks.hasGithubToken.mockResolvedValue(true);
    ipcMocks.listGithubRepositories.mockResolvedValue({
      repositories: [
        {
          full_name: "ana/demo",
          private: true,
          default_branch: "main",
          description: null,
        },
      ],
      truncated: false,
    });
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: { status: "Connected", url: "https://github.com/ana/demo.git" },
    });
    const onChanged = vi.fn();
    renderWithQueryClient(
      <RemoteControls
        path="/r"
        originUrl={null}
        hasCommits
        branch="main"
        onChanged={onChanged}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Connect remote" }));
    expect(await screen.findByText("ana/demo")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => {
      expect(mocks.connectOrigin).toHaveBeenCalledWith(
        "/r",
        "https://github.com/ana/demo.git",
      );
    });
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });
  });

  it("with origin shows its URL without an editable field", () => {
    renderWithQueryClient(
      <RemoteControls path="/r" originUrl={ORIGIN} hasCommits branch="main" />,
    );

    expect(screen.getByText(ORIGIN)).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Connect remote" })).toBeNull();
  });
});
