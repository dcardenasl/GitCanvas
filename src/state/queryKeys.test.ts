import type { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { createTestQueryClient } from "../test/test-utils";
import { invalidateLive, queryKeys, removeProjectQueries } from "./queryKeys";

const PATH = "/repo";
const OTHER_PATH = "/other";
const SNAPSHOT_REQUEST = {
  staged_cursor: "next-staged",
  unstaged_cursor: "next-unstaged",
  limit: 50,
  expected_revision: "revision",
};
const FILE_DIFF_REQUEST = {
  side: "unstaged" as const,
  path: "src/main.ts",
  expected_revision: "revision",
  expand: false,
};

function makeClient(): QueryClient {
  return createTestQueryClient();
}

function seedLiveQueries(client: QueryClient): void {
  const keys = [
    queryKeys.history(PATH),
    queryKeys.refs(PATH),
    queryKeys.repositoryWorktrees(PATH),
    queryKeys.remoteSetup(PATH),
    queryKeys.worktree(PATH, SNAPSHOT_REQUEST),
    queryKeys.worktreeFileDiff(PATH, FILE_DIFF_REQUEST),
    queryKeys.worktreeFingerprint(PATH),
  ];
  for (const key of keys) client.setQueryData(key, { seeded: true });
}

describe("queryKeys and invalidateLive", () => {
  it("scopes image bytes by root, source, version, expansion and revision", () => {
    const client = makeClient();
    const key = queryKeys.image(
      PATH,
      "worktree:staged",
      "logo.png",
      "saved",
      false,
      "r1",
    );
    const remoteSetup = queryKeys.remoteSetup(PATH);
    const other = queryKeys.image(
      OTHER_PATH,
      "worktree:staged",
      "logo.png",
      "saved",
      false,
      "r1",
    );
    client.setQueryData(key, { payload: "repo" });
    client.setQueryData(remoteSetup, { payload: "setup" });
    client.setQueryData(other, { payload: "other" });
    expect(key[1]).toBe(PATH);
    removeProjectQueries(client, PATH);
    expect(client.getQueryData(key)).toBeUndefined();
    expect(client.getQueryData(remoteSetup)).toBeUndefined();
    expect(client.getQueryData(other)).toEqual({ payload: "other" });
    client.clear();
  });

  it("invalidates metadata queries without touching worktree or immutable data", async () => {
    const client = makeClient();
    seedLiveQueries(client);
    const immutableDiff = queryKeys.commitDiff(PATH, "commit", null, null);
    const otherRepository = queryKeys.history(OTHER_PATH);
    const otherRemoteSetup = queryKeys.remoteSetup(OTHER_PATH);
    client.setQueryData(immutableDiff, { seeded: true });
    client.setQueryData(otherRepository, { seeded: true });
    client.setQueryData(otherRemoteSetup, { seeded: true });

    await invalidateLive(client, PATH, "metadata");

    expect(client.getQueryState(queryKeys.history(PATH))?.isInvalidated).toBe(
      true,
    );
    expect(client.getQueryState(queryKeys.refs(PATH))?.isInvalidated).toBe(
      true,
    );
    expect(
      client.getQueryState(queryKeys.repositoryWorktrees(PATH))?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.remoteSetup(PATH))?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.worktree(PATH, SNAPSHOT_REQUEST))
        ?.isInvalidated,
    ).toBe(false);
    expect(client.getQueryState(immutableDiff)?.isInvalidated).toBe(false);
    expect(client.getQueryState(otherRepository)?.isInvalidated).toBe(false);
    expect(client.getQueryState(otherRemoteSetup)?.isInvalidated).toBe(false);
    client.clear();
  });

  it("refreshes only the history tip page and leaves continuation to demand", async () => {
    const client = makeClient();
    const pages = [
      { number: 1, commits: [], next_cursor: "cursor-1", roots: ["root"] },
      { number: 2, commits: [], next_cursor: "cursor-2", roots: ["root"] },
      { number: 3, commits: [], next_cursor: null, roots: ["root"] },
    ];
    const pageParams = [
      { cursor: null, roots: null },
      { cursor: "cursor-1", roots: ["root"] },
      { cursor: "cursor-2", roots: ["root"] },
    ];
    client.setQueryData(queryKeys.history(PATH), { pages, pageParams });

    await invalidateLive(client, PATH, "metadata");

    expect(
      client.getQueryData<{
        pages: typeof pages;
        pageParams: typeof pageParams;
      }>(queryKeys.history(PATH)),
    ).toEqual({ pages: [pages[0]], pageParams: [pageParams[0]] });
    client.clear();
  });

  it("invalidates every live family for one repository while preserving scope", async () => {
    const client = makeClient();
    seedLiveQueries(client);
    const immutableDiff = queryKeys.commitDiff(PATH, "commit", null, null);
    client.setQueryData(immutableDiff, { seeded: true });

    await invalidateLive(client, PATH);

    for (const key of [
      queryKeys.history(PATH),
      queryKeys.refs(PATH),
      queryKeys.remoteSetup(PATH),
      queryKeys.worktree(PATH, SNAPSHOT_REQUEST),
      queryKeys.worktreeFileDiff(PATH, FILE_DIFF_REQUEST),
      queryKeys.worktreeFingerprint(PATH),
    ]) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }
    expect(client.getQueryState(immutableDiff)?.isInvalidated).toBe(false);
    client.clear();
  });

  it("invalidates worktree reads without staling repository metadata", async () => {
    const client = makeClient();
    seedLiveQueries(client);

    await invalidateLive(client, PATH, "worktree");

    expect(client.getQueryState(queryKeys.history(PATH))?.isInvalidated).toBe(
      false,
    );
    expect(
      client.getQueryState(queryKeys.remoteSetup(PATH))?.isInvalidated,
    ).toBe(false);
    expect(client.getQueryState(queryKeys.refs(PATH))?.isInvalidated).toBe(
      false,
    );
    expect(
      client.getQueryState(queryKeys.worktree(PATH, SNAPSHOT_REQUEST))
        ?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.worktreeFileDiff(PATH, FILE_DIFF_REQUEST))
        ?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.worktreeFingerprint(PATH))?.isInvalidated,
    ).toBe(true);
    client.clear();
  });
  it("refreshes only stash list snapshots and preserves immutable reads and graph pages", async () => {
    const client = makeClient();
    const key = queryKeys.stashes(PATH, "search", "selected");
    const history = {
      pages: [{ revision: "graph-one" }, { revision: "graph-two" }],
      pageParams: [null, "next"],
    };
    client.setQueryData(queryKeys.history(PATH), history);
    client.setQueryData(key, {
      pages: [{ revision: "old" }, { revision: "old" }],
      pageParams: [null, "old-cursor"],
    });
    client.setQueryData(queryKeys.stashFingerprint(PATH), {
      revision: "fingerprint",
    });
    const immutable = ["stash-file", PATH, "saved-oid", "key"];
    client.setQueryData(immutable, { preserved: true });
    await invalidateLive(client, PATH, "stashes");
    expect(client.getQueryData(queryKeys.history(PATH))).toBe(history);
    expect(client.getQueryState(queryKeys.history(PATH))?.isInvalidated).toBe(
      false,
    );
    expect(client.getQueryData(key)).toEqual({
      pages: [{ revision: "old" }],
      pageParams: [null],
    });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(immutable)?.isInvalidated).toBe(false);
    client.clear();
  });
});
