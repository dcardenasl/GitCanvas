// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changeLanguage } from "../../i18n";
import { OTHER_ORGANIZATION_VALUE } from "../../state/repoSetup";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  initRepository: vi.fn(),
  githubRepositoryOwners: vi.fn(),
  createGithubRepository: vi.fn(),
  connectOrigin: vi.fn(),
}));
const ipcMocks = vi.hoisted(() => ({
  openExternalUrl: vi.fn(),
  storeGithubToken: vi.fn(),
}));

vi.mock("../../bindings", async () => {
  const actual =
    await vi.importActual<Record<string, unknown>>("../../bindings");
  return { ...actual, commands: mocks };
});
vi.mock("../../lib/ipc", async () => {
  const actual =
    await vi.importActual<Record<string, unknown>>("../../lib/ipc");
  return { ...actual, ...ipcMocks };
});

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
  mocks.initRepository.mockResolvedValue({
    status: "ok",
    data: { status: "Initialized" },
  });
  mocks.githubRepositoryOwners.mockResolvedValue({
    status: "ok",
    data: OWNERS,
  });
  ipcMocks.openExternalUrl.mockResolvedValue(null);
  ipcMocks.storeGithubToken.mockResolvedValue({ login: "ana", name: null });
  void changeLanguage("en");
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

function renderDialog(
  onCompleted = vi.fn(),
  onClose = vi.fn(),
  initialPath = "/work/mi-proyecto",
) {
  renderWithQueryClient(
    <NewRepositoryDialog
      initialPath={initialPath}
      onClose={onClose}
      onCompleted={onCompleted}
    />,
  );
  return { onCompleted, onClose };
}

describe("NewRepositoryDialog", () => {
  it("starts in local mode without touching disk or querying GitHub", () => {
    renderDialog();

    expect(
      screen.getByRole("radio", { name: /Local repository only/ }),
    ).toHaveProperty("checked", true);
    expect(mocks.initRepository).not.toHaveBeenCalled();
    expect(mocks.githubRepositoryOwners).not.toHaveBeenCalled();
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
    expect(screen.getByTestId("new-repository-summary").textContent).toContain(
      "/work/mi-proyecto",
    );
  });

  it("initializes locally without GitHub when confirming local mode", async () => {
    const user = userEvent.setup();
    const { onCompleted } = renderDialog();

    await user.click(
      screen.getByRole("button", { name: "Create local repository" }),
    );

    await waitFor(() => {
      expect(onCompleted).toHaveBeenCalledWith("/work/mi-proyecto");
    });
    expect(mocks.initRepository).toHaveBeenCalledTimes(1);
    expect(mocks.initRepository).toHaveBeenCalledWith("/work/mi-proyecto");
    expect(mocks.githubRepositoryOwners).not.toHaveBeenCalled();
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
  });

  it("proposes the folder name, starts private and hides manual organization until chosen", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );

    const name = await screen.findByLabelText("Repository name");
    expect(name).toHaveProperty("value", "mi-proyecto");
    expect(screen.getByLabelText("Private repository")).toHaveProperty(
      "checked",
      true,
    );
    expect(screen.queryByLabelText("Organization login")).toBeNull();

    const ownerSelect = screen.getByLabelText("Owner");
    await user.selectOptions(ownerSelect, OTHER_ORGANIZATION_VALUE);
    const orgInput = screen.getByLabelText("Organization login");
    await user.type(orgInput, "my-org");

    const summary = await screen.findByTestId("new-repository-summary");
    expect(summary.textContent).toContain("my-org/mi-proyecto");
    expect(summary.textContent).toContain("private");
    expect(mocks.initRepository).not.toHaveBeenCalled();
    expect(mocks.createGithubRepository).not.toHaveBeenCalled();
  });

  it("initializes and creates once when confirming GitHub mode", async () => {
    const user = userEvent.setup();
    mocks.createGithubRepository.mockResolvedValue({
      status: "ok",
      data: {
        status: "Created",
        repository: {},
        origin: { status: "Connected", url: "https://github.com/ana/x.git" },
      },
    });
    const { onCompleted } = renderDialog();

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Create and connect on GitHub",
      }),
    );

    await waitFor(() => {
      expect(onCompleted).toHaveBeenCalledWith("/work/mi-proyecto");
    });
    expect(mocks.initRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledWith(
      "/work/mi-proyecto",
      { kind: "Account" },
      "mi-proyecto",
      true,
    );
  });

  it("blocks an invalid name in GitHub mode", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );
    const name = await screen.findByLabelText("Repository name");
    await user.clear(name);
    await user.type(name, "x.git");

    expect(
      screen.getByRole("button", { name: "Create and connect on GitHub" }),
    ).toHaveProperty("disabled", true);
  });

  it("connects without repeating init or create when the name already exists", async () => {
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
    const { onCompleted } = renderDialog();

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
      expect(onCompleted).toHaveBeenCalledWith("/work/mi-proyecto");
    });
    expect(mocks.initRepository).toHaveBeenCalledTimes(1);
    expect(mocks.createGithubRepository).toHaveBeenCalledTimes(1);
    expect(mocks.connectOrigin).toHaveBeenCalledWith(
      "/work/mi-proyecto",
      "https://github.com/ana/mi-proyecto.git",
    );
  });

  it("lets the user paste a GitHub token inline when owners fail to load", async () => {
    const user = userEvent.setup();
    mocks.githubRepositoryOwners
      .mockResolvedValueOnce({
        status: "error",
        error: { kind: "Auth", message: "missing token" },
      })
      .mockResolvedValue({ status: "ok", data: OWNERS });
    renderDialog();

    await user.click(
      screen.getByRole("radio", { name: /Local \+ publish to GitHub/ }),
    );
    const tokenInput = await screen.findByLabelText(
      "GitHub personal access token",
    );
    await user.type(tokenInput, "ghp_inline_123");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    expect(ipcMocks.storeGithubToken).toHaveBeenCalledWith("ghp_inline_123");
    expect(await screen.findByLabelText("Owner")).toBeTruthy();
  });
});
