// @vitest-environment jsdom
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  CommitDiff,
  CommitInfo,
  FileContent,
  FileDiff,
  ImageOutcome,
  WorktreeSnapshot,
} from "../../bindings";
import {
  createIpcMocks,
  createTestQueryClient,
  renderWithQueryClient,
} from "../../test/test-utils";

const mockIpc = createIpcMocks([
  "getCommitDiff",
  "getFileContent",
  "getCommitImage",
  "getWorktreeSnapshot",
  "getWorktreeFileDiff",
  "getWorktreeFileContent",
] as const);
const {
  getCommitDiff,
  getFileContent,
  getCommitImage,
  getWorktreeSnapshot,
  getWorktreeFileDiff,
  getWorktreeFileContent,
} = mockIpc;

vi.mock("../../lib/ipc", () => mockIpc);

const { FileDiffView } = await import("./FileDiffView");
const { resetWorkspace, patchNavigation, activeNavigation } =
  await import("../../test/workspace");

const COMMIT: CommitInfo = {
  id: "a".repeat(40),
  parents: ["b".repeat(40)],
  summary: "feat(site): add referrer policy header",
  message: "feat(site): add referrer policy header",
  author_name: "David Cardenas",
  author_email: "david@example.com",
  author_time: "1788815520",
  commit_time: "1788815520",
};

function file(overrides: Partial<FileDiff> = {}): FileDiff {
  return {
    path: "src/app.ts",
    old_path: null,
    change: "Modified",
    insertions: 2,
    deletions: 1,
    omitted: null,
    patch: "@@ -1,2 +1,3 @@\n const a = 1;\n-const b = 2;\n+const b = 3;\n",
    ...overrides,
  };
}

function diff(files: FileDiff[]): CommitDiff {
  return {
    commit_id: COMMIT.id,
    parent_id: COMMIT.parents[0] ?? null,
    files,
    insertions: 2,
    deletions: 1,
    is_merge: false,
  };
}

function worktreeSnapshot(files: FileDiff[] = []): WorktreeSnapshot {
  const summaries = files.map((entry) => ({
    path: entry.path,
    old_path: entry.old_path,
    change: entry.change,
    insertions: entry.insertions,
    deletions: entry.deletions,
    omitted: entry.omitted,
  }));
  return {
    revision: "revision",
    staged: {
      side: "staged",
      revision: "revision",
      files: [],
      total_files: 0,
      next_cursor: null,
      insertions: 0,
      deletions: 0,
    },
    unstaged: {
      side: "unstaged",
      revision: "revision",
      files: summaries,
      total_files: summaries.length,
      next_cursor: null,
      insertions: 2,
      deletions: 1,
    },
  };
}

function renderView(
  path = "src/app.ts",
  worktree?: { side: "staged" | "unstaged" },
  snapshot = false,
) {
  return renderWithQueryClient(
    <FileDiffView
      repositoryPath="/tmp/repo"
      path={path}
      {...(worktree === undefined
        ? { commit: COMMIT, snapshot }
        : { worktree })}
    />,
  );
}

function findLine(text: string) {
  return screen.findByText(
    (_content, element) =>
      element?.classList.contains("diff-line__text") === true &&
      element.textContent === text,
  );
}

function content(overrides: Partial<FileContent> = {}): FileContent {
  return {
    path: "src/app.ts",
    commit_id: COMMIT.id,
    lines: 3,
    bytes: "42",
    omitted: null,
    text: "const a = 1;\nconst b = 3;\nexport {};\n",
    ...overrides,
  };
}

beforeEach(() => {
  getCommitDiff.mockReset();
  getFileContent.mockReset();
  getCommitImage.mockReset();
  getWorktreeSnapshot.mockReset();
  getWorktreeFileDiff.mockReset();
  getWorktreeFileContent.mockReset();
  resetWorkspace();
  patchNavigation({
    selection: { kind: "commit", commitId: COMMIT.id, filePath: "src/app.ts" },
    expandedFilePath: null,
  });
});
afterEach(cleanup);

