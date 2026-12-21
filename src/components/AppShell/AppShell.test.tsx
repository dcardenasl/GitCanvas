import { stashPage } from "../../test/stash";
// @vitest-environment jsdom
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  BranchInfo,
  CommitDiff,
  CommitInfo,
  FileHistoryPage,
  HistoryPage,
} from "../../bindings";
import type * as Bindings from "../../bindings";
import { fileHistoryPage, fileHistoryRow } from "../../test/fileHistory";
import { renderWithQueryClient } from "../../test/test-utils";

const getCommits = vi.fn<() => Promise<HistoryPage>>();
const getCommit = vi.fn<() => Promise<CommitInfo>>();
const getCommitDiff = vi.fn<() => Promise<CommitDiff>>();
const getFileHistory = vi.fn<() => Promise<FileHistoryPage>>();
const getBranches = vi.fn<() => Promise<BranchInfo[]>>();
const getStartupRepository =
  vi.fn<() => Promise<{ path: string; name: string } | null>>();
const getRemoteSetup = vi.fn<() => Promise<unknown>>();
const watchRepository = vi.fn<(request: unknown) => Promise<null>>();
const syncOpenRepositories = vi.fn<(request: unknown) => Promise<null>>();
const openRepository =
  vi.fn<(path: string) => Promise<{ path: string; name: string }>>();

type DragDrop =
  | { type: "enter" | "over"; paths: string[] }
  | { type: "drop"; paths: string[] }
  | { type: "leave" };
let dragDrop: (event: { payload: DragDrop }) => void = () => undefined;
vi.mock("@tauri-apps/api/webview", () => ({
  getCurrentWebview: () => ({
    onDragDropEvent: (handler: typeof dragDrop) => {
      dragDrop = handler;
      return Promise.resolve(() => undefined);
    },
  }),
}));

