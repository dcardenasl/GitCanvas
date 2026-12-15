// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  CommitDiff,
  RepositoryRefsSnapshot,
  WorktreeDiffPage,
  WorktreeSnapshot,
} from "../../bindings";
import { fileHistoryPage, fileHistoryRow } from "../../test/fileHistory";
import { createIpcMocks, renderWithQueryClient } from "../../test/test-utils";
import type { HistoryData } from "../../state/history";

const mockIpc = createIpcMocks([
  "getFileHistory",
  "getRepositoryRefs",
  "getWorktreeSnapshot",
  "getCommitDiff",
  "getFileContent",
] as const);
const {
  getFileHistory,
  getRepositoryRefs,
  getWorktreeSnapshot,
  getCommitDiff,
  getFileContent,
} = mockIpc;

vi.mock("../../lib/ipc", () => mockIpc);

const { FileHistoryDiff, FileHistorySidebar } = await import("./index");
const { resetWorkspace, openTestProject, patchNavigation, activeNavigation } =
  await import("../../test/workspace");

const START = "a".repeat(40);
const NEW_HEAD = "e".repeat(40);
const ROOT = "/tmp/repo";

/** The graph as the shell hands it over: only the commits it has loaded. */
function graph(listed: string[]): HistoryData {
  const commits = listed.map((id) => fileHistoryRow(id).commit);
  return {
    commits,
    commitIndexById: new Map(
      commits.map((commit, index) => [commit.id, index]),
    ),
    rows: [],
    maxLanes: 0,
    hasNextPage: false,
    isFetchingNextPage: false,
    isLoading: false,
    error: null,
    fetchNextPage: () => undefined,
  };
}

function refs(head: string | null): RepositoryRefsSnapshot {
  return {
    branches: [],
    tags: [],
    head,
    head_reference: null,
    roots: [],
  };
}

/** A worktree page listing the given unstaged paths, shaped as the engine returns it. */
function unstaged(paths: string[]): WorktreeDiffPage {
  const files = paths.map((path) => ({
    path,
    old_path: null,
    change: "Modified" as const,
    insertions: 1,
    deletions: 0,
    omitted: null,
  }));
  return {
    side: "unstaged",
    revision: "revision",
    files,
    total_files: files.length,
    next_cursor: null,
    insertions: files.length,
    deletions: 0,
  };
}

function snapshot(unstagedPaths: string[]): WorktreeSnapshot {
  return {
    revision: "revision",
    staged: { ...unstaged([]), side: "staged" },
    unstaged: unstaged(unstagedPaths),
  };
}

function openHistory(
  overrides: Partial<{
    path: string;
    startCommitId: string;
    followsHead: boolean;
    selectedCommitId: string | null;
    stale: boolean;
  }> = {},
): void {
  patchNavigation({
    fileHistory: {
      path: "src/app.ts",
      startCommitId: START,
      selectedCommitId: null,
      stale: false,
      followsHead: false,
      ...overrides,
    },
  });
}

/** The commit list and the diff centre, side by side as the shell lays them out. */
function renderView(history: HistoryData) {
  return renderWithQueryClient(
    <>
      <FileHistorySidebar />
      <FileHistoryDiff history={history} />
    </>,
  );
}

afterEach(cleanup);

beforeEach(() => {
  resetWorkspace();
  openTestProject({ path: ROOT, name: "repo" });
  getFileHistory.mockReset();
  getRepositoryRefs.mockReset();
  getWorktreeSnapshot.mockReset();
  getCommitDiff.mockReset();
  getFileContent.mockReset();
  getRepositoryRefs.mockResolvedValue(refs(START));
  getWorktreeSnapshot.mockResolvedValue(snapshot([]));
  getCommitDiff.mockResolvedValue({
    commit_id: START,
    parent_id: null,
    files: [],
    insertions: 0,
    deletions: 0,
    is_merge: false,
  } satisfies CommitDiff);
});

