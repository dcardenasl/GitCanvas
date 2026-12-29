import { readFileSync } from "node:fs";
import type * as Bindings from "../../bindings";
// @vitest-environment jsdom
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "../../test/test-utils";
import { stashEntry } from "../../test/stash";
import { resetStashWrites } from "../../state/stashWrites";
import enStash from "../../i18n/locales/en/stash.json";
import esStash from "../../i18n/locales/es/stash.json";
import { StashActions } from "./StashActions";

const stashCss = readFileSync("src/components/StashView/StashView.css", "utf8");

const commands = vi.hoisted(() => ({
  saveStash: vi.fn(),
  applyStash: vi.fn(),
  popStash: vi.fn(),
  dropStash: vi.fn(),
  undoDropStash: vi.fn(),
  branchFromStash: vi.fn(),
}));
vi.mock("../../bindings", async (original) => ({
  ...(await original<typeof Bindings>()),
  commands: { ...(await original<typeof Bindings>()).commands, ...commands },
}));

const ROOT = "/tmp/repo";
const entry = stashEntry({ message: "On main: saved work" });
const ok = (data: unknown) => Promise.resolve({ status: "ok" as const, data });
const dropped = (recovery = "r1") =>
  ok({
    kind: "Dropped",
    id: entry.stash_id,
    message: "On main: saved work",
    recovery_id: recovery,
    shared_with: [],
    notice: null,
  });

