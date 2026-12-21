import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Every application IPC adapter, recorded by command name so the wrapper
 * layer can be checked without a running application.
 */
const calls: { command: string; args: unknown[] }[] = [];
let outcome:
  { status: "ok"; data: unknown } | { status: "error"; error: unknown } = {
  status: "ok",
  data: null,
};

const commands = new Proxy(
  {},
  {
    get:
      (_target, command: string) =>
      (...args: unknown[]) => {
        calls.push({ command, args });
        return Promise.resolve(outcome);
      },
  },
);

const listen = vi.fn<(...args: unknown[]) => Promise<() => void>>();
vi.mock("../../bindings", () => ({
  commands,
  events: {
    cloneProgressEvent: { listen: (...args: unknown[]) => listen(...args) },
    repositoryChangedEvent: { listen: (...args: unknown[]) => listen(...args) },
    menuActionEvent: { listen: (...args: unknown[]) => listen(...args) },
  },
}));

const ipc = await import("./index");

beforeEach(() => {
  calls.length = 0;
  outcome = { status: "ok", data: null };
  listen.mockReset();
});

const PATH = "/tmp/repo";

/** Each wrapper, how to call it, and the command it must forward to. */
const FORWARDS: [string, () => Promise<unknown>, string, unknown[]][] = [
  ["openRepository", () => ipc.openRepository(PATH), "openRepository", [PATH]],
  [
    "getStartupRepository",
    () => ipc.getStartupRepository(),
    "getStartupRepository",
    [],
  ],
  [
    "getCommits",
    () =>
      ipc.getCommits(PATH, {
        limit: 5,
        cursor: null,
        roots: null,
        references: null,
      }),
    "getCommits",
    [PATH, { limit: 5, cursor: null, roots: null, references: null }],
  ],
  [
    "getRepositoryRefs",
    () => ipc.getRepositoryRefs(PATH),
    "getRepositoryRefs",
    [PATH],
  ],
  [
    "getCommitDiff",
    () =>
      ipc.getCommitDiff(PATH, {
        commit_id: "a",
        file_path: null,
        expand_path: null,
      }),
    "getCommitDiff",
    [PATH, { commit_id: "a", file_path: null, expand_path: null }],
  ],
  [
    "getFileHistory",
    () =>
      ipc.getFileHistory(PATH, {
        path: "f.txt",
        start: "a",
        limit: 50,
        cursor: null,
        focus_commit: null,
      }),
    "getFileHistory",
    [
      PATH,
      {
        path: "f.txt",
        start: "a",
        limit: 50,
        cursor: null,
        focus_commit: null,
      },
    ],
  ],
  [
    "getCommitTreePage",
    () =>
      ipc.getCommitTreePage(PATH, {
        commit_id: "a",
        directory_path: null,
        offset: 0,
      }),
    "getCommitTreePage",
    [PATH, { commit_id: "a", directory_path: null, offset: 0 }],
  ],
  [
    "storeGithubToken",
    () => ipc.storeGithubToken("t"),
    "storeGithubToken",
    ["t"],
  ],
  ["hasGithubToken", () => ipc.hasGithubToken(), "hasGithubToken", []],
  ["forgetGithubToken", () => ipc.forgetGithubToken(), "forgetGithubToken", []],
  [
    "storeGitlabToken",
    () => ipc.storeGitlabToken("t"),
    "storeGitlabToken",
    ["t"],
  ],
  ["hasGitlabToken", () => ipc.hasGitlabToken(), "hasGitlabToken", []],
  ["forgetGitlabToken", () => ipc.forgetGitlabToken(), "forgetGitlabToken", []],
  [
    "listGithubRepositories",
    () => ipc.listGithubRepositories(),
    "listGithubRepositories",
    [],
  ],
  [
    "cloneGithubRepository",
    () => ipc.cloneGithubRepository("o/r"),
    "cloneGithubRepository",
    ["o/r"],
  ],
  [
    "openExternalUrl",
    () => ipc.openExternalUrl("https://github.com/example/project"),
    "openExternalUrl",
    ["https://github.com/example/project"],
  ],
  [
    "setMenuLabels",
    () =>
      ipc.setMenuLabels({
        about: "a",
        hide: "h",
        hide_others: "ho",
        show_all: "sa",
        quit: "q",
        file: "f",
        open_folder: "of",
        close_tab: "ct",
        reopen_tab: "rt",
        edit: "e",
        undo: "u",
        redo: "r",
        cut: "c",
        copy: "cp",
        paste: "p",
        select_all: "sl",
        window: "w",
        minimize: "m",
        zoom: "z",
      }),
    "setMenuLabels",
    [expect.objectContaining({ file: "f", close_tab: "ct" })],
  ],
  [
    "acknowledgeShutdown",
    () => ipc.acknowledgeShutdown(),
    "acknowledgeShutdown",
    [],
  ],
  [
    "getWorkspaceLimits",
    () => ipc.getWorkspaceLimits(),
    "getWorkspaceLimits",
    [],
  ],
  [
    "syncOpenRepositories",
    () => ipc.syncOpenRepositories({ revision: 1, paths: [PATH] }),
    "syncOpenRepositories",
    [{ revision: 1, paths: [PATH] }],
  ],
  [
    "checkoutBranch",
    () => ipc.checkoutBranch(PATH, "dev", false),
    "checkoutBranch",
    [PATH, "dev", false],
  ],
  [
    "pullFastForward",
    () => ipc.pullFastForward(PATH),
    "pullFastForward",
    [PATH],
  ],
  [
    "pushCurrentBranch",
    () =>
      ipc.pushCurrentBranch(PATH, {
        root: PATH,
        mode: { kind: "Tracked" },
        branch: "main",
        tip: "a".repeat(40),
        remote: "origin",
        target_ref: "refs/heads/main",
        push_url: "https://example.com/r.git",
      }),
    "pushCurrentBranch",
    [
      PATH,
      {
        root: PATH,
        mode: { kind: "Tracked" },
        branch: "main",
        tip: "a".repeat(40),
        remote: "origin",
        target_ref: "refs/heads/main",
        push_url: "https://example.com/r.git",
      },
    ],
  ],
  [
    "pushFirst",
    () =>
      ipc.pushFirst(PATH, {
        root: PATH,
        mode: { kind: "First" },
        branch: "main",
        tip: "a".repeat(40),
        remote: "origin",
        target_ref: "refs/heads/main",
        push_url: "https://example.com/r.git",
      }),
    "pushFirst",
    [
      PATH,
      {
        root: PATH,
        mode: { kind: "First" },
        branch: "main",
        tip: "a".repeat(40),
        remote: "origin",
        target_ref: "refs/heads/main",
        push_url: "https://example.com/r.git",
      },
    ],
  ],
  [
    "getFileContent",
    () =>
      ipc.getFileContent(PATH, { commit_id: "a", path: "f", expand: false }),
    "getFileContent",
    [PATH, { commit_id: "a", path: "f", expand: false }],
  ],
  [
    "getCommitImage",
    () =>
      ipc.getCommitImage(PATH, {
        commit_id: "a",
        path: "logo.png",
        previous_path: null,
        version: "saved",
        expand: false,
      }),
    "getCommitImage",
    [
      PATH,
      {
        commit_id: "a",
        path: "logo.png",
        previous_path: null,
        version: "saved",
        expand: false,
      },
    ],
  ],
  [
    "getWorktreeSnapshot",
    () =>
      ipc.getWorktreeSnapshot(PATH, {
        staged_cursor: null,
        unstaged_cursor: null,
        limit: null,
        expected_revision: null,
      }),
    "getWorktreeSnapshot",
    [
      PATH,
      {
        staged_cursor: null,
        unstaged_cursor: null,
        limit: null,
        expected_revision: null,
      },
    ],
  ],
  [
    "getWorktreeFileDiff",
    () =>
      ipc.getWorktreeFileDiff(PATH, {
        side: "staged",
        path: "f",
        expected_revision: null,
        expand: false,
      }),
    "getWorktreeFileDiff",
    [
      PATH,
      { side: "staged", path: "f", expected_revision: null, expand: false },
    ],
  ],
  [
    "getWorktreeFileContent",
    () =>
      ipc.getWorktreeFileContent(PATH, {
        side: "unstaged",
        path: "f",
        version: "previous",
        previous_path: "old-f",
        expected_revision: null,
        expand: true,
      }),
    "getWorktreeFileContent",
    [
      PATH,
      {
        side: "unstaged",
        path: "f",
        version: "previous",
        previous_path: "old-f",
        expected_revision: null,
        expand: true,
      },
    ],
  ],
  [
    "getWorktreeImage",
    () =>
      ipc.getWorktreeImage(PATH, {
        side: "staged",
        path: "logo.png",
        previous_path: null,
        version: "previous",
        expected_revision: "r1",
        expand: false,
      }),
    "getWorktreeImage",
    [
      PATH,
      {
        side: "staged",
        path: "logo.png",
        previous_path: null,
        version: "previous",
        expected_revision: "r1",
        expand: false,
      },
    ],
  ],
  [
    "getWorktreeFingerprint",
    () => ipc.getWorktreeFingerprint(PATH),
    "getWorktreeFingerprint",
    [PATH],
  ],
  [
    "watchRepository",
    () => ipc.watchRepository({ path: PATH, generation: 3 }),
    "watchRepository",
    [{ path: PATH, generation: 3 }],
  ],
  [
    "unwatchRepository",
    () => ipc.unwatchRepository(3),
    "unwatchRepository",
    [3],
  ],
  [
    "getStashes",
    () =>
      ipc.getStashes(PATH, {
        limit: null,
        cursor: null,
        search: null,
        selected_stash_id: null,
      }),
    "getStashes",
    [
      PATH,
      { limit: null, cursor: null, search: null, selected_stash_id: null },
    ],
  ],
  [
    "getStashAnchors",
    () => ipc.getStashAnchors(PATH),
    "getStashAnchors",
    [PATH],
  ],
  [
    "getStashFiles",
    () =>
      ipc.getStashFiles(PATH, {
        stash_id: "a",
        mode: "all",
        limit: null,
        cursor: null,
      }),
    "getStashFiles",
    [PATH, { stash_id: "a", mode: "all", limit: null, cursor: null }],
  ],
  [
    "getStashFileDiff",
    () =>
      ipc.getStashFileDiff(PATH, {
        file: { stash_id: "a", mode: "all", file_key: "key" },
        expand: false,
      }),
    "getStashFileDiff",
    [
      PATH,
      { file: { stash_id: "a", mode: "all", file_key: "key" }, expand: false },
    ],
  ],
  [
    "getStashFileContent",
    () =>
      ipc.getStashFileContent(PATH, {
        file: { stash_id: "a", mode: "all", file_key: "key" },
        side: "saved",
        expand: false,
      }),
    "getStashFileContent",
    [
      PATH,
      {
        file: { stash_id: "a", mode: "all", file_key: "key" },
        side: "saved",
        expand: false,
      },
    ],
  ],
  [
    "getStashImage",
    () =>
      ipc.getStashImage(PATH, {
        file: { stash_id: "a", mode: "all", file_key: "key" },
        version: "saved",
        expand: false,
      }),
    "getStashImage",
    [
      PATH,
      {
        file: { stash_id: "a", mode: "all", file_key: "key" },
        version: "saved",
        expand: false,
      },
    ],
  ],
  [
    "getStashFingerprint",
    () => ipc.getStashFingerprint(PATH),
    "getStashFingerprint",
    [PATH],
  ],
];

describe("the typed IPC boundary", () => {
  it.each(FORWARDS)(
    "%s forwards its arguments and unwraps the result",
    async (_name, call, command, args) => {
      outcome = { status: "ok", data: { answer: 42 } };

      await expect(call()).resolves.toEqual({ answer: 42 });

      expect(calls).toEqual([{ command, args }]);
    },
  );

  it("turns a backend error into an IpcError that keeps its kind", async () => {
    outcome = {
      status: "error",
      error: { kind: "InvalidRepository", message: "not a repository" },
    };

    const failure = await ipc
      .openRepository(PATH)
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ipc.IpcError);
    expect((failure as InstanceType<typeof ipc.IpcError>).kind).toBe(
      "InvalidRepository",
    );
    expect((failure as Error).message).toBe("not a repository");
  });

  it("subscribes to events through the generated listeners", () => {
    void ipc.onCloneProgress(() => undefined);
    void ipc.onRepositoryChanged(() => undefined);
    void ipc.onMenuAction(() => undefined);

    expect(listen).toHaveBeenCalledTimes(3);
  });
});