describe("file history view", () => {
  it("lists each commit with what it says about the file", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage(
        [
          fileHistoryRow("b", {
            change: "added",
            renamed_from: "src/old.ts",
          }),
          fileHistoryRow("c", {
            is_merge: true,
            lineage: "rename_limit",
          }),
        ],
        null,
      ),
    );
    openHistory();
    renderView(graph(["b", "c"]));

    const list = await screen.findByRole("list", {
      name: "Commits que cambiaron src/app.ts",
    });
    expect(list.querySelectorAll(".file-history__row")).toHaveLength(2);
    expect(screen.getByText("Renombrado desde src/old.ts")).toBeTruthy();
    expect(
      screen.getByText("Fusión: comparada con su primer padre"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "El seguimiento de renombrados se detuvo aquí: se alcanzó el límite de renombrados.",
      ),
    ).toBeTruthy();
  });

  it("shows a picked commit's change and jumps to it in the graph when it is listed there", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b"), fileHistoryRow("c")], null),
    );
    openHistory();
    const { container } = renderView(graph(["b", "c"]));

    await userEvent.click(
      await screen.findByRole("button", { name: /change b/ }),
    );
    expect(activeNavigation().fileHistory?.selectedCommitId).toBe(
      "b".repeat(40),
    );
    expect(container.querySelector(".file-history-diff")).not.toBeNull();

    await userEvent.click(
      await screen.findByRole("button", { name: "Mostrar en el gráfico" }),
    );
    expect(activeNavigation().fileHistory).toBeNull();
    expect(activeNavigation().selection).toEqual({
      kind: "commit",
      commitId: "b".repeat(40),
      filePath: null,
    });
    expect(activeNavigation().revealCommitId).toBe("b".repeat(40));
  });

  it("explains that a picked commit outside the graph scope cannot be shown there", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    openHistory({ selectedCommitId: "b".repeat(40) });
    renderView(graph([]));

    expect(
      await screen.findByText(
        "Este commit está fuera del alcance actual del gráfico, así que no se puede mostrar allí.",
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Mostrar en el gráfico" }),
    ).toBeNull();
  });

  it("moves focus between commits with the arrow, Home and End keys", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage(
        [fileHistoryRow("b"), fileHistoryRow("c"), fileHistoryRow("d")],
        null,
      ),
    );
    openHistory();
    renderView(graph(["b", "c", "d"]));

    const list = await screen.findByRole("list", {
      name: "Commits que cambiaron src/app.ts",
    });
    const rows = list.querySelectorAll<HTMLButtonElement>(".file-history__row");
    rows[0]?.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toContain("change c");
    await userEvent.keyboard("{End}");
    expect(document.activeElement?.textContent).toContain("change d");
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toContain("change d");
    await userEvent.keyboard("{Home}");
    expect(document.activeElement?.textContent).toContain("change b");
  });

  it("shows the newest commit's change when nothing is picked", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b"), fileHistoryRow("c")], null),
    );
    openHistory();
    const { container } = renderView(graph(["b", "c"]));

    await screen.findByRole("button", { name: /change b/ });
    expect(container.querySelector(".file-history-diff")).not.toBeNull();
    expect(activeNavigation().fileHistory?.selectedCommitId).toBeNull();
  });

  it("closes the history with Escape, and leaves an open menu to close first", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    openHistory();
    renderView(graph(["b"]));
    await screen.findByRole("button", { name: /change b/ });

    fireEvent.keyDown(window, { key: "Escape" });
    expect(activeNavigation().fileHistory).toBeNull();
  });

  it("goes back to the graph with a single action", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    openHistory();
    renderView(graph(["b"]));
    await screen.findByRole("button", { name: "Mostrar en el gráfico" });

    await userEvent.click(
      await screen.findByRole("button", { name: "Volver al gráfico" }),
    );
    expect(activeNavigation().fileHistory).toBeNull();
  });

  it("keeps the return action in the file header even when history has no rows", async () => {
    getFileHistory.mockResolvedValue(fileHistoryPage([], null));
    const selection = {
      kind: "commit" as const,
      commitId: START,
      filePath: "src/app.ts",
    };
    patchNavigation({ selection });
    openHistory();
    const { container } = renderView(graph([]));

    const back = await screen.findByRole("button", {
      name: "Volver al archivo",
    });
    expect(back.closest(".file-diff__head")).not.toBeNull();
    expect(container.querySelector(".file-history header button")).toBeNull();
    await userEvent.click(back);
    expect(activeNavigation().fileHistory).toBeNull();
    expect(activeNavigation().selection).toEqual(selection);
  });

  it("offers a refresh when HEAD moved, and restarts from the new HEAD", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    getRepositoryRefs.mockResolvedValue(refs(NEW_HEAD));
    openHistory({ followsHead: true });
    renderView(graph(["b"]));

    await userEvent.click(
      await screen.findByRole("button", { name: "Actualizar" }),
    );
    expect(activeNavigation().fileHistory).toEqual({
      path: "src/app.ts",
      startCommitId: NEW_HEAD,
      selectedCommitId: null,
      stale: false,
      followsHead: true,
    });
  });

  it("loads the next page only when the engine stopped at a work limit", async () => {
    getFileHistory
      .mockResolvedValueOnce(
        fileHistoryPage([fileHistoryRow("b")], "cursor-1", {
          truncation: "work_limit",
        }),
      )
      .mockResolvedValueOnce(fileHistoryPage([fileHistoryRow("c")], null));
    openHistory();
    renderView(graph(["b", "c"]));

    expect(
      await screen.findByText(
        "El historial se detuvo al alcanzar un límite de trabajo. Carga más para continuar.",
      ),
    ).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    expect(getFileHistory).toHaveBeenLastCalledWith(
      ROOT,
      expect.objectContaining({ cursor: "cursor-1" }),
    );
  });

  it("historial_de_markdown_conserva_el_orden_de_controles", async () => {
    const path = "docs/guia.md";
    const id = "b".repeat(40);
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b", { path_at_commit: path })], null),
    );
    getCommitDiff.mockResolvedValue({
      commit_id: id,
      parent_id: null,
      files: [
        {
          path,
          old_path: null,
          change: "Modified",
          insertions: 1,
          deletions: 1,
          omitted: null,
          hunks: [],
        },
      ],
      insertions: 1,
      deletions: 1,
      is_merge: false,
    } as unknown as CommitDiff);
    getFileContent.mockResolvedValue({
      path,
      commit_id: id,
      lines: 1,
      bytes: "14",
      omitted: null,
      text: "# Guía revisada",
    });
    patchNavigation({
      selection: { kind: "commit", commitId: START, filePath: path },
    });
    openHistory({ path });
    const { container } = renderView(graph(["b"]));

    await screen.findByRole("heading", { name: "Guía revisada" });
    const header = container.querySelector(".file-diff__head");
    if (header === null) throw new Error("File header is missing");
    const names = [...header.querySelectorAll("button")].map((button) =>
      button.textContent.trim(),
    );
    expect(names).toEqual([
      "Volver al archivo",
      "Cambios",
      "Vista previa",
      "Archivo completo",
      "Mostrar en el gráfico",
    ]);
  });

  it("opens the local changes of the file when it has any", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    getWorktreeSnapshot.mockResolvedValue(snapshot(["src/app.ts"]));
    openHistory();
    renderView(graph(["b"]));

    await userEvent.click(
      await screen.findByRole("button", { name: "Cambios locales" }),
    );
    expect(activeNavigation().fileHistory).toBeNull();
    expect(activeNavigation().selection).toEqual({
      kind: "worktree",
      side: "unstaged",
      filePath: "src/app.ts",
    });
  });
});
