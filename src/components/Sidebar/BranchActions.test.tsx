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
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  createBranch: vi.fn(),
  renameBranch: vi.fn(),
  previewBranchDeletion: vi.fn(),
  deleteBranch: vi.fn(),
  undoDeleteBranch: vi.fn(),
  saveAndSwitch: vi.fn(),
}));
const ipcMocks = vi.hoisted(() => ({
  checkoutBranch: vi.fn(),
  pullFastForward: vi.fn(),
  pushCurrentBranch: vi.fn(),
  pushFirst: vi.fn(),
}));

vi.mock("../../bindings", () => ({ commands: mocks }));
vi.mock("../../lib/ipc", () => ipcMocks);

const { Actions } = await import("../Toolbar/Actions");
const { useGitActions } = await import("../../state/gitActions");
const { openDeleteBranch, openRenameBranch, useBranchUi } =
  await import("../../state/branchWrites");
const { openTestProject, patchNavigation, resetWorkspace } =
  await import("../../test/workspace");

const COMMIT = "c".repeat(40);
const TIP = "d".repeat(40);
const ok = <T,>(data: T) => Promise.resolve({ status: "ok" as const, data });
const refused = (message: string) =>
  Promise.resolve({
    status: "error" as const,
    error: { kind: "Conflict" as const, message },
  });

function Harness() {
  const actions = useGitActions("/tmp/repo");
  return (
    <>
      <Actions actions={actions} currentBranch="dev" pushPlan={null} />
      <button
        type="button"
        onClick={() => {
          actions.checkout("side");
        }}
      >
        switch
      </button>
    </>
  );
}

beforeEach(async () => {
  vi.clearAllMocks();
  await changeLanguage("es");
  resetWorkspace();
  openTestProject();
  useBranchUi.setState({ dialog: null, status: null });
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

describe("create a branch", () => {
  it("branches from the selected commit and can switch to the new branch", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT, filePath: null },
    });
    mocks.createBranch.mockReturnValue(
      ok({ kind: "CreatedAndSwitched", branch: "feature", target: COMMIT }),
    );
    renderWithQueryClient(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Nueva rama" }));
    const name = screen.getByRole("textbox", { name: "Nombre de la rama" });
    expect(document.activeElement).toBe(name);
    expect(
      screen.getByRole<HTMLInputElement>("radio", {
        name: /El commit seleccionado/,
      }).checked,
    ).toBe(true);
    const switchBox = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Cambiar a la nueva rama",
    });
    expect(switchBox.checked).toBe(false);

    await userEvent.type(name, "feature");
    await userEvent.click(switchBox);
    // Enter in the field submits: the whole dialog works from the keyboard.
    await userEvent.type(name, "{Enter}");

    await waitFor(() => {
      expect(mocks.createBranch).toHaveBeenCalledWith("/tmp/repo", {
        name: "feature",
        from: COMMIT,
        checkout: true,
      });
    });
    expect((await screen.findByRole("status")).textContent).toContain(
      "Se creó feature y se cambió a ella.",
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("branches from HEAD without switching when no commit is selected", async () => {
    mocks.createBranch.mockReturnValue(
      ok({ kind: "Created", branch: "topic", target: COMMIT }),
    );
    renderWithQueryClient(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Nueva rama" }));
    expect(screen.queryByRole("radio", { name: /seleccionado/ })).toBeNull();
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: /HEAD/ }).checked,
    ).toBe(true);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Nombre de la rama" }),
      "topic",
    );
    await userEvent.click(screen.getByRole("button", { name: "Crear rama" }));

    await waitFor(() => {
      expect(mocks.createBranch).toHaveBeenCalledWith("/tmp/repo", {
        name: "topic",
        from: null,
        checkout: false,
      });
    });
  });

  it("shows a rejected name and keeps the dialog open", async () => {
    mocks.createBranch.mockReturnValue(refused("branch exists"));
    renderWithQueryClient(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Nueva rama" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Nombre de la rama" }),
      "dev{Enter}",
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "branch exists",
    );
    expect(screen.getByRole("dialog")).toBeInstanceOf(HTMLElement);
  });

  it("offers save and switch when the new branch cannot be checked out", async () => {
    mocks.createBranch.mockReturnValue(
      ok({
        kind: "CreatedCheckoutBlocked",
        branch: "feature",
        target: COMMIT,
        conflicts: [{ path: "a.txt", staged: false }],
      }),
    );
    renderWithQueryClient(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Nueva rama" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Nombre de la rama" }),
      "feature{Enter}",
    );

    expect(
      await screen.findByRole("button", { name: "Guardar y cambiar" }),
    ).toBeInstanceOf(HTMLElement);
    expect(screen.getByText("a.txt")).toBeInstanceOf(HTMLElement);
  });

  it("closes with Escape without creating anything", async () => {
    renderWithQueryClient(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "Nueva rama" }));
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(mocks.createBranch).not.toHaveBeenCalled();
  });
});

