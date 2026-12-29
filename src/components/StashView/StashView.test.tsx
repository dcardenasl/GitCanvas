import type * as Ipc from "../../lib/ipc";
// @vitest-environment jsdom
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "../../test/test-utils";
import {
  stashEntry,
  stashFile,
  stashFilesPage,
  stashPage,
} from "../../test/stash";
import {
  activeNavigation,
  openTestProject,
  resetWorkspace,
} from "../../test/workspace";
import { navigationActionsFor, useNavigation } from "../../state/workspace";
import { StashSection } from "./StashSection";
import { StashDetailPanel } from "./StashDetailPanel";
import { StashFileView } from "./StashFileView";
import { formatCommitTime } from "../CommitTable/format";
import { stashDate, stashDisplayDate } from "./metadata";

const ipc = vi.hoisted(() => ({
  getStashes: vi.fn<typeof Ipc.getStashes>(),
  getStashFiles: vi.fn<typeof Ipc.getStashFiles>(),
  getStashFileDiff: vi.fn<typeof Ipc.getStashFileDiff>(),
  getStashFileContent: vi.fn<typeof Ipc.getStashFileContent>(),
  getStashImage: vi.fn<typeof Ipc.getStashImage>(),
  getWorktreeSnapshot: vi.fn<typeof Ipc.getWorktreeSnapshot>(),
  getWorktreeFileDiff: vi.fn<typeof Ipc.getWorktreeFileDiff>(),
}));
vi.mock("../../lib/ipc", async (original) => ({
  ...(await original<typeof Ipc>()),
  ...ipc,
}));
const root = "/tmp/repo";

/** Exercises the same reactive tab state as the shell without unrelated graph IO. */
function Inspection() {
  const view = useNavigation((nav) => nav.stash);
  return view === null ? null : (
    <>
      <StashDetailPanel root={root} view={view} />
      {view.center === "file" && <StashFileView root={root} view={view} />}
      {view.center === "choose_file" && (
        <p>{"Selecciona un archivo de esta vista"}</p>
      )}
    </>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkspace();
  openTestProject();
  ipc.getStashes.mockResolvedValue(stashPage());
  ipc.getStashFiles.mockResolvedValue(stashFilesPage());
  ipc.getStashFileDiff.mockResolvedValue({
    inspection: stashFilesPage().inspection,
    entry: stashFile(),
    patch: "@@ -1 +1 @@\n-base\n+saved\n",
    limits: stashFilesPage().limits,
  });
  ipc.getStashFileContent.mockImplementation((_root, request) =>
    Promise.resolve({
      inspection: stashFilesPage().inspection,
      file_key: request.file.file_key,
      side: request.side,
      version: stashFile().saved,
      outcome: {
        kind: "available",
        content: {
          path: "notes.txt",
          text: request.side === "saved" ? "saved\n" : "base\n",
          bytes: "6",
          lines: 1,
          omitted: null,
        },
      },
      limits: stashFilesPage().limits,
    }),
  );
  ipc.getStashImage.mockImplementation((_root, request) => {
    const selected = stashFile({
      file: { ...stashFile().file, path: "logo.png", omitted: "Binary" },
    });
    return Promise.resolve({
      inspection: stashFilesPage().inspection,
      file_key: request.file.file_key,
      version: request.version,
      source:
        request.version === "previous" ? selected.previous : selected.saved,
      outcome: {
        kind: "image",
        image: {
          format: "png",
          width: 1,
          height: 1,
          bytes: "70",
          animated: false,
          data: "iVBORw0KGgo=",
        },
      },
      limits: stashFilesPage().limits,
    });
  });
});
afterEach(cleanup);