vi.mock("../../state/releases", () => ({
  useReleaseSource: () => ({
    data: { github: { owner: "example", name: "repo" } },
  }),
  useReleases: () => ({
    data: {
      source: { github: { owner: "example", name: "repo" } },
      capabilities: {
        releases: true,
        remote_tag_detail: true,
        asset_download: true,
        asset_size: true,
        asset_digest: true,
        prerelease_flag: true,
        upcoming_flag: true,
      },
      entries: [],
      truncated: false,
      local_tags_available: true,
      cached_at: null,
      rate_limit_reset: null,
    },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePendingReleaseAction: () => null,
}));
vi.mock("../TagsReleasesPanel/ReleaseDetailView", () => ({
  ReleaseDetailView: ({ releaseId }: { releaseId: string }) => (
    <section aria-label="Release detail">Release {releaseId}</section>
  ),
}));

vi.mock("../../lib/ipc", () => ({
  getStashAnchors: () =>
    Promise.resolve({ revision: "stash-revision", entries: [], unresolved: 0 }),
  getStashes: () => Promise.resolve(stashPage()),
  getStashFingerprint: () => Promise.resolve({ revision: "stash-revision" }),
  getCommits: () => getCommits(),
  getCommit: () => getCommit(),
  getCommitDiff: () => getCommitDiff(),
  getFileHistory: () => getFileHistory(),
  getWorktreeSnapshot: () =>
    Promise.resolve({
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
        files: [],
        total_files: 0,
        next_cursor: null,
        insertions: 0,
        deletions: 0,
      },
    }),
  getWorktreeFingerprint: () => Promise.resolve({ revision: "revision" }),
  getWorktreeFileContent: () => Promise.resolve(null),
  getRepositoryRefs: async () => {
    const branches = await getBranches();
    return {
      branches,
      tags: [],
      head: null,
      head_reference: null,
      roots: branches.flatMap((b) => (b.target === null ? [] : [b.target])),
    };
  },
  getRepositoryWorktrees: () =>
    Promise.resolve({
      repository_id: "/common/repo.git",
      current_root: "/tmp/repo",
      worktrees: [
        {
          name: "repo",
          root: "/tmp/repo",
          is_main: true,
          is_active: true,
          availability: "available",
          head: { kind: "unknown" },
          locked: false,
          lock_reason: null,
        },
      ],
    }),
  getStartupRepository: () => getStartupRepository(),
  hasGithubToken: () => Promise.resolve(false),
  storeGithubToken: () => Promise.resolve(null),
  forgetGithubToken: () => Promise.resolve(null),
  cloneGithubRepository: () => Promise.resolve(null),
  syncOpenRepositories: (request: unknown) => syncOpenRepositories(request),
  setMenuLabels: () => Promise.resolve(null),
  onMenuAction: () => Promise.resolve(() => undefined),
  openRepository: (path: string) => openRepository(path),
  listGithubRepositories: () =>
    Promise.resolve({ repositories: [], truncated: false }),
  onCloneProgress: () => Promise.resolve(() => undefined),
  getFileContent: () => Promise.resolve(null),
  checkoutBranch: () => Promise.resolve(null),
  pullFastForward: () => Promise.resolve(null),
  pushCurrentBranch: () => Promise.resolve(null),
  pushFirst: () => Promise.resolve(null),
  getRemoteSetup: () => getRemoteSetup(),
  watchRepository: (request: unknown) => watchRepository(request),
  unwatchRepository: () => Promise.resolve(null),
  onRepositoryChanged: () => Promise.resolve(() => undefined),
  IpcError: class extends Error {},
}));

vi.mock("../../bindings", async (importOriginal) => {
  const actual = await importOriginal<typeof Bindings>();
  return {
    ...actual,
    commands: {
      ...actual.commands,
      getRemoteSetup: async () => ({
        status: "ok",
        data: await getRemoteSetup(),
      }),
      connectOrigin: vi.fn(() => {
        getRemoteSetup.mockResolvedValue({
          root: "/tmp/repo",
          head: { kind: "Branch", branch: "feature/login", tip: COMMIT.id },
          origin: { kind: "Present", url: "https://example.com/repo.git" },
          offer: {
            kind: "Ready",
            plan: {
              root: "/tmp/repo",
              mode: { kind: "First" },
              branch: "feature/login",
              tip: COMMIT.id,
              remote: "origin",
              target_ref: "refs/heads/feature/login",
              push_url: "https://example.com/repo.git",
            },
          },
        });
        return Promise.resolve({
          status: "ok",
          data: { status: "Connected", url: "https://example.com/repo.git" },
        });
      }),
    },
  };
});

const { AppShell } = await import("./AppShell");
const { useWorkspace } = await import("../../state/workspace");
const { selectFile } = await import("../../state/navigation");
const {
  resetWorkspace,
  openTestProject,
  patchNavigation,
  activeNavigation,
  activeRepository,
  navigationActions,
} = await import("../../test/workspace");

const COMMIT: CommitInfo = {
  id: "a".repeat(40),
  parents: [],
  summary: "feat: something",
  message: "feat: something",
  author_name: "David Cardenas",
  author_email: "david@example.com",
  author_time: "1788815520",
  commit_time: "1788815520",
};

function renderShell() {
  return renderWithQueryClient(<AppShell />);
}

function gridForHistory(): HTMLElement {
  const history = screen.getByRole("main", { name: "Historial" });
  const grid = history.parentElement;
  if (grid === null)
    throw new Error("History must be inside the application grid");
  return grid;
}

function expectGridOrder(
  inspectorName: "Cambios locales" | "Detalle del commit",
) {
  const grid = gridForHistory();
  const slots = Array.from(grid.children);
  expect(slots).toHaveLength(5);
  expect(slots[0]).toBe(
    screen.getByLabelText("Ramas y etiquetas", { selector: "aside" }),
  );
  expect(slots[1]).toBe(
    screen.getByLabelText("Ancho de la barra lateral", {
      selector: '[role="separator"]',
    }),
  );
  expect(slots[2]).toBe(screen.getByRole("main", { name: "Historial" }));
  expect(slots[3]).toBe(
    screen.getByRole("separator", { name: "Ancho del panel de detalle" }),
  );
  expect(slots[4]).toBe(
    screen.getByRole("complementary", { name: inspectorName }),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getRemoteSetup.mockResolvedValue({
    root: "/tmp/repo",
    head: { kind: "Branch", branch: "feature/login", tip: COMMIT.id },
    origin: { kind: "Present", url: "https://example.com/repo.git" },
    offer: {
      kind: "Ready",
      plan: {
        root: "/tmp/repo",
        mode: { kind: "Tracked" },
        branch: "feature/login",
        tip: COMMIT.id,
        remote: "origin",
        target_ref: "refs/heads/feature/login",
        push_url: "https://example.com/repo.git",
      },
    },
  });
  getCommit.mockResolvedValue(COMMIT);
  getCommits.mockResolvedValue({
    commits: [COMMIT],
    next_cursor: null,
    roots: [],
    references: [],
  });
  HTMLDialogElement.prototype.showModal = vi.fn();
  getBranches.mockResolvedValue([]);
  getStartupRepository.mockResolvedValue(null);
  watchRepository.mockResolvedValue(null);
  syncOpenRepositories.mockResolvedValue(null);
  openRepository.mockImplementation((path) =>
    Promise.resolve({ path, name: "repo" }),
  );
  getCommitDiff.mockResolvedValue({
    commit_id: COMMIT.id,
    parent_id: null,
    files: [
      {
        path: "a.txt",
        old_path: null,
        change: "Modified",
        insertions: 1,
        deletions: 0,
        omitted: null,
        patch: "@@ -1 +1 @@\n+a\n",
      },
    ],
    insertions: 1,
    deletions: 0,
    is_merge: false,
  });
  resetWorkspace();
  openTestProject({ path: "/tmp/repo", name: "repo" });
  patchNavigation({
    selection: { kind: "history" },
    expandedFilePath: null,
    revealCommitId: null,
  });
});
afterEach(cleanup);

describe("AppShell layout", () => {
  it("gives release inspection the center and hides the inspector without shifting the grid", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: null },
      releaseView: { releaseId: "release-7" },
    });
    renderShell();

    const main = await screen.findByRole("main", {
      name: "Etiquetas y releases",
    });
    expect(within(main).getByText("Release release-7")).toBeTruthy();
    expect(
      screen.queryByRole("separator", { name: "Ancho del panel de detalle" }),
    ).toBeNull();
    expect(
      screen.queryByRole("searchbox", {
        name: "Buscar en el historial cargado",
      }),
    ).toBeNull();
    const grid = main.parentElement;
    expect(grid?.children).toHaveLength(5);
    expect(grid?.style.getPropertyValue("--inspector-width")).toBe("0px");
    expect(activeNavigation().selection).toEqual({
      kind: "commit",
      commitId: COMMIT.id,
      filePath: null,
    });
  });

  it("keeps the grid children matched to its columns with nothing selected", async () => {
    renderShell();
    await screen.findByRole("complementary", { name: "Cambios locales" });
    expectGridOrder("Cambios locales");
  });

  it("keeps them matched with a commit selected", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: null },
    });
    renderShell();
    await screen.findByRole("complementary", { name: "Detalle del commit" });
    expectGridOrder("Detalle del commit");
  });

  it("keeps them matched while a file is open and the sidebar is collapsed", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: "a.txt" },
    });
    renderShell();
    await screen.findByRole(
      "region",
      { name: "Cambios en a.txt" },
      { timeout: 5000 },
    );
    expectGridOrder("Detalle del commit");

    // The sidebar gave up its width but kept its place; the file view must be
    // in the flexible column, not in the collapsed one.
    const sidebar = screen.getByLabelText("Ramas y etiquetas", {
      selector: "aside",
    });
    expect(sidebar.hasAttribute("hidden")).toBe(true);
  });

  it("collapses the sidebar to zero width rather than unmounting it", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: "a.txt" },
    });
    renderShell();
    await screen.findByRole(
      "region",
      { name: "Cambios en a.txt" },
      { timeout: 5000 },
    );

    const body = gridForHistory();
    expect(body.style.getPropertyValue("--sidebar-width")).toBe("0px");
    expect(body.style.getPropertyValue("--sidebar-divider")).toBe("0px");
  });
});

