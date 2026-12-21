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
  initRepository: vi.fn(),
  githubRepositoryOwners: vi.fn(),
  createGithubRepository: vi.fn(),
  connectOrigin: vi.fn(),
}));

vi.mock("../../bindings", async () => {
  const actual =
    await vi.importActual<Record<string, unknown>>("../../bindings");
  return { ...actual, commands: mocks };
});

const { NewRepositoryDialog } = await import("./NewRepositoryDialog");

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
  mocks.initRepository.mockResolvedValue({
    status: "ok",
    data: { status: "Initialized" },
  });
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
  it("initializes, creates, connects and pushes with no repeated init or POST", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: { status: "AlreadyExists", clone_url: CLONE_URL },
    });
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: { status: "Connected", url: CLONE_URL },
    });
    const onCompleted = vi.fn();
    renderWithQueryClient(
      <NewRepositoryDialog
        initialPath={PATH}
        onClose={vi.fn()}
        onCompleted={onCompleted}
      />,
    );

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Create and connect on GitHub",
      }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Connect this repository" }),
    );
    await waitFor(() => {
      expect(onCompleted).toHaveBeenCalledWith(PATH);
    });
    expect(mocks.initRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.connectOrigin).toHaveBeenCalledTimes(1);
  });

  it("does not complete when a concurrent origin already exists", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: { status: "AlreadyExists", clone_url: CLONE_URL },
    });
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: { status: "OriginExists", url: "https://example.com/kept.git" },
    });
    const onCompleted = vi.fn();
    renderWithQueryClient(
      <NewRepositoryDialog
        initialPath={PATH}
        onClose={vi.fn()}
        onCompleted={onCompleted}
      />,
    );

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Create and connect on GitHub",
      }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Connect this repository" }),
    );

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(onCompleted).not.toHaveBeenCalled();
    expect(mocks.initRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.connectOrigin).toHaveBeenCalledTimes(1);
  });
});

describe("dialog accessibility", () => {
  it("has a dialog role, an accessible name and focuses the folder action", async () => {
    renderWithQueryClient(
      <NewRepositoryDialog onClose={vi.fn()} onCompleted={vi.fn()} />,
    );

    const dialog = await screen.findByRole("dialog", {
      name: "New repository",
    });
    expect(dialog).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Choose folder…" }),
    );
  });

  it("closes on Escape without initializing or creating anything", async () => {
    const onClose = vi.fn();
    renderWithQueryClient(
      <NewRepositoryDialog
        initialPath={PATH}
        onClose={onClose}
        onCompleted={vi.fn()}
      />,
    );
    const dialog = await screen.findByRole("dialog", {
      name: "New repository",
    });

    act(() => {
      fireEvent(dialog, new Event("cancel", { cancelable: true }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mocks.initRepository).not.toHaveBeenCalled();
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
    expect(mocks.connectOrigin).not.toHaveBeenCalled();
  });

  it("supports keyboard navigation from folder button to GitHub controls", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <NewRepositoryDialog
        initialPath={PATH}
        onClose={vi.fn()}
        onCompleted={vi.fn()}
      />,
    );

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Change folder…" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("radio", { name: /Local repository only/ }),
    );
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    ).toHaveProperty("checked", true);

    expect(await screen.findByLabelText("Owner")).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("Owner"));
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByLabelText("Repository name"),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByLabelText("Private repository"),
    );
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
        initialPath={PATH}
        onClose={vi.fn()}
        onCompleted={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("dialog", { name: es.repoSetup.create.title }),
    ).toBeTruthy();
    expect(screen.queryByText("New repository")).toBeNull();
    expect(screen.queryByText("Create local repository")).toBeNull();
  });
});