describe("stash inventory and saved readers", () => {
  it("keeps the section visible at zero, retries errors and temporarily expands a search", async () => {
    const toggle = vi.fn();
    const { rerender } = renderWithQueryClient(
      <StashSection
        root={root}
        search=""
        collapsed={false}
        onCollapse={toggle}
      />,
    );
    expect(await screen.findByText("No hay stashes guardados.")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Stashes" }));
    expect(toggle).toHaveBeenCalledOnce();
    ipc.getStashes.mockRejectedValueOnce(new Error("permission denied"));
    await userEvent.click(
      screen.getByRole("button", { name: "Actualizar stashes" }),
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
    rerender(
      <StashSection
        root={root}
        search="needle"
        collapsed
        onCollapse={toggle}
      />,
    );
    await waitFor(() => {
      expect(ipc.getStashes).toHaveBeenCalledWith(
        root,
        expect.objectContaining({ search: "needle", cursor: null }),
      );
    });
    expect(
      screen
        .getByRole("button", { name: "Stashes" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
    rerender(
      <StashSection root={root} search="" collapsed onCollapse={toggle} />,
    );
    expect(
      screen
        .getByRole("button", { name: "Stashes" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("paginates and opens metadata without choosing a file, retaining global selected metadata", async () => {
    const entry = stashEntry();
    ipc.getStashes.mockImplementation((_root, request) =>
      Promise.resolve(
        stashPage({
          entries:
            request.cursor === null ? [entry] : [stashEntry({ index: 51 })],
          total: 52,
          total_matches: 52,
          selected_present: request.selected_stash_id === null ? null : true,
          selected_entry:
            request.selected_stash_id === null ? null : { ...entry, index: 4 },
          next_cursor: request.cursor === null ? "next" : null,
        }),
      ),
    );
    renderWithQueryClient(
      <>
        <StashSection
          root={root}
          search=""
          collapsed={false}
          onCollapse={() => undefined}
        />
        <Inspection />
      </>,
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Cargar más" }),
    );
    expect(await screen.findByText("stash@{51}")).toBeTruthy();
    await userEvent.click(screen.getByText("stash@{0}"));
    expect(await screen.findByRole("complementary")).toBeTruthy();
    expect(screen.queryByText("Solo lectura")).toBeNull();
    await waitFor(() => {
      expect(activeNavigation().stash?.entry.index).toBe(4);
    });
    expect(activeNavigation().stash?.center).toBe("graph");
    expect(ipc.getStashFileDiff).not.toHaveBeenCalled();
    expect(ipc.getStashFileContent).not.toHaveBeenCalled();
    const closeButton = screen.getByRole("button", { name: "Cerrar stash" });
    const closeIcon = closeButton.querySelector("svg");
    expect(closeIcon?.getAttribute("aria-hidden")).toBe("true");
    expect(closeButton.hasAttribute("data-stash-close")).toBe(true);
    await userEvent.click(closeButton);
    expect(activeNavigation().stash).toBeNull();
    await waitFor(() => {
      expect(document.activeElement?.hasAttribute("data-stash-row")).toBe(true);
    });
  });

  it("renders the comparison filters as a segmented group with the chosen option pressed", async () => {
    const entry = stashEntry();
    ipc.getStashes.mockResolvedValue(stashPage({ entries: [entry] }));
    renderWithQueryClient(
      <>
        <StashSection
          root={root}
          search=""
          collapsed={false}
          onCollapse={() => undefined}
        />
        <Inspection />
      </>,
    );
    await userEvent.click(await screen.findByTitle(entry.message ?? ""));
    const group = await screen.findByRole("group", {
      name: "Comparación guardada",
    });
    expect(group.classList.contains("segmented")).toBe(true);
    const options = within(group).getAllByRole("button");
    expect(options).toHaveLength(4);
    for (const option of options) {
      expect(option.classList.contains("segmented__option")).toBe(true);
    }
    expect(
      options.filter((o) => o.getAttribute("aria-pressed") === "true"),
    ).toHaveLength(1);
    const other = options.find(
      (o) => o.getAttribute("aria-pressed") === "false",
    );
    if (other === undefined) throw new Error("no unpressed option");
    await userEvent.click(other);
    await waitFor(() => {
      expect(other.getAttribute("aria-pressed")).toBe("true");
    });
  });

  it("reads both versions only on demand and uses saved identity across modes and partial pages", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    ipc.getStashFiles.mockImplementation((_root, request) =>
      Promise.resolve(
        stashFilesPage({
          files:
            request.mode === "unstaged" && request.cursor === null
              ? []
              : [stashFile({ key: `${request.mode}-key` })],
          next_cursor:
            request.mode === "unstaged" && request.cursor === null
              ? "more-files"
              : null,
        }),
      ),
    );
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /notes.txt/ }),
    );
    expect(await screen.findByText("saved")).toBeTruthy();
    expect(ipc.getStashFileContent).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Versión anterior" }),
    );
    await waitFor(() => {
      expect(ipc.getStashFileContent).toHaveBeenCalledWith(
        root,
        expect.objectContaining({
          side: "previous",
          file: {
            stash_id: stashEntry().stash_id,
            mode: "all",
            file_key: "all-key",
          },
        }),
      );
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Versión guardada" }),
    );
    await waitFor(() => {
      expect(ipc.getStashFileContent).toHaveBeenLastCalledWith(
        root,
        expect.objectContaining({ side: "saved" }),
      );
    });
    await userEvent.click(screen.getByRole("button", { name: "Sin preparar" }));
    await waitFor(() => {
      expect(activeNavigation().stash?.file?.key).toBe("unstaged-key");
    });
    expect(activeNavigation().stash?.center).toBe("file");
    expect(
      ipc.getStashFileDiff.mock.calls.every(
        ([, request]) => request.file.file_key === `${request.file.mode}-key`,
      ),
    ).toBe(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Volver al gráfico" }),
    );
    expect(activeNavigation().stash?.center).toBe("graph");
  });

  it.each(["README.MD", "guide.MARKDOWN"])(
    "uses the stash toolbar for Markdown and keeps exact source versions (%s)",
    async (path) => {
      navigationActionsFor(root).openStash(stashEntry());
      const file = stashFile({ file: { ...stashFile().file, path } });
      ipc.getStashFiles.mockResolvedValue(stashFilesPage({ files: [file] }));
      ipc.getStashFileContent.mockImplementation((_root, request) =>
        Promise.resolve({
          inspection: stashFilesPage().inspection,
          file_key: request.file.file_key,
          side: request.side,
          version: request.side === "previous" ? file.previous : file.saved,
          outcome: {
            kind: "available",
            content: {
              path,
              text:
                request.side === "previous"
                  ? "# Previous exact"
                  : "# Saved exact",
              bytes: "14",
              lines: 1,
              omitted: null,
            },
          },
          limits: stashFilesPage().limits,
        }),
      );
      renderWithQueryClient(<Inspection />);
      await userEvent.click(
        await screen.findByRole("button", { name: new RegExp(path) }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Vista previa" }),
      );
      expect(
        await screen.findByRole("heading", { name: "Saved exact" }),
      ).toBeTruthy();
      expect(ipc.getStashFileContent).toHaveBeenLastCalledWith(
        root,
        expect.objectContaining({
          side: "saved",
          file: {
            stash_id: stashEntry().stash_id,
            mode: "all",
            file_key: file.key,
          },
          expand: false,
        }),
      );
      for (const name of ["Render", "Código"]) {
        expect(screen.queryByRole("button", { name })).toBeNull();
      }
      await userEvent.click(
        screen.getByRole("button", { name: "Versión guardada" }),
      );
      expect(await screen.findByText("# Saved exact")).toBeTruthy();
      expect(screen.queryByRole("heading", { name: "Saved exact" })).toBeNull();
      await userEvent.click(
        screen.getByRole("button", { name: "Versión anterior" }),
      );
      expect(await screen.findByText("# Previous exact")).toBeTruthy();
      expect(ipc.getStashFileContent).toHaveBeenLastCalledWith(
        root,
        expect.objectContaining({ side: "previous" }),
      );
      expect(ipc.getStashFileContent).toHaveBeenCalledTimes(2);
      expect(ipc.getWorktreeSnapshot).not.toHaveBeenCalled();
      expect(ipc.getWorktreeFileDiff).not.toHaveBeenCalled();
    },
  );

  it("previews the previous stash version when the saved side was deleted", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    const file = stashFile({
      file: { ...stashFile().file, path: "notes.markdown", change: "Deleted" },
      saved: null,
    });
    ipc.getStashFiles.mockResolvedValue(stashFilesPage({ files: [file] }));
    ipc.getStashFileContent.mockImplementation((_root, request) =>
      Promise.resolve({
        inspection: stashFilesPage().inspection,
        file_key: request.file.file_key,
        side: request.side,
        version: file.previous,
        outcome: {
          kind: "available",
          content: {
            path: "notes.markdown",
            text: "# saved base only",
            bytes: "17",
            lines: 1,
            omitted: null,
          },
        },
        limits: stashFilesPage().limits,
      }),
    );
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /notes.markdown/ }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Vista previa" }));
    expect(
      await screen.findByRole("heading", { name: "saved base only" }),
    ).toBeTruthy();
    expect(ipc.getStashFileContent).toHaveBeenLastCalledWith(
      root,
      expect.objectContaining({ side: "previous" }),
    );
    expect(ipc.getWorktreeSnapshot).not.toHaveBeenCalled();
    expect(ipc.getWorktreeFileDiff).not.toHaveBeenCalled();
  });

  it("stash_omitido_muestra_aviso_sin_render", async () => {
    const cases = [
      { omitted: "Binary" as const, notice: /Archivo binario/ },
      { omitted: "Conflict" as const, notice: /conflictos sin resolver/i },
      { omitted: "IntentToAdd" as const, notice: /intent-to-add/i },
      {
        omitted: "NoPrevious" as const,
        notice: /Este archivo no tiene versión anterior/i,
      },
    ];
    for (const { omitted, notice } of cases) {
      cleanup();
      resetWorkspace();
      openTestProject();
      navigationActionsFor(root).openStash(stashEntry());
      const validFile = stashFile({
        key: "residual-key",
        file: { ...stashFile().file, path: "guide.md" },
      });
      const file = stashFile({
        key: "omitted-key",
        file: { ...stashFile().file, path: "README.md", omitted },
      });
      ipc.getStashFiles.mockResolvedValue(
        stashFilesPage({ files: [validFile, file] }),
      );
      ipc.getStashFileContent.mockImplementation((_root, request) =>
        Promise.resolve({
          inspection: stashFilesPage().inspection,
          file_key: request.file.file_key,
          side: request.side,
          version:
            request.file.file_key === file.key ? file.saved : validFile.saved,
          outcome:
            request.file.file_key === file.key
              ? {
                  kind: "available" as const,
                  content: {
                    path: "README.md",
                    text: null,
                    bytes: "12",
                    lines: 0,
                    omitted,
                  },
                }
              : {
                  kind: "available" as const,
                  content: {
                    path: "guide.md",
                    text: "# residual content",
                    bytes: "20",
                    lines: 1,
                    omitted: null,
                  },
                },
          limits: stashFilesPage().limits,
        }),
      );
      renderWithQueryClient(<Inspection />);
      await userEvent.click(
        await screen.findByRole("button", { name: /guide.md/ }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Vista previa" }),
      );
      expect(
        await screen.findByRole("heading", { name: "residual content" }),
      ).toBeTruthy();
      await userEvent.click(screen.getByRole("button", { name: /README.md/ }));
      await userEvent.click(
        screen.getByRole("button", { name: "Vista previa" }),
      );
      expect(await screen.findByText(notice)).toBeTruthy();
      expect(
        screen.queryByRole("group", {
          name: "Formato de vista previa Markdown",
        }),
      ).toBeNull();
      expect(
        within(screen.getByRole("region", { name: "README.md" })).queryByRole(
          "region",
        ),
      ).toBeNull();
      expect(screen.queryByRole("heading", { name: /README/i })).toBeNull();
      expect(screen.queryByText("# residual content")).toBeNull();
    }

    cleanup();
    resetWorkspace();
    openTestProject();
    navigationActionsFor(root).openStash(stashEntry());
    const file = stashFile({
      file: { ...stashFile().file, path: "README.md" },
    });
    ipc.getStashFiles.mockResolvedValue(stashFilesPage({ files: [file] }));
    ipc.getStashFileContent.mockImplementation((_root, request) =>
      Promise.resolve({
        inspection: stashFilesPage().inspection,
        file_key: file.key,
        side: request.side,
        version: file.saved,
        outcome: {
          kind: "available",
          content: {
            path: "README.md",
            text: null,
            bytes: "2097153",
            lines: 0,
            omitted: "TooLarge",
          },
        },
        limits: stashFilesPage().limits,
      }),
    );
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /README.md/ }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Vista previa" }));
    expect(
      await screen.findByText(/límite de la vista previa Markdown/),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Ver archivo completo" }),
    ).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Versión guardada" }),
    );
    expect(
      await screen.findByText(/retenido para no bloquear la vista/i),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver archivo completo" }),
    );
    expect(
      await screen.findByText(
        "Este archivo supera el tamaño máximo de previsualización.",
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("group", { name: "Formato de vista previa Markdown" }),
    ).toBeNull();
    expect(ipc.getStashFileContent).toHaveBeenLastCalledWith(
      root,
      expect.objectContaining({ side: "saved", expand: true }),
    );
  });

  it("shows a notice without Markdown controls for an unavailable side", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    const file = stashFile({
      file: { ...stashFile().file, path: "README.md" },
      previous: null,
    });
    ipc.getStashFiles.mockResolvedValue(stashFilesPage({ files: [file] }));
    ipc.getStashFileContent.mockResolvedValue({
      inspection: stashFilesPage().inspection,
      file_key: file.key,
      side: "previous",
      version: null,
      outcome: { kind: "unavailable", reason: "missing_side" },
      limits: stashFilesPage().limits,
    });
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /README.md/ }),
    );
    expect(
      screen
        .getByRole("button", { name: "Versión anterior" })
        .hasAttribute("disabled"),
    ).toBe(true);
    act(() => {
      navigationActionsFor(root).updateStash(stashEntry().stash_id, (view) => ({
        ...view,
        reading: "previous",
      }));
    });
    expect(await screen.findByText("Este lado no tiene archivo.")).toBeTruthy();
    expect(
      screen.queryByRole("group", { name: "Formato de vista previa Markdown" }),
    ).toBeNull();
    expect(screen.queryByRole("heading", { name: /README/i })).toBeNull();
  });

  it("opens and compares exact stash image versions", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    const image = stashFile({
      file: { ...stashFile().file, path: "logo.png", omitted: "Binary" },
    });
    ipc.getStashFiles.mockResolvedValue(stashFilesPage({ files: [image] }));
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /logo.png/ }),
    );
    expect(
      await screen.findByRole("region", {
        name: "Vista previa de imagen de logo.png",
      }),
    ).toBeTruthy();
    expect(ipc.getStashImage).toHaveBeenCalledWith(
      root,
      expect.objectContaining({
        file: {
          stash_id: stashEntry().stash_id,
          mode: "all",
          file_key: image.key,
        },
        version: "previous",
      }),
    );
    expect(ipc.getStashImage).toHaveBeenCalledWith(
      root,
      expect.objectContaining({ version: "saved" }),
    );
    const showImage = screen.getByRole("button", { name: "Imagen" });
    const showChanges = screen.getByRole("button", { name: "Cambios" });
    expect(showImage.getAttribute("aria-pressed")).toBe("true");
    expect(showChanges.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(showChanges);
    expect(showChanges.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.queryByRole("region", {
        name: "Vista previa de imagen de logo.png",
      }),
    ).toBeNull();
    await userEvent.click(showImage);
    expect(
      await screen.findByRole("region", {
        name: "Vista previa de imagen de logo.png",
      }),
    ).toBeTruthy();
  });

  it("does not select another file when a comparison excludes the selected path", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    ipc.getStashFiles.mockImplementation((_root, request) =>
      Promise.resolve(
        stashFilesPage({
          files:
            request.mode === "staged"
              ? [stashFile({ key: "different", path_identity: "other" })]
              : [stashFile()],
        }),
      ),
    );
    renderWithQueryClient(<Inspection />);
    await userEvent.click(
      await screen.findByRole("button", { name: /notes.txt/ }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Preparados" }));
    expect(
      await screen.findByText("Selecciona un archivo de esta vista"),
    ).toBeTruthy();
    expect(activeNavigation().stash?.file).toBeNull();
  });

  it("keeps an externally removed stash inspectable, then reports unavailable objects", async () => {
    navigationActionsFor(root).openStash(stashEntry());
    ipc.getStashes.mockResolvedValue(stashPage({ selected_present: false }));
    ipc.getStashFileDiff.mockRejectedValue(new Error("object not found"));
    renderWithQueryClient(
      <>
        <StashSection
          root={root}
          search=""
          collapsed={false}
          onCollapse={() => undefined}
        />
        <Inspection />
      </>,
    );
    expect(await screen.findByText(/Este stash se eliminó/)).toBeTruthy();
    await userEvent.click(
      await screen.findByRole("button", { name: /notes.txt/ }),
    );
    expect(
      await screen.findByText("Esta versión guardada no está disponible."),
    ).toBeTruthy();
    expect(activeNavigation().stash?.entry.stash_id).toBe(
      stashEntry().stash_id,
    );
    ipc.getStashFileDiff.mockResolvedValue({
      inspection: stashFilesPage().inspection,
      entry: stashFile(),
      patch: "",
      limits: stashFilesPage().limits,
    });
    await userEvent.click(
      within(screen.getByRole("alert")).getByRole("button", {
        name: "Reintentar",
      }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
    act(() => {
      navigationActionsFor(root).closeStash();
    });
    expect(activeNavigation().stash).toBeNull();
  });

  it("offers the stash writes on the row and in the inspector, operable by keyboard", async () => {
    const entry = stashEntry();
    ipc.getStashes.mockResolvedValue(stashPage({ entries: [entry] }));
    renderWithQueryClient(
      <>
        <StashSection
          root={root}
          search=""
          collapsed={false}
          onCollapse={vi.fn()}
        />
        <Inspection />
      </>,
    );
    const row = await screen.findByTitle(entry.message ?? "");
    const rowItem = row.closest("li");
    if (rowItem === null) throw new Error("row item missing");
    // One three-dot button per row; no text buttons for the writes.
    expect(within(rowItem).getAllByRole("button")).toHaveLength(2);
    for (const name of ["Aplicar", "Aplicar y quitar", "Descartar"])
      expect(within(rowItem).queryByRole("button", { name })).toBeNull();
    await userEvent.click(
      within(rowItem).getByRole("button", { name: "Acciones de stash@{0}" }),
    );
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Aplicar", "Aplicar y quitar", "Descartar"]);
    await userEvent.keyboard("{Escape}");
    // The section header offers save once for the list.
    await userEvent.click(
      screen.getByRole("button", { name: "Acciones del stash" }),
    );
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Guardar cambios como stash"]);
    await userEvent.keyboard("{Escape}");

    act(() => {
      navigationActionsFor(root).openStash(entry);
    });
    const detail = await screen.findByRole("complementary");
    for (const name of [
      "Guardar cambios como stash",
      "Aplicar",
      "Aplicar y quitar",
      "Descartar",
    ])
      expect(within(detail).queryByRole("button", { name })).toBeNull();
    const detailDots = within(detail).getByRole("button", {
      name: "Acciones del stash",
    });
    expect(detailDots.getAttribute("aria-haspopup")).toBe("menu");
    expect(
      detailDots.compareDocumentPosition(
        within(detail).getByRole("button", { name: "Cerrar stash" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.click(detailDots);
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "Guardar cambios como stash",
      "Aplicar",
      "Aplicar y quitar",
      "Descartar",
    ]);
    await userEvent.keyboard("{Escape}");
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    detailDots.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(screen.getByRole("menuitem", { name: "Descartar" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(
      within(screen.getByRole("dialog")).getByText(/Commit /),
    ).toBeTruthy();
  });

  it("shows the history date format in the row and the inspector, keeping the offset in the title", async () => {
    const entry = stashEntry();
    const shown = formatCommitTime(entry.recorded_at);
    ipc.getStashes.mockResolvedValue(stashPage({ entries: [entry] }));
    navigationActionsFor(root).openStash(entry);
    renderWithQueryClient(
      <>
        <StashSection
          root={root}
          search=""
          collapsed={false}
          onCollapse={() => undefined}
        />
        <Inspection />
      </>,
    );
    await screen.findByRole("button", { name: /notes.txt/ });
    const row = await waitFor(() => {
      const found = document.querySelector<HTMLElement>("[data-stash-row]");
      expect(found).not.toBeNull();
      return found;
    });
    expect(row?.textContent).toContain(shown);
    const titled = await waitFor(() => {
      const found = document.querySelector<HTMLElement>(
        ".stash-detail__metadata dd[title]",
      );
      expect(found).not.toBeNull();
      return found;
    });
    expect(titled?.textContent).toBe(shown);
    expect(titled?.getAttribute("title")).toBe(stashDate(entry));
    expect(titled?.getAttribute("title")).toContain("-03:00");
  });

  it("formats recorded offsets and rejects unrepresentable dates", () => {
    expect(stashDate(stashEntry())).toContain("-03:00");
    expect(stashDisplayDate(stashEntry())).toBe(
      formatCommitTime(stashEntry().recorded_at),
    );
    expect(
      stashDisplayDate(stashEntry({ recorded_at: "999999999999999999" })),
    ).toBeNull();
    expect(
      stashDate(stashEntry({ recorded_at: "999999999999999999" })),
    ).toBeNull();
  });
});