describe("AppShell file history", () => {
  it("shows a file's history in place of the graph while it is open", async () => {
    getFileHistory.mockResolvedValue(
      fileHistoryPage([fileHistoryRow("b")], null),
    );
    patchNavigation({
      fileHistory: {
        path: "a.txt",
        startCommitId: COMMIT.id,
        selectedCommitId: null,
        stale: false,
        followsHead: false,
      },
    });
    renderShell();

    expect(
      await screen.findByRole("complementary", { name: "Historial de a.txt" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Volver al gráfico" }),
    ).toBeTruthy();
  });
});

describe("AppShell push confirmation", () => {
  it("offers connection from the shell when repository metadata has no origin", async () => {
    getBranches.mockResolvedValue([
      {
        name: "feature/login",
        full_name: "refs/heads/feature/login",
        target: COMMIT.id,
        is_remote: false,
        is_head: true,
        is_symbolic: false,
        upstream: null,
        symbolic_target: null,
      },
    ]);
    getRemoteSetup.mockResolvedValue({
      root: "/tmp/repo",
      head: { kind: "Branch", branch: "feature/login", tip: COMMIT.id },
      origin: { kind: "Absent" },
      offer: { kind: "Blocked", reason: { kind: "NoOrigin" } },
    });
    renderShell();

    expect(
      await screen.findByRole("button", { name: "Conectar remoto" }),
    ).toBeInstanceOf(HTMLElement);
    expect(
      screen.getByRole("button", { name: "Enviar cambios" }),
    ).toHaveProperty("disabled", true);
  });

  it("enables first push only after a successful connection re-read", async () => {
    getBranches.mockResolvedValue([
      {
        name: "feature/login",
        full_name: "refs/heads/feature/login",
        target: COMMIT.id,
        upstream: null,
        symbolic_target: null,
        is_remote: false,
        is_head: true,
        is_symbolic: false,
      },
    ]);
    getRemoteSetup.mockResolvedValue({
      root: "/tmp/repo",
      head: { kind: "Branch", branch: "feature/login", tip: COMMIT.id },
      origin: { kind: "Absent" },
      offer: { kind: "Blocked", reason: { kind: "NoOrigin" } },
    });
    const user = userEvent.setup();
    renderShell();
    const push = await screen.findByRole("button", { name: "Enviar cambios" });
    expect(push).toHaveProperty("disabled", true);
    await user.click(screen.getByRole("button", { name: "Conectar remoto" }));
    await user.type(
      screen.getByRole("textbox", {
        name: /Dirección del remoto/,
        hidden: true,
      }),
      "https://example.com/repo.git",
    );
    await user.click(
      screen.getByRole("button", { name: "Conectar", hidden: true }),
    );
    await waitFor(() => {
      expect(push).toHaveProperty("disabled", false);
    });
  });

  it("does not offer connection when remote metadata cannot be read", async () => {
    getRemoteSetup.mockRejectedValue(new Error("offline"));
    renderShell();
    await waitFor(() => {
      expect(getRemoteSetup).toHaveBeenCalled();
    });
    expect(
      screen.queryByRole("button", { name: "Conectar remoto" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Enviar cambios" }),
    ).toHaveProperty("disabled", true);
  });

  it("keeps push disabled while no branch is checked out", async () => {
    renderShell();

    const push = await screen.findByRole("button", {
      name: "Enviar cambios",
    });
    expect(push).toHaveProperty("disabled", true);
  });
});

describe("AppShell toolbar", () => {
  it("opens the filter panel temporarily and hides it when another diff opens", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: "a.txt" },
      sidebarPinned: false,
    });
    useWorkspace
      .getState()
      .changeReferenceFilters("/tmp/repo", ["refs/heads/old"]);
    renderShell();

    const sidebar = await screen.findByLabelText("Ramas y etiquetas");
    expect(sidebar.hasAttribute("hidden")).toBe(true);
    await userEvent.click(
      await screen.findByRole("button", { name: "Filtros (1)" }),
    );
    expect(sidebar.hasAttribute("hidden")).toBe(false);
    expect(activeNavigation().sidebarPinned).toBe(false);

    act(() => {
      useWorkspace.getState().navigate("/tmp/repo", selectFile("b.txt"));
    });
    expect(sidebar.hasAttribute("hidden")).toBe(true);
    expect(activeNavigation().sidebarPinned).toBe(false);
  });

  it("shows the empty state until a repository is open", async () => {
    resetWorkspace();
    renderShell();

    expect(
      await screen.findByText(/Abre un repositorio para ver su historial/),
    ).toBeInstanceOf(HTMLElement);
    expect(
      screen.getByText(
        "Abre un repositorio para ver su historial de ramas y commits.",
      ),
    ).toBeInstanceOf(HTMLElement);
  });

  it("shows the start screen from the Home tab without closing the project, and returns to it", async () => {
    renderShell();
    await screen.findByRole("button", { name: "Actualizar" });

    await userEvent.click(screen.getByRole("tab", { name: "Inicio" }));

    expect(
      await screen.findByText(/Abre un repositorio para ver su historial/),
    ).toBeInstanceOf(HTMLElement);
    // Nothing that belongs to the project shows while Home does.
    expect(screen.queryByRole("button", { name: "Actualizar" })).toBeNull();
    expect(useWorkspace.getState().tabs).toHaveLength(1);

    await userEvent.click(screen.getByRole("tab", { name: /^repo/ }));
    expect(
      await screen.findByRole("button", { name: "Actualizar" }),
    ).toBeInstanceOf(HTMLElement);
  });

  it("opens the repository named on the command line", async () => {
    resetWorkspace();
    getStartupRepository.mockResolvedValue({ path: "/tmp/cli", name: "cli" });
    renderShell();

    await waitFor(() => {
      expect(activeRepository()).toEqual({
        path: "/tmp/cli",
        name: "cli",
      });
    });
  });

  it("does not let a late command-line lookup replace a user selection", async () => {
    let finishStartup: (
      repository: { path: string; name: string } | null,
    ) => void = () => undefined;
    resetWorkspace();
    getStartupRepository.mockReturnValue(
      new Promise((resolve) => {
        finishStartup = resolve;
      }),
    );
    renderShell();

    openTestProject({ path: "/tmp/manual", name: "manual" });
    await act(async () => {
      finishStartup({ path: "/tmp/cli", name: "cli" });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(activeRepository()).toEqual({
        path: "/tmp/manual",
        name: "manual",
      });
    });
  });

  it("opens the command-line repository next to the tabs already open", async () => {
    getStartupRepository.mockResolvedValue({ path: "/tmp/cli", name: "cli" });
    renderShell();

    await waitFor(() => {
      expect(activeRepository()).toEqual({ path: "/tmp/cli", name: "cli" });
    });
    expect(
      useWorkspace.getState().tabs.map((tab) => tab.repository.path),
    ).toEqual(["/tmp/repo", "/tmp/cli"]);
  });

  it("does not let a tab's own navigation count as the person opening a project", async () => {
    let finishStartup: (value: { path: string; name: string }) => void = () =>
      undefined;
    getStartupRepository.mockReturnValue(
      new Promise((resolve) => {
        finishStartup = resolve;
      }),
    );
    renderShell();

    act(() => {
      navigationActions().selectCommit("a".repeat(40));
    });
    await act(async () => {
      finishStartup({ path: "/tmp/cli", name: "cli" });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(activeRepository()).toEqual({ path: "/tmp/cli", name: "cli" });
    });
  });

  it("keeps an orphaned reveal selected for inspection after history is exhausted", async () => {
    navigationActions().revealCommit("missing-commit");
    renderShell();

    await waitFor(() => {
      expect(activeNavigation().revealCommitId).toBeNull();
    });
    expect(activeNavigation().selection).toEqual({
      kind: "commit",
      commitId: "missing-commit",
      filePath: null,
    });
  });

  it("still opens when the command-line lookup fails", async () => {
    resetWorkspace();
    getStartupRepository.mockRejectedValue(new Error("no argv"));
    renderShell();

    expect(
      await screen.findByText(
        "Abre un repositorio para ver su historial de ramas y commits.",
      ),
    ).toBeInstanceOf(HTMLElement);
  });

  it("titles the window with the repository it shows", async () => {
    renderShell();

    await waitFor(() => {
      expect(document.title).toBe("repo — GitCanvas");
    });
  });

  it("re-reads the repository from disk on demand", async () => {
    renderShell();
    await waitFor(() => {
      expect(getBranches).toHaveBeenCalled();
    });
    const before = getBranches.mock.calls.length;

    await userEvent.click(screen.getByRole("button", { name: "Actualizar" }));

    await waitFor(() => {
      expect(getBranches.mock.calls.length).toBeGreaterThan(before);
    });
  });

  it("swaps the history for the GitHub picker from the open menu, and back", async () => {
    renderShell();

    await userEvent.click(
      await screen.findByRole("button", { name: "Abrir un proyecto" }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Clonar de GitHub…" }),
    );
    expect(await screen.findByText("Conectar con GitHub")).toBeInstanceOf(
      HTMLElement,
    );

    await userEvent.click(screen.getByRole("button", { name: "Volver" }));
    await waitFor(() => {
      expect(screen.queryByText("Conectar con GitHub")).toBeNull();
    });
    expect(useWorkspace.getState().githubOpen).toBe(false);
  });

  it("offers Open and Clone on the start screen when no project is open", async () => {
    resetWorkspace();
    renderShell();

    expect(
      await screen.findByRole("button", { name: "Abrir repositorio" }),
    ).toBeInstanceOf(HTMLElement);
    await userEvent.click(
      screen.getByRole("button", { name: "Clonar de GitHub" }),
    );
    expect(await screen.findByText("Conectar con GitHub")).toBeInstanceOf(
      HTMLElement,
    );
  });

  it("keeps the open buttons out of the toolbar and shows only Home in the tab bar without a project", async () => {
    resetWorkspace();
    const { container } = renderShell();
    await screen.findByText(
      "Abre un repositorio para ver su historial de ramas y commits.",
    );

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Inicio",
    ]);
    expect(container.querySelector(".toolbar .repository-picker")).toBeNull();
    expect(
      container.querySelector(".toolbar")?.textContent ?? "",
    ).not.toContain("GitHub");
  });

  it("says when the watcher is degraded and retries on request", async () => {
    watchRepository.mockRejectedValue(new Error("too many watches"));
    renderShell();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("too many watches");
    const attempts = watchRepository.mock.calls.length;

    watchRepository.mockResolvedValue(null);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => {
      expect(watchRepository.mock.calls.length).toBeGreaterThan(attempts);
    });
    await waitFor(() => {
      expect(screen.queryByText(/too many watches/)).toBeNull();
    });
  });

  it("tells the backend which repository is open", async () => {
    openTestProject({ path: "/tmp/repo", name: "repo" });
    renderShell();

    await waitFor(() => {
      expect(syncOpenRepositories).toHaveBeenCalledWith(
        expect.objectContaining({ paths: ["/tmp/repo"] }),
      );
    });
  });

  it("says when the open repository could not be reported and retries on request", async () => {
    openTestProject({ path: "/tmp/repo", name: "repo" });
    syncOpenRepositories.mockRejectedValueOnce(new Error("registry poisoned"));
    renderShell();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("registry poisoned");
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => {
      expect(screen.queryByText(/registry poisoned/)).toBeNull();
    });
    expect(syncOpenRepositories).toHaveBeenCalledTimes(2);
  });

  it("tells the person the tab limit was reached and lets them dismiss it", async () => {
    openTestProject();
    renderShell();
    act(() => {
      useWorkspace.setState({ notice: { code: "tabLimit", max: 30 } });
    });

    expect(await screen.findByText(/como máximo 30 proyectos/)).toBeInstanceOf(
      HTMLElement,
    );
    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));

    expect(screen.queryByText(/como máximo 30 proyectos/)).toBeNull();
    expect(useWorkspace.getState().notice).toBeNull();
  });

  it("gives each project back the search it was left with", async () => {
    renderShell();
    const search = () =>
      screen.getByRole<HTMLInputElement>("searchbox", {
        name: "Buscar en el historial cargado",
      });
    await userEvent.type(search(), "feat");
    expect(search().value).toBe("feat");

    act(() => {
      openTestProject({ path: "/tmp/other", name: "other" });
    });
    expect(search().value).toBe("");

    act(() => {
      useWorkspace.getState().activate("/tmp/repo");
    });
    expect(search().value).toBe("feat");
  });

  it("tells the person when a project's path could not be copied", async () => {
    openTestProject();
    renderShell();
    act(() => {
      useWorkspace
        .getState()
        .notify({ code: "pathCopyFailed", path: "/tmp/repo" });
    });

    expect(
      await screen.findByText(/No se pudo copiar \/tmp\/repo al portapapeles/),
    ).toBeInstanceOf(HTMLElement);
  });

  describe("dropping folders on the window", () => {
    it("says where a dragged folder would land, and stops when it leaves", async () => {
      renderShell();
      await screen.findByRole("tablist");

      act(() => {
        dragDrop({ payload: { type: "enter", paths: ["/tmp/other"] } });
      });
      expect(
        await screen.findByText(
          "Suelta una carpeta para abrirla como proyecto",
        ),
      ).toBeInstanceOf(HTMLElement);

      act(() => {
        dragDrop({ payload: { type: "leave" } });
      });
      expect(
        screen.queryByText("Suelta una carpeta para abrirla como proyecto"),
      ).toBeNull();
    });

    it("opens each dropped folder as a project, through the backend", async () => {
      renderShell();
      await screen.findByRole("tablist");

      act(() => {
        dragDrop({
          payload: { type: "drop", paths: ["/tmp/one", "/tmp/two"] },
        });
      });

      await waitFor(() => {
        expect(
          useWorkspace.getState().tabs.map((tab) => tab.repository.path),
        ).toEqual(["/tmp/repo", "/tmp/one", "/tmp/two"]);
      });
      expect(activeRepository()?.path).toBe("/tmp/two");
      expect(
        screen.queryByText("Suelta una carpeta para abrirla como proyecto"),
      ).toBeNull();
    });

    it("works from the start screen too", async () => {
      resetWorkspace();
      renderShell();
      await screen.findByText(
        "Abre un repositorio para ver su historial de ramas y commits.",
      );

      act(() => {
        dragDrop({ payload: { type: "drop", paths: ["/tmp/one"] } });
      });

      await waitFor(() => {
        expect(activeRepository()?.path).toBe("/tmp/one");
      });
    });

    it("reports a dropped path the backend refuses, without opening it", async () => {
      renderShell();
      await screen.findByRole("tablist");
      openRepository.mockRejectedValueOnce(new Error("not a repository"));

      act(() => {
        dragDrop({ payload: { type: "drop", paths: ["/tmp/plain.txt"] } });
      });

      expect((await screen.findByRole("alert")).textContent).toContain(
        "not a repository",
      );
      expect(useWorkspace.getState().tabs).toHaveLength(1);
    });
  });

  it("offers to pin the branch list while a file is open", async () => {
    patchNavigation({
      selection: { kind: "commit", commitId: COMMIT.id, filePath: "a.txt" },
    });
    renderShell();

    const pin = await screen.findByRole("button", { name: "Ramas" });
    expect(pin.getAttribute("aria-pressed")).toBe("false");
    const sidebar = screen.getByLabelText("Ramas y etiquetas", {
      selector: "aside",
    });
    expect(sidebar.hasAttribute("hidden")).toBe(true);

    await userEvent.click(pin);

    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(sidebar.hasAttribute("hidden")).toBe(false);
  });
});

