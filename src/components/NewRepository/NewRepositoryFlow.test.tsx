// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changeLanguage } from "../../i18n";
import { en } from "../../i18n/locales/en";
import { es } from "../../i18n/locales/es";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  githubRepositoryOwners: vi.fn(),
  createGithubRepository: vi.fn(),
  connectOrigin: vi.fn(),
  pushFirst: vi.fn(),
}));

vi.mock("../../bindings", () => ({ commands: mocks }));

const { NewRepositoryDialog } = await import("./NewRepositoryDialog");
const { RemoteControls } = await import("../Toolbar/Toolbar");

const PATH = "/work/mi-proyecto";
const CLONE_URL = "https://github.com/ana/mi-proyecto.git";

beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = vi.fn();
  mocks.githubRepositoryOwners.mockResolvedValue({
    status: "ok",
    data: { account: "ana", organizations: [] },
  });
  void changeLanguage("en");
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

/** Every dotted leaf path of a catalog namespace. */
function keysOf(tree: unknown, prefix = ""): string[] {
  if (typeof tree !== "object" || tree === null) return [prefix];
  return Object.entries(tree).flatMap(([key, value]) =>
    keysOf(value, prefix === "" ? key : `${prefix}.${key}`),
  );
}

describe("repository setup flow", () => {
  it("creates, connects and pushes with the simulated IPC and no repeated POST", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: { status: "AlreadyExists", clone_url: CLONE_URL },
    });
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: { status: "Connected", url: CLONE_URL },
    });
    mocks.pushFirst.mockResolvedValue({
      status: "ok",
      data: { kind: "Pushed", branch: "main", remote: "origin" },
    });
    const onConnected = vi.fn();
    renderWithQueryClient(
      <NewRepositoryDialog
        path={PATH}
        onClose={vi.fn()}
        onConnected={onConnected}
      />,
    );

    await user.click(
      await screen.findByRole("button", { name: "Create repository" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Connect this repository" }),
    );
    await waitFor(() => {
      expect(onConnected).toHaveBeenCalledWith(PATH);
    });
    cleanup();

    renderWithQueryClient(
      <RemoteControls
        path={PATH}
        originUrl={CLONE_URL}
        hasCommits
        branch="main"
      />,
    );
    await user.click(screen.getByRole("button", { name: "First push" }));
    await user.click(screen.getByRole("button", { name: "Push" }));

    expect((await screen.findByRole("status")).textContent).toContain(
      "main pushed to origin",
    );
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.connectOrigin).toHaveBeenCalledTimes(1);
    expect(mocks.pushFirst).toHaveBeenCalledTimes(1);
    expect(mocks.pushFirst).toHaveBeenCalledWith(PATH);
  });
});

describe("dialog accessibility", () => {
  it("has a dialog role, an accessible name and the name field focused", async () => {
    renderWithQueryClient(
      <NewRepositoryDialog
        path={PATH}
        onClose={vi.fn()}
        onConnected={vi.fn()}
      />,
    );

    const dialog = await screen.findByRole("dialog", {
      name: "New repository",
    });
    expect(dialog).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByLabelText("Repository name"),
    );
  });

  it("closes on Escape without creating anything", async () => {
    const onClose = vi.fn();
    renderWithQueryClient(
      <NewRepositoryDialog
        path={PATH}
        onClose={onClose}
        onConnected={vi.fn()}
      />,
    );
    const dialog = await screen.findByRole("dialog", {
      name: "New repository",
    });

    act(() => {
      fireEvent(dialog, new Event("cancel", { cancelable: true }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
    expect(mocks.connectOrigin).not.toHaveBeenCalled();
  });
});

describe("repoSetup catalogs", () => {
  it("has the same keys in es and en", () => {
    expect(keysOf(es.repoSetup).sort()).toEqual(keysOf(en.repoSetup).sort());
  });

  it("renders the dialog in Spanish without English fixed text", async () => {
    await changeLanguage("es");
    renderWithQueryClient(
      <NewRepositoryDialog
        path={PATH}
        onClose={vi.fn()}
        onConnected={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("dialog", { name: es.repoSetup.create.title }),
    ).toBeTruthy();
    expect(screen.queryByText("New repository")).toBeNull();
    expect(screen.queryByText("Create repository")).toBeNull();
  });
});