describe("rename a branch", () => {
  it("shows the backend's rejection", async () => {
    mocks.renameBranch.mockReturnValue(refused("name taken"));
    renderWithQueryClient(<Harness />);
    act(() => {
      openRenameBranch("topic");
    });

    const name = await screen.findByRole("textbox", {
      name: "Nombre de la rama",
    });
    expect((name as HTMLInputElement).value).toBe("topic");
    // Unchanged: nothing to send yet.
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Renombrar" })
        .disabled,
    ).toBe(true);
    await userEvent.clear(name);
    await userEvent.type(name, "dev{Enter}");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "name taken",
    );
    expect(mocks.renameBranch).toHaveBeenCalledWith(
      "/tmp/repo",
      "topic",
      "dev",
    );
  });

  it("reports the rename when it succeeds", async () => {
    mocks.renameBranch.mockReturnValue(ok("newer"));
    renderWithQueryClient(<Harness />);
    act(() => {
      openRenameBranch("topic");
    });
    const name = await screen.findByRole("textbox", {
      name: "Nombre de la rama",
    });
    await userEvent.clear(name);
    await userEvent.type(name, "newer{Enter}");
    expect((await screen.findByRole("status")).textContent).toContain(
      "Se renombró topic a newer.",
    );
  });
});

describe("delete a branch", () => {
  const preview = (over: object = {}) => ({
    branch: "topic",
    tip: TIP,
    unmerged_commits: 3,
    limit_reached: false,
    unmerged: true,
    ...over,
  });

  it("confirms with the count and the tip, deletes, and offers undo", async () => {
    mocks.previewBranchDeletion.mockReturnValue(ok(preview()));
    mocks.deleteBranch.mockReturnValue(
      ok({
        kind: "Deleted",
        branch: "topic",
        tip: TIP,
        recovery_id: "rec-1",
        notice: null,
      }),
    );
    mocks.undoDeleteBranch.mockReturnValue(
      ok({ kind: "Restored", branch: "topic", tip: TIP }),
    );
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("topic", TIP);
    });

    const dialog = await screen.findByRole("dialog");
    expect(await screen.findByText(new RegExp(TIP))).toBeInstanceOf(
      HTMLElement,
    );
    expect(dialog.textContent).toContain("3 commits están solo en esta rama");
    await userEvent.click(
      screen.getByRole("button", {
        name: "Eliminar y dejar commits inalcanzables",
      }),
    );

    await waitFor(() => {
      expect(mocks.deleteBranch).toHaveBeenCalledWith("/tmp/repo", {
        name: "topic",
        tip: TIP,
        confirm_unmerged: true,
      });
    });
    expect((await screen.findByRole("status")).textContent).toContain(
      "Se eliminó topic",
    );
    await userEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    await waitFor(() => {
      expect(mocks.undoDeleteBranch).toHaveBeenCalledWith("/tmp/repo", "rec-1");
    });
    expect((await screen.findByRole("status")).textContent).toContain(
      "Se restauró topic.",
    );
  });

  it("explains a branch open in another worktree without previewing or offering to delete", async () => {
    mocks.previewBranchDeletion.mockClear();
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("topic", TIP, "feature-wt");
    });

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("feature-wt");
    expect(dialog.textContent).toContain("topic");
    expect(mocks.previewBranchDeletion).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Eliminar/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(useBranchUi.getState().dialog).toBeNull();
  });

  it("asks only a simple confirmation for a reachable branch and says so at the limit", async () => {
    mocks.previewBranchDeletion.mockReturnValue(
      ok(preview({ unmerged: false, unmerged_commits: 0 })),
    );
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("topic", TIP);
    });
    expect(
      await screen.findByText(/también son alcanzables desde otra referencia/),
    ).toBeInstanceOf(HTMLElement);
    expect(
      screen.getByRole("button", { name: "Eliminar rama" }),
    ).toBeInstanceOf(HTMLElement);
    cleanup();

    useBranchUi.setState({ dialog: null, status: null });
    mocks.previewBranchDeletion.mockReturnValue(
      ok(preview({ limit_reached: true, unmerged_commits: 500 })),
    );
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("topic", TIP);
    });
    expect(await screen.findByText(/Al menos 500 commits/)).toBeInstanceOf(
      HTMLElement,
    );
  });

  it("shows why the current branch cannot be deleted and offers no confirmation", async () => {
    mocks.previewBranchDeletion.mockReturnValue(
      refused("it is the current branch"),
    );
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("dev", TIP);
    });
    expect((await screen.findByRole("alert")).textContent).toContain(
      "it is the current branch",
    );
    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Eliminar rama",
      }).disabled,
    ).toBe(true);
    expect(mocks.deleteBranch).not.toHaveBeenCalled();
  });

  it("starts on the safe answer", async () => {
    mocks.previewBranchDeletion.mockReturnValue(ok(preview()));
    renderWithQueryClient(<Harness />);
    act(() => {
      openDeleteBranch("topic", TIP);
    });
    await screen.findByText(new RegExp(TIP));
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Cancelar" }),
    );
  });
});