it("restores a selected commit outside loaded history without fetching another page", async () => {
  const remembered = {
    ...COMMIT,
    id: "b".repeat(40),
    summary: "remembered outside page",
  };
  getCommit.mockResolvedValue(remembered);
  patchNavigation({
    selection: { kind: "commit", commitId: remembered.id, filePath: null },
  });
  renderShell();
  const panel = await screen.findByRole("complementary", {
    name: "Detalle del commit",
  });
  expect(within(panel).getByText("remembered outside page")).toBeInstanceOf(
    HTMLElement,
  );
  expect(getCommit).toHaveBeenCalledTimes(1);
  expect(getCommits).toHaveBeenCalledTimes(1);
});

it("does not let a late startup argument replace a tab the person activated", async () => {
  let finish: ((value: { path: string; name: string }) => void) | undefined;
  getStartupRepository.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  openTestProject({ path: "/tmp/other", name: "other" });
  renderShell();
  await userEvent.click(screen.getByRole("tab", { name: "repo" }));
  await act(async () => {
    finish?.({ path: "/tmp/cli", name: "cli" });
    await Promise.resolve();
  });
  expect(activeRepository()?.path).toBe("/tmp/repo");
  expect(useWorkspace.getState().tabs).toHaveLength(2);
});

it("places the new repository action in Home actions rather than inside ProjectLibrary", () => {
  useWorkspace.setState({ tabs: [], activeRoot: null, homeOpen: true });
  const { container } = renderShell();
  const actions = container.querySelector(".app-shell__empty-actions");
  const library = container.querySelector(".project-library");
  expect(actions).not.toBeNull();
  expect(library).not.toBeNull();
  expect(
    within(actions as HTMLElement).getByRole("button", {
      name: "Nuevo repositorio",
    }),
  ).toBeInstanceOf(HTMLElement);
  expect(
    within(library as HTMLElement).queryByRole("button", {
      name: "Nuevo repositorio",
    }),
  ).toBeNull();
});

it("offers New repository in the TabBar open menu while a project is open", async () => {
  renderShell();
  await userEvent.click(
    screen.getByRole("button", { name: "Abrir un proyecto" }),
  );
  expect(
    screen.getByRole("menuitem", { name: "Nuevo repositorio…" }),
  ).toBeInstanceOf(HTMLElement);
});