function mount() {
  return renderWithQueryClient(
    <StashActions
      root={ROOT}
      entry={entry}
      defaultMessage="main"
      showSave={false}
      showStatus
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStashWrites();
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) => {
    callback();
    return 0;
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const MENU = "Acciones de stash@{0}";

async function pick(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("button", { name: MENU }));
  await user.click(screen.getByRole("menuitem", { name }));
}

function mountSave() {
  return renderWithQueryClient(
    <StashActions
      root={ROOT}
      entry={entry}
      defaultMessage="main"
      variant="inspector"
      showStatus
    />,
  );
}

describe("StashActions", () => {
  it("has a single three-dot button whose menu offers apply, pop and, apart, discard", async () => {
    const user = userEvent.setup();
    mount();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    const dots = screen.getByRole("button", { name: MENU });
    expect(dots.getAttribute("aria-haspopup")).toBe("menu");
    await user.click(dots);
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Aplicar", "Aplicar y quitar", "Descartar"]);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
    expect(
      screen
        .getAllByRole("menuitem")[2]
        ?.previousElementSibling?.getAttribute("role"),
    ).toBe("separator");
  });

  it("opens the same menu with a right click and with Shift+F10", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <StashActions root={ROOT} entry={entry} showSave={false}>
        <button type="button">row</button>
      </StashActions>,
    );
    await user.pointer({
      keys: "[MouseRight]",
      target: screen.getByRole("button", { name: "row" }),
    });
    expect(screen.getByRole("menu")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    screen.getByRole("button", { name: "row" }).focus();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
  });

  it("offers only save without a stash", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<StashActions root={ROOT} variant="header" />);
    await user.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Guardar cambios como stash"]);
  });

  it("offers save, apply, pop and discard in the inspector", async () => {
    const user = userEvent.setup();
    mountSave();
    await user.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "Guardar cambios como stash",
      "Aplicar",
      "Aplicar y quitar",
      "Descartar",
    ]);
  });

  it("operates apply and pop from the keyboard", async () => {
    commands.applyStash.mockReturnValue(
      ok({ kind: "Applied", id: entry.stash_id }),
    );
    commands.popStash.mockReturnValue(ok({ kind: "Changed" }));
    const user = userEvent.setup();
    mount();
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: MENU }),
    );
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(
      screen.getByRole("menuitem", { name: "Aplicar" }),
    );
    await user.keyboard("{Enter}");
    expect(commands.applyStash).toHaveBeenCalledWith(ROOT, {
      index: 0,
      id: entry.stash_id,
    });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).toBeNull();
    });
    await user.keyboard("{Enter}{ArrowDown}{Enter}");
    expect(commands.popStash).toHaveBeenCalledTimes(1);
  });

  it("asks before discarding, naming the message and the SHA, and returns focus", async () => {
    const user = userEvent.setup();
    mount();
    const discard = screen.getByRole("button", { name: MENU });
    await pick(user, "Descartar");
    expect(screen.getByText("On main: saved work")).toBeTruthy();
    expect(
      screen.getByText(`Commit ${entry.stash_id.slice(0, 12)}`),
    ).toBeTruthy();
    expect(commands.dropStash).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(commands.dropStash).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(discard);
  });

  it("discards after confirming, returns focus and offers undo", async () => {
    commands.dropStash.mockReturnValue(dropped());
    const user = userEvent.setup();
    mount();
    const discard = screen.getByRole("button", { name: MENU });
    await pick(user, "Descartar");
    await user.click(screen.getByRole("button", { name: "Descartar stash" }));
    expect(commands.dropStash).toHaveBeenCalledWith(ROOT, {
      index: 0,
      id: entry.stash_id,
    });
    expect(
      await screen.findByRole("button", { name: "Deshacer" }),
    ).toBeTruthy();
    await waitFor(() => {
      expect(document.activeElement).toBe(discard);
    });
  });

  it("shows the result and the undo on one compact line without block buttons", async () => {
    commands.dropStash.mockReturnValue(dropped());
    const user = userEvent.setup();
    mount();
    await pick(user, "Descartar");
    await user.click(screen.getByRole("button", { name: "Descartar stash" }));
    const undo = await screen.findByRole("button", { name: "Deshacer" });
    const line = undo.closest(".stash-actions__status");
    expect(line).not.toBeNull();
    expect(line?.querySelector(".button")).toBeNull();
    // One line: the row never wraps and the text truncates instead.
    const rule = (selector: string) =>
      new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(stashCss)?.[1] ?? "";
    expect(rule("\\.stash-actions__status")).toMatch(/flex-wrap:\s*nowrap/);
    expect(rule("\\.stash-actions__text")).toMatch(/white-space:\s*nowrap/);
    expect(line?.textContent).toContain("Stash descartado");
    expect(
      screen.getByRole("button", { name: "Descartar aviso" }),
    ).toBeTruthy();
  });

  it("restores through undo and removes the offer", async () => {
    commands.dropStash.mockReturnValue(dropped("r7"));
    commands.undoDropStash.mockReturnValue(
      ok({ kind: "Restored", id: entry.stash_id }),
    );
    const user = userEvent.setup();
    mount();
    await pick(user, "Descartar");
    await user.click(screen.getByRole("button", { name: "Descartar stash" }));
    await user.click(await screen.findByRole("button", { name: "Deshacer" }));
    expect(commands.undoDropStash).toHaveBeenCalledWith(ROOT, "r7");
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    });
  });

  it("stops offering undo once the object cannot be recovered", async () => {
    commands.dropStash.mockReturnValue(dropped());
    commands.undoDropStash.mockReturnValue(ok({ kind: "NotRecoverable" }));
    const user = userEvent.setup();
    mount();
    await pick(user, "Descartar");
    await user.click(screen.getByRole("button", { name: "Descartar stash" }));
    await user.click(await screen.findByRole("button", { name: "Deshacer" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Deshacer" })).toBeNull();
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "Este stash ya no se puede recuperar.",
    );
  });
});

