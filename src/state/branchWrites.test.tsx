// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PushPlan } from "../bindings";
import { createQueryClientWrapper } from "../test/test-utils";

const mocks = vi.hoisted(() => ({
  createBranch: vi.fn(),
  renameBranch: vi.fn(),
  previewBranchDeletion: vi.fn(),
  deleteBranch: vi.fn(),
  undoDeleteBranch: vi.fn(),
  saveAndSwitch: vi.fn(),
}));
const ipcMocks = vi.hoisted(() => ({ checkoutBranch: vi.fn() }));

vi.mock("../bindings", () => ({ commands: mocks }));
vi.mock("../lib/ipc", () => ipcMocks);

const { useBranchUi, useBranchWrites, switchStatus } =
  await import("./branchWrites");
const { useGitActions } = await import("./gitActions");
const { openTestProject, resetWorkspace } = await import("../test/workspace");

const ROOT = "/tmp/repo";
const TIP = "a".repeat(40);
const ok = <T,>(data: T) => Promise.resolve({ status: "ok" as const, data });
const refused = (message: string) =>
  Promise.resolve({
    status: "error" as const,
    error: { kind: "Conflict" as const, message },
  });

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkspace();
  openTestProject();
  useBranchUi.setState({ dialog: null, status: null });
});
afterEach(cleanup);

describe("useBranchWrites", () => {
  it("creates a branch at the selected commit and can switch to it", async () => {
    mocks.createBranch.mockReturnValue(
      ok({ kind: "CreatedAndSwitched", branch: "feature", target: TIP }),
    );
    const { result } = renderHook(() => useBranchWrites(ROOT), {
      wrapper: createQueryClientWrapper(),
    });

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.create({
        name: "feature",
        from: TIP,
        checkout: true,
      });
    });

    expect(mocks.createBranch).toHaveBeenCalledWith(ROOT, {
      name: "feature",
      from: TIP,
      checkout: true,
    });
    expect(outcome).toMatchObject({ kind: "CreatedAndSwitched" });
    expect(result.current.error).toBeNull();
  });

  it("keeps a rejected create or rename as an error instead of throwing", async () => {
    mocks.createBranch.mockReturnValue(refused("already exists"));
    mocks.renameBranch.mockReturnValue(refused("invalid name"));
    const { result } = renderHook(() => useBranchWrites(ROOT), {
      wrapper: createQueryClientWrapper(),
    });

    await act(async () => {
      expect(
        await result.current.create({ name: "x", from: null, checkout: false }),
      ).toBeNull();
    });
    expect(result.current.error).toMatchObject({
      kind: "Conflict",
      message: "already exists",
    });

    await act(async () => {
      expect(await result.current.rename("old", "bad name")).toBeNull();
    });
    expect(result.current.error).toMatchObject({ message: "invalid name" });
    expect(result.current.pending).toBe(false);
  });

  it("renames and reports the new name", async () => {
    mocks.renameBranch.mockReturnValue(ok("newer"));
    const { result } = renderHook(() => useBranchWrites(ROOT), {
      wrapper: createQueryClientWrapper(),
    });
    await act(async () => {
      expect(await result.current.rename("older", "newer")).toBe("newer");
    });
    expect(mocks.renameBranch).toHaveBeenCalledWith(ROOT, "older", "newer");
  });

  it("previews a deletion, deletes with the previewed tip and undoes it", async () => {
    const preview = {
      branch: "topic",
      tip: TIP,
      unmerged_commits: 3,
      limit_reached: false,
      unmerged: true,
    };
    mocks.previewBranchDeletion.mockReturnValue(ok(preview));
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
    const { result } = renderHook(() => useBranchWrites(ROOT), {
      wrapper: createQueryClientWrapper(),
    });

    await act(async () => {
      expect(await result.current.preview("topic")).toEqual(preview);
    });
    await act(async () => {
      await result.current.remove({
        name: "topic",
        tip: TIP,
        confirm_unmerged: true,
      });
    });
    expect(mocks.deleteBranch).toHaveBeenCalledWith(ROOT, {
      name: "topic",
      tip: TIP,
      confirm_unmerged: true,
    });
    await act(async () => {
      expect(await result.current.undo("rec-1")).toMatchObject({
        kind: "Restored",
      });
    });
    expect(mocks.undoDeleteBranch).toHaveBeenCalledWith(ROOT, "rec-1");
  });

  it("does nothing without a project", async () => {
    const { result } = renderHook(() => useBranchWrites(null), {
      wrapper: createQueryClientWrapper(),
    });
    await act(async () => {
      expect(await result.current.rename("a", "b")).toBeNull();
    });
    expect(mocks.renameBranch).not.toHaveBeenCalled();
  });
});