describe("FileDiffView", () => {
  it("renders the patch for the chosen file only", async () => {
    getCommitDiff.mockResolvedValue(
      diff([
        file(),
        file({ path: "other.ts", patch: "@@ -1 +1 @@\n+other\n" }),
      ]),
    );
    renderView();

    expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);
    expect(screen.queryByText("other")).toBeNull();
  });

  it("opens an unchanged commit-tree file directly as a bounded snapshot", async () => {
    getCommitDiff.mockResolvedValue(diff([]));
    getFileContent.mockResolvedValue(content({ path: "src/stable.ts" }));
    renderView("src/stable.ts", undefined, true);

    await findLine("export {};");
    expect(screen.queryByRole("button", { name: "Cambios" })).toBeNull();
    expect(getFileContent.mock.calls[0]?.[1]).toMatchObject({
      commit_id: COMMIT.id,
      path: "src/stable.ts",
      expand: false,
    });
    expect(getCommitDiff).toHaveBeenCalledWith(
      "/tmp/repo",
      expect.objectContaining({ commit_id: COMMIT.id, file_path: null }),
    );
  });

  it("opens an image from the complete commit tree using its saved version", async () => {
    const image: ImageOutcome = {
      kind: "image",
      image: {
        format: "png",
        width: 96,
        height: 96,
        bytes: "7910",
        animated: false,
        data: "AA==",
      },
    };
    getCommitDiff.mockResolvedValue(diff([]));
    getCommitImage.mockResolvedValue(image);
    renderView("public/favicon-96x96.png", undefined, true);

    expect(
      await screen.findByRole("region", {
        name: "Vista previa de imagen de public/favicon-96x96.png",
      }),
    ).toBeInstanceOf(HTMLElement);
    expect(
      screen.getByRole("img", { name: /public\/favicon-96x96\.png/ }),
    ).toBeInstanceOf(HTMLImageElement);
    expect(
      screen
        .getByRole("button", { name: "Archivo completo" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("button", { name: "Imagen" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(getCommitImage).toHaveBeenCalledWith(
      "/tmp/repo",
      expect.objectContaining({
        commit_id: COMMIT.id,
        path: "public/favicon-96x96.png",
        previous_path: null,
        version: "saved",
        expand: false,
      }),
    );
    expect(getFileContent).not.toHaveBeenCalled();
  });

  it("switches to the diff if the commit tree opens a file before the diff arrives", async () => {
    getCommitDiff.mockResolvedValue(diff([file({ path: "src/stable.ts" })]));
    getFileContent.mockResolvedValue(content({ path: "src/stable.ts" }));
    patchNavigation({
      selection: {
        kind: "commit",
        commitId: COMMIT.id,
        filePath: "src/stable.ts",
        fileMode: "snapshot",
      },
    });
    renderView("src/stable.ts", undefined, true);

    expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);
    expect(activeNavigation().selection).toEqual({
      kind: "commit",
      commitId: COMMIT.id,
      filePath: "src/stable.ts",
    });
  });

  it("returns to the graph when asked", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView();

    await userEvent.click(
      await screen.findByRole("button", { name: "← Volver al gráfico" }),
    );

    expect(activeNavigation().selection).toMatchObject({ filePath: null });
  });

  it("returns to the graph on Escape", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView();
    await findLine("const b = 3;");

    await userEvent.keyboard("{Escape}");

    expect(activeNavigation().selection).toMatchObject({ filePath: null });
  });

  it("says so when the commit does not touch the file", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView("does/not/exist.ts");

    expect(
      await screen.findByText("Este commit no modifica does/not/exist.ts."),
    ).toBeInstanceOf(HTMLElement);
  });

  it("explains a binary file instead of rendering an empty box", async () => {
    getCommitDiff.mockResolvedValue(
      diff([file({ path: "logo.png", omitted: "Binary", patch: null })]),
    );
    renderView("logo.png");

    expect(
      await screen.findByText(
        "Archivo binario. No hay diferencias de texto que mostrar.",
      ),
    ).toBeInstanceOf(HTMLElement);
  });

  it("loads an oversized diff only when it is asked for", async () => {
    getCommitDiff.mockResolvedValue(
      diff([
        file({
          path: "bundle.js",
          omitted: "TooLarge",
          patch: null,
          insertions: 5000,
          deletions: 100,
        }),
      ]),
    );
    renderView("bundle.js");

    const button = await screen.findByRole("button", {
      name: "Ver diff completo",
    });
    expect(getCommitDiff.mock.calls[0]?.[1]).toMatchObject({
      file_path: "bundle.js",
      expand_path: null,
    });

    await userEvent.click(button);

    expect(activeNavigation().expandedFilePath).toBe("bundle.js");
    expect(getCommitDiff.mock.calls.at(-1)?.[1]).toMatchObject({
      file_path: "bundle.js",
      expand_path: "bundle.js",
    });
  });

  it("reports a failure instead of an empty pane", async () => {
    getCommitDiff.mockRejectedValue(new Error("no se pudo leer el diff"));
    renderView();

    expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);
  });

  it("numbers the lines of a patch on both sides", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView();
    await findLine("const b = 3;");

    // The numbers come from the hunk header, so they are the file's, not the
    // row's position on screen.
    expect(screen.getAllByText("1").length).toBeGreaterThan(0);
  });

  it("shows the whole file when asked, not only the change", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    getFileContent.mockResolvedValue(content());
    renderView();
    await findLine("const b = 3;");

    await userEvent.click(
      screen.getByRole("button", { name: "Archivo completo" }),
    );

    expect(await findLine("export {};")).toBeInstanceOf(HTMLElement);
    expect(getFileContent.mock.calls[0]?.[1]).toMatchObject({
      commit_id: COMMIT.id,
      path: "src/app.ts",
      expand: false,
    });
  });

  it("previews Markdown by side using the first parent and renamed path", async () => {
    const mergeCommit: CommitInfo = {
      ...COMMIT,
      parents: ["c".repeat(40), "d".repeat(40)],
    };
    getCommitDiff.mockResolvedValue(
      diff([file({ path: "docs/README.MD", old_path: "README.md" })]),
    );
    getFileContent.mockImplementation((_root, request) =>
      Promise.resolve(
        content({
          path: request.path,
          commit_id: request.commit_id,
          text:
            request.commit_id === mergeCommit.parents[0]
              ? "# Previous"
              : "# Saved",
          bytes: "10",
        }),
      ),
    );
    renderWithQueryClient(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="docs/README.MD"
        commit={mergeCommit}
      />,
    );

    expect(
      await screen.findByRole("region", {
        name: "Vista previa de docs/README.MD (Guardada)",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Saved", { selector: "h1" })).toBeTruthy();
    const renderButton = screen.getByRole("button", { name: "Render" });
    const codeButton = screen.getByRole("button", { name: "Código" });
    renderButton.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(codeButton);
    await userEvent.keyboard(" ");
    expect(codeButton.getAttribute("aria-pressed")).toBe("true");
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(renderButton);
    await userEvent.keyboard(" ");
    expect(renderButton.getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(
      await screen.findByText("Previous", { selector: "h1" }),
    ).toBeTruthy();
    expect(getFileContent.mock.calls.at(-1)?.[1]).toMatchObject({
      commit_id: mergeCommit.parents[0],
      path: "README.md",
    });
    await userEvent.click(screen.getByRole("button", { name: "Código" }));
    expect(
      screen
        .getByRole("button", { name: "Código" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(await findLine("# Previous")).toBeInstanceOf(HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "Guardada" }));
    expect(await findLine("# Saved")).toBeInstanceOf(HTMLElement);
    expect(
      getFileContent.mock.calls.some(
        ([, request]) =>
          request.commit_id === mergeCommit.id &&
          request.path === "docs/README.MD",
      ),
    ).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(await findLine("# Previous")).toBeInstanceOf(HTMLElement);
    expect(
      getFileContent.mock.calls.some(
        ([, request]) =>
          request.commit_id === mergeCommit.parents[0] &&
          request.path === "README.md",
      ),
    ).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Render" }));
    expect(
      screen
        .getByRole("button", { name: "Render" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      await screen.findByText("Previous", { selector: "h1" }),
    ).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Guardada" }));
    expect(await screen.findByText("Saved", { selector: "h1" })).toBeTruthy();
  });

  it("offers only the saved side for added Markdown files", async () => {
    getCommitDiff.mockResolvedValue(
      diff([file({ path: "README.md", change: "Added" })]),
    );
    getFileContent.mockResolvedValue(
      content({ path: "README.md", text: "# Added" }),
    );
    renderWithQueryClient(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="README.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "Guardada" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Anterior" })).toBeNull();
  });

  it.each(["README.MD", "notas.Markdown"])(
    "offers preview for %s",
    async (path) => {
      getCommitDiff.mockResolvedValue(diff([file({ path })]));
      getFileContent.mockResolvedValue(content({ path, text: "# Markdown" }));
      renderWithQueryClient(
        <FileDiffView repositoryPath="/tmp/repo" path={path} commit={COMMIT} />,
      );
      expect(
        await screen.findByRole("button", { name: "Vista previa" }),
      ).toBeTruthy();
      expect(
        screen
          .getByRole("button", { name: "Render" })
          .getAttribute("aria-pressed"),
      ).toBe("true");
    },
  );

  it("vista_previa_md_y_markdown_en_diff_local", async () => {
    for (const side of ["staged", "unstaged"] as const) {
      for (const path of ["README.md", "docs/NOTAS.MARKDOWN"]) {
        getWorktreeSnapshot.mockResolvedValue(
          worktreeSnapshot([file({ path })]),
        );
        getWorktreeFileDiff.mockResolvedValue({
          side,
          revision: "revision",
          file: file({ path }),
        });
        getWorktreeFileContent.mockImplementation((_root, request) =>
          Promise.resolve({
            ...content({
              path: request.path,
              text: request.version === "previous" ? "# Previous" : "# Saved",
            }),
            side: request.side,
            revision: request.expected_revision ?? "revision",
            status: "available",
          }),
        );
        patchNavigation({
          selection: { kind: "worktree", side, filePath: path },
        });

        const { unmount } = renderWithQueryClient(
          <FileDiffView
            repositoryPath="/tmp/repo"
            path={path}
            worktree={{ side }}
          />,
        );

        expect(
          await screen.findByRole("button", { name: "Vista previa" }),
        ).toBeTruthy();
        expect(
          await screen.findByRole("region", {
            name: `Vista previa de ${path} (Guardada)`,
          }),
        ).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Código" }));
        expect(
          screen
            .getByRole("button", { name: "Código" })
            .getAttribute("aria-pressed"),
        ).toBe("true");
        await userEvent.click(screen.getByRole("button", { name: "Render" }));
        expect(
          screen
            .getByRole("button", { name: "Render" })
            .getAttribute("aria-pressed"),
        ).toBe("true");
        unmount();
      }
    }
  });

  it("lados_de_diff_preparado_y_no_preparado", async () => {
    for (const side of ["staged", "unstaged"] as const) {
      const path = "README.md";
      getWorktreeSnapshot.mockResolvedValue(
        worktreeSnapshot([file({ path, old_path: "old-README.md" })]),
      );
      getWorktreeFileDiff.mockResolvedValue({
        side,
        revision: "revision",
        file: file({ path, old_path: "old-README.md" }),
      });
      getWorktreeFileContent.mockImplementation((_root, request) =>
        Promise.resolve({
          ...content({
            path: request.path,
            text: request.version === "previous" ? "# previous" : "# saved",
          }),
          side: request.side,
          revision: request.expected_revision ?? "revision",
          status: "available",
        }),
      );
      patchNavigation({
        selection: { kind: "worktree", side, filePath: path },
      });

      const { unmount } = renderWithQueryClient(
        <FileDiffView
          repositoryPath="/tmp/repo"
          path={path}
          worktree={{ side }}
        />,
      );
      await screen.findByRole("region", {
        name: `Vista previa de ${path} (Guardada)`,
      });
      expect(getWorktreeFileContent.mock.calls.at(-1)?.[1]).toMatchObject({
        side,
        version: "saved",
        path,
        expected_revision: "revision",
      });
      await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
      await screen.findByRole("region", {
        name: `Vista previa de ${side === "staged" ? "old-README.md" : path} (Anterior)`,
      });
      expect(getWorktreeFileContent.mock.calls.at(-1)?.[1]).toMatchObject({
        side,
        version: "previous",
        path: side === "staged" ? "old-README.md" : path,
        previous_path: "old-README.md",
        expected_revision: "revision",
      });
      unmount();
    }
  });

  it("offers only the previous side for deleted Markdown files", async () => {
    getCommitDiff.mockResolvedValue(
      diff([file({ path: "README.md", change: "Deleted" })]),
    );
    getFileContent.mockResolvedValue(
      content({ path: "README.md", text: "# Before" }),
    );
    renderWithQueryClient(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="README.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "Anterior" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guardada" })).toBeNull();
  });

  it.each(["readme.mdx", "md.txt"])(
    "does not offer preview for %s",
    async (path) => {
      getCommitDiff.mockResolvedValue(diff([file({ path })]));
      renderWithQueryClient(
        <FileDiffView repositoryPath="/tmp/repo" path={path} commit={COMMIT} />,
      );
      await screen.findByRole("button", { name: "Cambios" });
      expect(screen.queryByRole("button", { name: "Vista previa" })).toBeNull();
    },
  );

  it("keeps expanded Markdown over two MiB in source mode", async () => {
    getCommitDiff.mockResolvedValue(diff([file({ path: "README.md" })]));
    getFileContent.mockImplementation((_root, request) =>
      Promise.resolve(
        request.expand
          ? content({
              path: "README.md",
              bytes: "5242880",
              text: "x".repeat(5 * 1024 * 1024),
            })
          : content({
              path: "README.md",
              text: null,
              bytes: "5242880",
              omitted: "TooLarge",
            }),
      ),
    );
    renderWithQueryClient(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="README.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByText(
        "El archivo supera el límite de renderizado. Usa Código para ver su fuente.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Render" }).getAttribute("disabled"),
    ).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Código" }));
    expect(
      await screen.findByRole("button", { name: "Ver archivo completo" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "El archivo supera el límite de renderizado. Usa Código para ver su fuente.",
      ),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver archivo completo" }),
    );
    expect(await screen.findByText("x".repeat(5 * 1024 * 1024))).toBeTruthy();
    expect(
      screen.getByText(
        "El archivo supera el límite de renderizado. Usa Código para ver su fuente.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Render" }).getAttribute("disabled"),
    ).not.toBeNull();
  });

  it("omision_tipada_en_render_y_codigo_por_estado", async () => {
    const notices: Record<string, string> = {
      Binary: "Archivo binario",
      Conflict: "Archivo con conflictos sin resolver. No se muestra contenido.",
      IntentToAdd:
        "Archivo marcado para añadir (intent-to-add). Aún no hay contenido guardado.",
      NoPrevious: "Este archivo no tiene versión anterior.",
    };
    for (const [omitted, notice] of Object.entries(notices)) {
      getCommitDiff.mockReset().mockResolvedValue(
        diff([
          file({
            path: "README.md",
            omitted: omitted as FileDiff["omitted"],
          }),
        ]),
      );
      getFileContent.mockReset().mockResolvedValue(
        content({
          path: "README.md",
          omitted: omitted as FileContent["omitted"],
          text: null,
        }),
      );
      const { unmount } = renderView("README.md");

      expect(
        await screen.findByText((text) => text.includes(notice)),
      ).toBeTruthy();
      expect(
        screen.queryByRole("region", { name: /Vista previa de/ }),
      ).toBeNull();
      expect(document.querySelector(".diff-line")).toBeNull();
      const render = screen.getByRole("button", { name: "Render" });
      expect(render).toHaveProperty("disabled", true);
      await userEvent.click(screen.getByRole("button", { name: "Código" }));
      expect(
        await screen.findByText((text) => text.includes(notice)),
      ).toBeTruthy();
      await userEvent.click(
        screen.getByRole("button", { name: "Archivo completo" }),
      );
      expect(
        await screen.findByText((text) => text.includes(notice)),
      ).toBeTruthy();
      expect(
        screen.queryByRole("region", { name: /Vista previa de/ }),
      ).toBeNull();
      expect(document.querySelector(".diff-line")).toBeNull();
      unmount();
    }
  });

  it("cambiar_de_lado_valido_a_omitido_no_deja_texto_residual", async () => {
    getCommitDiff.mockResolvedValue(
      diff([file({ path: "README.md" }), file({ path: "other.md" })]),
    );
    getFileContent.mockImplementation((_root, request) =>
      Promise.resolve(
        request.path === "other.md"
          ? content({ path: request.path, text: "# contenido de otro" })
          : request.commit_id === COMMIT.id
            ? content({ path: request.path, text: "# contenido guardado" })
            : content({ path: request.path, omitted: "Conflict", text: null }),
      ),
    );
    const { rerender } = renderWithQueryClient(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="README.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByRole("region", { name: /Vista previa de README.md/ }),
    ).toBeTruthy();
    expect(await screen.findByText(/contenido guardado/)).toBeTruthy();

    rerender(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="other.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByRole("region", { name: /Vista previa de other.md/ }),
    ).toBeTruthy();
    expect(await screen.findByText(/contenido de otro/)).toBeTruthy();
    expect(screen.queryByText(/contenido guardado/)).toBeNull();

    rerender(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="README.md"
        commit={COMMIT}
      />,
    );
    expect(await screen.findByText(/contenido guardado/)).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(
      await screen.findByText(
        "Archivo con conflictos sin resolver. No se muestra contenido.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/contenido guardado/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Guardada" }));
    expect(
      await screen.findByRole("region", { name: /Vista previa de README.md/ }),
    ).toBeTruthy();
    expect(await screen.findByText(/contenido guardado/)).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(
      await screen.findByText(
        "Archivo con conflictos sin resolver. No se muestra contenido.",
      ),
    ).toBeTruthy();
    rerender(
      <FileDiffView
        repositoryPath="/tmp/repo"
        path="other.md"
        commit={COMMIT}
      />,
    );
    expect(
      await screen.findByRole("region", { name: /Vista previa de other.md/ }),
    ).toBeTruthy();
    expect(await screen.findByText(/contenido de otro/)).toBeTruthy();
    expect(screen.queryByText(/contenido guardado/)).toBeNull();
  });

  it("too_large_conserva_expansion_y_bloquea_render", async () => {
    getCommitDiff.mockResolvedValue(diff([file({ path: "README.md" })]));
    getFileContent.mockImplementation((_root, request) =>
      Promise.resolve(
        request.expand
          ? content({
              path: "README.md",
              bytes: "5242880",
              text: "expanded source",
            })
          : content({
              path: "README.md",
              bytes: "5242880",
              omitted: "TooLarge",
              text: null,
            }),
      ),
    );
    const { unmount } = renderView("README.md");
    expect(
      await screen.findByText(
        "El archivo supera el límite de renderizado. Usa Código para ver su fuente.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Render" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(
      screen.getByRole("button", { name: "Ver archivo completo" }),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver archivo completo" }),
    );
    expect(await screen.findByText("expanded source")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Render" })).toHaveProperty(
      "disabled",
      true,
    );
    unmount();

    getCommitDiff
      .mockReset()
      .mockResolvedValue(diff([file({ path: "small.md" })]));
    getFileContent.mockReset().mockImplementation((_root, request) =>
      Promise.resolve(
        request.expand
          ? content({ path: "small.md", bytes: "42", text: "# expanded" })
          : content({
              path: "small.md",
              bytes: "42",
              lines: 9000,
              omitted: "TooLarge",
              text: null,
            }),
      ),
    );
    renderView("small.md");
    expect(
      await screen.findByRole("button", { name: "Ver archivo completo" }),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver archivo completo" }),
    );
    expect(
      await screen.findByRole("button", { name: "Render" }),
    ).toHaveProperty("disabled", false);
    await userEvent.click(screen.getByRole("button", { name: "Render" }));
    expect(
      await screen.findByRole("region", { name: /Vista previa de small.md/ }),
    ).toBeTruthy();
  });

  it("opens the file's history from its diff, starting at this commit", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView();

    await userEvent.click(
      await screen.findByRole("button", { name: "Historial" }),
    );

    expect(activeNavigation().fileHistory).toMatchObject({
      path: "src/app.ts",
      startCommitId: COMMIT.id,
      followsHead: false,
    });
  });

  it("shows the version before the deletion, read at the commit's first parent", async () => {
    getCommitDiff.mockResolvedValue(diff([file({ change: "Deleted" })]));
    getFileContent.mockResolvedValue(content());
    renderView();
    await userEvent.click(
      await screen.findByRole("button", { name: "Antes del borrado" }),
    );

    await findLine("const b = 3;");
    expect(getFileContent.mock.calls.at(-1)?.[1]).toMatchObject({
      commit_id: COMMIT.parents[0],
      path: "src/app.ts",
    });
    expect(
      screen.getByText(`Versión anterior al borrado, en ${"b".repeat(7)}.`),
    ).toBeTruthy();
  });

  it("loads a large file only when asked", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    getFileContent.mockResolvedValue(
      content({ omitted: "TooLarge", text: null, lines: 9000 }),
    );
    renderView();
    await findLine("const b = 3;");

    await userEvent.click(
      screen.getByRole("button", { name: "Archivo completo" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Ver archivo completo" }),
    );

    expect(getFileContent.mock.calls.at(-1)?.[1]).toMatchObject({
      expand: true,
    });
  });

  it("toggles wrapping for long lines", async () => {
    getCommitDiff.mockResolvedValue(diff([file()]));
    renderView();
    await findLine("const b = 3;");
    const wrap = screen.getByRole("button", { name: "Ajustar líneas" });

    expect(wrap.getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(wrap);
    expect(wrap.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(wrap);
    expect(wrap.getAttribute("aria-pressed")).toBe("true");
  });

  it("renders an unstaged local file", async () => {
    getWorktreeSnapshot.mockResolvedValue(
      worktreeSnapshot([file({ path: "local.ts" })]),
    );
    getWorktreeFileDiff.mockResolvedValue({
      side: "unstaged",
      revision: "revision",
      file: file({ path: "local.ts" }),
    });
    patchNavigation({
      selection: { kind: "worktree", side: "unstaged", filePath: "local.ts" },
    });

    renderView("local.ts", { side: "unstaged" });

    expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);
    expect(screen.getByText(/cambios locales · sin preparar/)).toBeInstanceOf(
      HTMLElement,
    );
    expect(getWorktreeFileDiff.mock.calls[0]?.[1]).toMatchObject({
      side: "unstaged",
      expected_revision: "revision",
    });
  });

  describe("when the local file changes while it is open", () => {
    const local = () => file({ path: "local.ts" });

    function open() {
      patchNavigation({
        selection: { kind: "worktree", side: "unstaged", filePath: "local.ts" },
      });
      renderView("local.ts", { side: "unstaged" });
    }

    it("worktree_changed_oculta_contenido_hasta_relectura", async () => {
      getWorktreeSnapshot.mockResolvedValue(worktreeSnapshot([local()]));
      getWorktreeFileDiff.mockResolvedValue({
        side: "unstaged",
        revision: "revision",
        file: local(),
      });
      patchNavigation({
        selection: { kind: "worktree", side: "unstaged", filePath: "local.ts" },
      });
      const client = createTestQueryClient();
      renderWithQueryClient(
        <FileDiffView
          repositoryPath="/tmp/repo"
          path="local.ts"
          worktree={{ side: "unstaged" }}
        />,
        client,
      );
      expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);

      let finishSnapshot!: (snapshot: WorktreeSnapshot) => void;
      getWorktreeSnapshot.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishSnapshot = resolve;
          }),
      );
      getWorktreeFileDiff.mockRejectedValueOnce(
        Object.assign(new Error("stale revision"), { kind: "WorktreeChanged" }),
      );
      await client.invalidateQueries({
        queryKey: ["worktree-file-diff", "/tmp/repo"],
      });
      expect(await screen.findByRole("status")).toBeTruthy();
      expect(screen.queryByText("const b = 3;")).toBeNull();

      getWorktreeFileDiff.mockResolvedValueOnce({
        side: "unstaged",
        revision: "newer",
        file: local(),
      });
      act(() => {
        finishSnapshot({ ...worktreeSnapshot([local()]), revision: "newer" });
      });
      expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);
      expect(getWorktreeFileDiff.mock.calls.at(-1)?.[1]).toMatchObject({
        expected_revision: "newer",
      });
    });

    it("reads it again under the new revision instead of closing", async () => {
      getWorktreeSnapshot.mockResolvedValueOnce(worktreeSnapshot([local()]));
      // The first read races an edit and is refused as stale.
      getWorktreeFileDiff.mockRejectedValueOnce(
        Object.assign(new Error("repository revision is stale"), {
          kind: "WorktreeChanged",
        }),
      );
      getWorktreeSnapshot.mockResolvedValue({
        ...worktreeSnapshot([local()]),
        revision: "newer",
      });
      getWorktreeFileDiff.mockResolvedValue({
        side: "unstaged",
        revision: "newer",
        file: local(),
      });
      open();

      expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);
      expect(activeNavigation().selection).toEqual({
        kind: "worktree",
        side: "unstaged",
        filePath: "local.ts",
      });
      expect(getWorktreeFileDiff.mock.calls.at(-1)?.[1]).toMatchObject({
        expected_revision: "newer",
      });
    });

    it("keeps the selection and reports when the re-read finds the file gone", async () => {
      getWorktreeSnapshot.mockResolvedValueOnce(worktreeSnapshot([local()]));
      getWorktreeFileDiff.mockRejectedValueOnce(
        Object.assign(new Error("repository revision is stale"), {
          kind: "WorktreeChanged",
        }),
      );
      // By the next revision the file has been deleted.
      getWorktreeSnapshot.mockResolvedValue({
        ...worktreeSnapshot([]),
        revision: "newer",
      });
      getWorktreeFileDiff.mockRejectedValue(
        Object.assign(new Error("local.ts"), {
          kind: "WorktreeFileUnavailable",
        }),
      );
      open();

      expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);
      expect(activeNavigation().selection).toMatchObject({
        kind: "worktree",
        filePath: "local.ts",
      });
    });

    it("reports when the file is deleted while it is showing", async () => {
      // The real order of events: it is on screen, then the watcher reports a
      // change and every local query is invalidated at once. The open file's
      // read is repeated with the old revision and refused; the snapshot comes
      // back with a new one under which the file no longer exists.
      getWorktreeSnapshot.mockResolvedValueOnce(worktreeSnapshot([local()]));
      getWorktreeFileDiff.mockResolvedValueOnce({
        side: "unstaged",
        revision: "revision",
        file: local(),
      });
      patchNavigation({
        selection: { kind: "worktree", side: "unstaged", filePath: "local.ts" },
      });
      const client = createTestQueryClient();
      renderWithQueryClient(
        <FileDiffView
          repositoryPath="/tmp/repo"
          path="local.ts"
          worktree={{ side: "unstaged" }}
        />,
        client,
      );
      expect(await findLine("const b = 3;")).toBeInstanceOf(HTMLElement);

      getWorktreeSnapshot.mockResolvedValue({
        ...worktreeSnapshot([]),
        revision: "newer",
      });
      getWorktreeFileDiff.mockImplementation((_path, request) =>
        Promise.reject(
          Object.assign(new Error("gone"), {
            kind:
              (request as { expected_revision: string }).expected_revision ===
              "newer"
                ? "WorktreeFileUnavailable"
                : "WorktreeChanged",
          }),
        ),
      );
      await client.invalidateQueries({ queryKey: ["worktree", "/tmp/repo"] });
      await client.invalidateQueries({
        queryKey: ["worktree-file-diff", "/tmp/repo"],
      });

      expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);
      expect(activeNavigation().selection).toMatchObject({
        kind: "worktree",
        filePath: "local.ts",
      });
    });

    it("keeps the selection and shows an unavailable-file error", async () => {
      getWorktreeSnapshot.mockResolvedValue(worktreeSnapshot([local()]));
      getWorktreeFileDiff.mockRejectedValue(
        Object.assign(new Error("local.ts"), {
          kind: "WorktreeFileUnavailable",
        }),
      );
      open();

      expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);
      expect(activeNavigation().selection).toMatchObject({
        kind: "worktree",
        filePath: "local.ts",
      });
    });
  });
});
