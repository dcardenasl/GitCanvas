import type * as Bindings from "../bindings";
// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClientWrapper } from "../test/test-utils";
import { stashEntry } from "../test/stash";
import { resetStashWrites, stashTarget, useStashWrites } from "./stashWrites";

const commands = vi.hoisted(() => ({
  saveStash: vi.fn(),
  applyStash: vi.fn(),
  popStash: vi.fn(),
  dropStash: vi.fn(),
  undoDropStash: vi.fn(),
  branchFromStash: vi.fn(),
}));
vi.mock("../bindings", async (original) => ({
  ...(await original<typeof Bindings>()),
  commands: { ...(await original<typeof Bindings>()).commands, ...commands },
}));

const ROOT = "/tmp/repo";
const target = stashTarget(stashEntry());
const ok = (data: unknown) => Promise.resolve({ status: "ok" as const, data });

function setup() {
  return renderHook(() => useStashWrites(ROOT), {
    wrapper: createQueryClientWrapper(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStashWrites();
});
afterEach(cleanup);

describe("stash writes", () => {
  it("saves with the message and the untracked choice", async () => {
    commands.saveStash.mockReturnValue(
      ok({ kind: "Saved", id: "b".repeat(40), message: "WIP" }),
    );
    const { result } = setup();
    await act(() => result.current.save("WIP", true));
    expect(commands.saveStash).toHaveBeenCalledWith(ROOT, {
      message: "WIP",
      include_untracked: true,
    });
    expect(result.current.notice?.content).toEqual({
      code: "saved",
      message: "WIP",
    });
    expect(result.current.running).toBeNull();
  });

  it("says when there was nothing to save", async () => {
    commands.saveStash.mockReturnValue(ok({ kind: "NothingToStash" }));
    const { result } = setup();
    await act(() => result.current.save("", false));
    expect(result.current.notice?.content.code).toBe("nothingToStash");
  });

  it("offers a branch when apply is refused, remembering the stash seen", async () => {
    commands.applyStash.mockReturnValue(
      ok({ kind: "Refused", reason: "LocalChanges", paths: ["a.txt"] }),
    );
    const { result } = setup();
    await act(() => result.current.apply(target));
    expect(commands.applyStash).toHaveBeenCalledWith(ROOT, {
      index: 0,
      id: target.id,
    });
    expect(result.current.branchOffer).toEqual({
      target,
      origin: "Apply",
      reason: "LocalChanges",
      paths: ["a.txt"],
    });
    expect(result.current.notice?.tone).toBe("error");
  });

  it("offers a branch with the pop origin when pop is refused", async () => {
    commands.popStash.mockReturnValue(
      ok({ kind: "Refused", reason: "ContentConflict", paths: [] }),
    );
    const { result } = setup();
    await act(() => result.current.pop(target));
    expect(result.current.branchOffer?.origin).toBe("Pop");
  });

  it("keeps an undo after pop and after drop", async () => {
    commands.popStash.mockReturnValue(
      ok({
        kind: "Popped",
        id: target.id,
        message: "m",
        recovery_id: "r1",
        shared_with: [],
        notice: null,
      }),
    );
    const { result } = setup();
    await act(() => result.current.pop(target));
    expect(result.current.undo).toEqual({
      recoveryId: "r1",
      id: target.id,
      message: "m",
    });
    commands.dropStash.mockReturnValue(
      ok({
        kind: "Dropped",
        id: target.id,
        message: "m2",
        recovery_id: "r2",
        shared_with: [],
        notice: null,
      }),
    );
    await act(() => result.current.drop(target));
    expect(result.current.undo?.recoveryId).toBe("r2");
  });

  it("restores through the recovery id and then withdraws the offer", async () => {
    commands.dropStash.mockReturnValue(
      ok({
        kind: "Dropped",
        id: target.id,
        message: "m",
        recovery_id: "r2",
        shared_with: [],
        notice: null,
      }),
    );
    commands.undoDropStash.mockReturnValue(
      ok({ kind: "Restored", id: target.id }),
    );
    const { result } = setup();
    await act(() => result.current.drop(target));
    await act(() => result.current.undoDrop());
    expect(commands.undoDropStash).toHaveBeenCalledWith(ROOT, "r2");
    expect(result.current.undo).toBeNull();
    expect(result.current.notice?.content.code).toBe("restored");
  });

  it("withdraws the undo when the object is gone", async () => {
    commands.dropStash.mockReturnValue(
      ok({
        kind: "Dropped",
        id: target.id,
        message: "m",
        recovery_id: "r2",
        shared_with: [],
        notice: null,
      }),
    );
    commands.undoDropStash.mockReturnValue(ok({ kind: "NotRecoverable" }));
    const { result } = setup();
    await act(() => result.current.drop(target));
    await act(() => result.current.undoDrop());
    expect(result.current.undo).toBeNull();
    expect(result.current.notice?.content.code).toBe("notRecoverable");
    // Nothing left to undo, so a further call does not reach the backend.
    await act(() => result.current.undoDrop());
    expect(commands.undoDropStash).toHaveBeenCalledTimes(1);
  });

  it("creates the branch with the stash the person saw", async () => {
    commands.applyStash.mockReturnValue(
      ok({ kind: "Refused", reason: "UntrackedCollision", paths: [] }),
    );
    commands.branchFromStash.mockReturnValue(
      ok({
        kind: "Applied",
        branch: "fix",
        id: target.id,
        base: "c".repeat(40),
        saved_local: "d".repeat(40),
      }),
    );
    const { result } = setup();
    await act(() => result.current.apply(target));
    await act(() => result.current.branchFrom("fix"));
    expect(commands.branchFromStash).toHaveBeenCalledWith(ROOT, {
      index: 0,
      id: target.id,
      name: "fix",
      origin: "Apply",
    });
    expect(result.current.branchOffer).toBeNull();
    expect(result.current.notice?.content).toEqual({
      code: "branched",
      branch: "fix",
      savedLocal: true,
    });
  });

  it("keeps the undo of a stash popped onto a new branch", async () => {
    commands.popStash.mockReturnValue(
      ok({ kind: "Refused", reason: "ContentConflict", paths: [] }),
    );
    commands.branchFromStash.mockReturnValue(
      ok({
        kind: "Popped",
        branch: "fix",
        id: target.id,
        base: "c",
        message: "m",
        recovery_id: "r9",
        shared_with: [],
        notice: null,
        saved_local: null,
      }),
    );
    const { result } = setup();
    await act(() => result.current.pop(target));
    await act(() => result.current.branchFrom("fix"));
    expect(result.current.undo?.recoveryId).toBe("r9");
  });

  it("reports a stash that moved without writing", async () => {
    commands.dropStash.mockReturnValue(ok({ kind: "Changed" }));
    const { result } = setup();
    await act(() => result.current.drop(target));
    expect(result.current.notice?.content.code).toBe("changed");
    expect(result.current.undo).toBeNull();
  });

  it("starts nothing while another write runs", async () => {
    let finish: (value: unknown) => void = () => undefined;
    commands.applyStash.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { result } = setup();
    let first: Promise<boolean> = Promise.resolve(false);
    act(() => {
      first = result.current.apply(target);
    });
    expect(result.current.busy).toBe(true);
    await act(() => result.current.pop(target));
    expect(commands.popStash).not.toHaveBeenCalled();
    await act(async () => {
      finish({ status: "ok", data: { kind: "Applied", id: target.id } });
      await first;
    });
    expect(result.current.busy).toBe(false);
  });

  it("records a failure and releases the running mark", async () => {
    commands.saveStash.mockReturnValue(
      Promise.resolve({
        status: "error",
        error: { kind: "Internal", message: "boom" },
      }),
    );
    const { result } = setup();
    await act(() => result.current.save("x", true));
    expect(result.current.notice?.content.code).toBe("failed");
    expect(result.current.busy).toBe(false);
  });
});