describe("save and switch from a blocked checkout", () => {
  async function blockCheckout() {
    ipcMocks.checkoutBranch.mockResolvedValue({
      kind: "Blocked",
      conflicts: [{ path: "a.txt", staged: false }],
    });
    renderWithQueryClient(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "switch" }));
    await screen.findByRole("button", { name: "Guardar y cambiar" });
  }

  it("proposes an editable message and includes untracked files by default", async () => {
    await blockCheckout();
    const message = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Mensaje del stash",
    });
    expect(message.value).toBe("dev");
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", {
        name: "Incluir archivos no rastreados",
      }).checked,
    ).toBe(true);

    mocks.saveAndSwitch.mockReturnValue(
      ok({
        kind: "Switched",
        branch: "side",
        stash_id: TIP,
        message: "trabajo a medias",
      }),
    );
    await userEvent.clear(message);
    await userEvent.type(message, "trabajo a medias{Enter}");

    await waitFor(() => {
      expect(mocks.saveAndSwitch).toHaveBeenCalledWith("/tmp/repo", {
        branch: "side",
        message: "trabajo a medias",
        include_untracked: true,
      });
    });
    expect((await screen.findByRole("status")).textContent).toContain(
      "No se aplicaron allí.",
    );
    expect(ipcMocks.checkoutBranch).toHaveBeenCalledTimes(1);
  });

  it("can leave untracked files out", async () => {
    await blockCheckout();
    mocks.saveAndSwitch.mockReturnValue(
      ok({ kind: "Switched", branch: "side", stash_id: TIP, message: "dev" }),
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Incluir archivos no rastreados" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar y cambiar" }),
    );
    await waitFor(() => {
      expect(mocks.saveAndSwitch).toHaveBeenCalledWith("/tmp/repo", {
        branch: "side",
        message: "dev",
        include_untracked: false,
      });
    });
  });

  it("keeps the discard option and the cancel", async () => {
    await blockCheckout();
    expect(
      screen.getByRole("button", { name: "Descartar y cambiar" }),
    ).toBeInstanceOf(HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mocks.saveAndSwitch).not.toHaveBeenCalled();
  });
});

describe("english", () => {
  it("has every branch string in english too", async () => {
    await changeLanguage("en");
    renderWithQueryClient(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "New branch" }));
    expect(screen.getByRole("textbox", { name: "Branch name" })).toBeInstanceOf(
      HTMLElement,
    );
    expect(
      screen.getByRole("button", { name: "Create branch" }),
    ).toBeInstanceOf(HTMLElement);
  });
});
