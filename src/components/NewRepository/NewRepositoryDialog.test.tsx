// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changeLanguage } from "../../i18n";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  githubRepositoryOwners: vi.fn(),
  createGithubRepository: vi.fn(),
  connectOrigin: vi.fn(),
}));

vi.mock("../../bindings", () => ({ commands: mocks }));

const { NewRepositoryDialog } = await import("./NewRepositoryDialog");

const OWNERS = { account: "ana", organizations: ["cittvm"] };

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
    data: OWNERS,
  });
  void changeLanguage("en");
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

function renderDialog(onConnected = vi.fn(), onClose = vi.fn()) {
  renderWithQueryClient(
    <NewRepositoryDialog
      path="/work/mi-proyecto"
      onClose={onClose}
      onConnected={onConnected}
    />,
  );
  return { onConnected, onClose };
}

describe("NewRepositoryDialog", () => {
  it("proposes the folder name, starts private and summarises before creating", async () => {
    renderDialog();

    const name = await screen.findByLabelText("Repository name");
    expect(name).toHaveProperty("value", "mi-proyecto");
    expect(screen.getByLabelText("Private repository")).toHaveProperty(
      "checked",
      true,
    );

    const summary = await screen.findByTestId("new-repository-summary");
    expect(summary.textContent).toContain("ana/mi-proyecto");
    expect(summary.textContent).toContain("private");
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
  });

  it("sends the visible choices exactly once when creating", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: {
        status: "Created",
        repository: {},
        origin: { status: "Connected", url: "https://github.com/ana/x.git" },
      },
    });
    const { onConnected } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Create repository" }),
    );

    await waitFor(() => {
      expect(onConnected).toHaveBeenCalledWith("/work/mi-proyecto");
    });
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledWith(
      "/work/mi-proyecto",
      { kind: "Account" },
      "mi-proyecto",
      true,
    );
  });

  it("blocks an invalid name", async () => {
    const user = userEvent.setup();
    renderDialog();
    const name = await screen.findByLabelText("Repository name");

    await user.clear(name);
    await user.type(name, "x.git");

    expect(
      screen.getByRole("button", { name: "Create repository" }),
    ).toHaveProperty("disabled", true);
  });

  it("offers to connect instead of creating again when the name exists", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: {
        status: "AlreadyExists",
        clone_url: "https://github.com/ana/mi-proyecto.git",
      },
    });
    mocks.connectOrigin.mockResolvedValue({
      status: "ok",
      data: {
        status: "Connected",
        url: "https://github.com/ana/mi-proyecto.git",
      },
    });
    const { onConnected } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Create repository" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Connect this repository" }),
    );

    await waitFor(() => {
      expect(onConnected).toHaveBeenCalled();
    });
    expect(mocks.connectOrigin).toHaveBeenCalledWith(
      "/work/mi-proyecto",
      "https://github.com/ana/mi-proyecto.git",
    );
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
  });
});