describe("save dialog", () => {
  it("opens with the message filled and new files included, and Enter saves", async () => {
    commands.saveStash.mockReturnValue(
      ok({ kind: "Saved", id: "b".repeat(40), message: "main" }),
    );
    const user = userEvent.setup();
    mountSave();
    await user.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    await user.click(
      screen.getByRole("menuitem", { name: "Guardar cambios como stash" }),
    );
    expect(screen.getByLabelText<HTMLInputElement>("Mensaje").value).toBe(
      "main",
    );
    expect(
      screen.getByLabelText<HTMLInputElement>("Incluir archivos nuevos")
        .checked,
    ).toBe(true);
    await user.type(screen.getByLabelText("Mensaje"), " wip{Enter}");
    expect(commands.saveStash).toHaveBeenCalledWith(ROOT, {
      message: "main wip",
      include_untracked: true,
    });
  });

  it("saves without new files when the box is cleared", async () => {
    commands.saveStash.mockReturnValue(ok({ kind: "NothingToStash" }));
    const user = userEvent.setup();
    mountSave();
    await user.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    await user.click(
      screen.getByRole("menuitem", { name: "Guardar cambios como stash" }),
    );
    await user.click(screen.getByLabelText("Incluir archivos nuevos"));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(commands.saveStash).toHaveBeenCalledWith(ROOT, {
      message: "main",
      include_untracked: false,
    });
  });
});

describe("branch from a refused stash", () => {
  async function refuse(reason: string, button: string) {
    commands.applyStash.mockReturnValue(
      ok({ kind: "Refused", reason, paths: ["a.txt"] }),
    );
    commands.popStash.mockReturnValue(
      ok({ kind: "Refused", reason, paths: ["a.txt"] }),
    );
    const user = userEvent.setup();
    mount();
    await pick(user, button);
    await user.click(
      await screen.findByRole("button", {
        name: "Crear una rama desde este stash…",
      }),
    );
    return user;
  }

  it("warns that local changes are saved first when they caused the refusal", async () => {
    await refuse("LocalChanges", "Aplicar");
    expect(
      screen.getByText(
        "Antes se guardarán tus cambios locales en su propio stash.",
      ),
    ).toBeTruthy();
  });

  it("warns that local changes may be saved first for other refusals", async () => {
    await refuse("ContentConflict", "Aplicar");
    expect(
      screen.getByText(
        "Si tienes cambios locales, se guardarán antes en su propio stash.",
      ),
    ).toBeTruthy();
  });

  it("creates the branch keeping the origin of a refused pop", async () => {
    commands.branchFromStash.mockReturnValue(
      ok({
        kind: "NotRemoved",
        branch: "fix",
        id: entry.stash_id,
        detail: "d",
        saved_local: null,
      }),
    );
    const user = await refuse("ContentConflict", "Aplicar y quitar");
    await user.type(screen.getByLabelText("Nombre de la rama"), "fix{Enter}");
    expect(commands.branchFromStash).toHaveBeenCalledWith(ROOT, {
      index: 0,
      id: entry.stash_id,
      name: "fix",
      origin: "Pop",
    });
    await act(() => Promise.resolve());
    await waitFor(() => {
      expect(screen.queryByLabelText("Nombre de la rama")).toBeNull();
    });
  });

  it("does not create a branch without a name", async () => {
    const user = await refuse("ContentConflict", "Aplicar");
    await user.keyboard("{Enter}");
    expect(commands.branchFromStash).not.toHaveBeenCalled();
  });
});

describe("strings", () => {
  const keys = (value: unknown, prefix = ""): string[] =>
    typeof value === "object" && value !== null
      ? Object.entries(value).flatMap(([key, child]) =>
          keys(child, `${prefix}${key}.`),
        )
      : [prefix];

  it("exist in Spanish and English alike", () => {
    expect(keys(esStash.actions).sort()).toEqual(keys(enStash.actions).sort());
  });
});

describe("dialogs outside the section header", () => {
  it("mounts the save dialog outside .sidebar__label", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <div className="sidebar__label">
        <StashActions root={ROOT} variant="header" />
      </div>,
    );
    await user.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    await user.click(
      screen.getByRole("menuitem", { name: "Guardar cambios como stash" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.closest(".sidebar__label")).toBeNull();
    expect(screen.getByLabelText("Mensaje").className).toContain(
      "remote-dialog__input",
    );
  });
});