describe("save and switch", () => {
  const PLAN: PushPlan = {
    root: ROOT,
    mode: { kind: "Tracked" },
    branch: "dev",
    tip: TIP,
    remote: "origin",
    target_ref: "refs/heads/dev",
    push_url: "https://example.com/r.git",
  };

  it("saves with the chosen message and untracked files, then reports it", async () => {
    mocks.saveAndSwitch.mockReturnValue(
      ok({ kind: "Switched", branch: "side", stash_id: TIP, message: "wip" }),
    );
    const { result } = renderHook(() => useGitActions(ROOT), {
      wrapper: createQueryClientWrapper(),
    });
    act(() => {
      result.current.requestPush(PLAN);
      result.current.offerBlockedSwitch("side", [
        { path: "a.txt", staged: false },
      ]);
    });
    expect(result.current.blocked?.branch).toBe("side");

    act(() => {
      result.current.saveAndSwitch("my work", true);
    });

    await waitFor(() => {
      expect(mocks.saveAndSwitch).toHaveBeenCalledWith(ROOT, {
        branch: "side",
        message: "my work",
        include_untracked: true,
      });
    });
    await waitFor(() => {
      expect(result.current.blocked).toBeNull();
    });
    expect(useBranchUi.getState().status).toEqual({
      code: "savedAndSwitched",
      branch: "side",
      saved: true,
    });
    // The confirmation prepared for the old branch is gone.
    expect(result.current.pendingPushPlan).toBeNull();
  });

  it("reports a failed switch after the changes were saved", async () => {
    mocks.saveAndSwitch.mockReturnValue(
      ok({
        kind: "SwitchFailed",
        branch: "side",
        stash_id: TIP,
        message: "wip",
        detail: "locked",
      }),
    );
    const { result } = renderHook(() => useGitActions(ROOT), {
      wrapper: createQueryClientWrapper(),
    });
    act(() => {
      result.current.offerBlockedSwitch("side", []);
    });
    act(() => {
      result.current.saveAndSwitch("", false);
    });
    await waitFor(() => {
      expect(useBranchUi.getState().status).toEqual({
        code: "switchFailed",
        branch: "side",
        detail: "locked",
      });
    });
  });

  it("ignores a save without a blocked checkout", () => {
    const { result } = renderHook(() => useGitActions(ROOT), {
      wrapper: createQueryClientWrapper(),
    });
    act(() => {
      result.current.saveAndSwitch("x", true);
    });
    expect(mocks.saveAndSwitch).not.toHaveBeenCalled();
  });

  it("drops a pending push confirmation when a branch changes", () => {
    const { result } = renderHook(() => useGitActions(ROOT), {
      wrapper: createQueryClientWrapper(),
    });
    act(() => {
      result.current.requestPush(PLAN);
    });
    expect(result.current.confirmingPush).toBe(true);
    act(() => {
      result.current.branchChanged();
    });
    expect(result.current.confirmingPush).toBe(false);
  });

  it("describes a nothing-to-save switch as such", () => {
    expect(
      switchStatus({
        kind: "Switched",
        branch: "side",
        stash_id: null,
        message: null,
      }),
    ).toEqual({ code: "savedAndSwitched", branch: "side", saved: false });
  });
});
