import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { create } from "zustand";
import {
  commands,
  type AppError,
  type ApplyRefusal,
  type BranchFromStashOrigin,
  type StashEntry,
} from "../bindings";
import { IpcError } from "../lib/ipc";
import { invalidateLive } from "./queryKeys";

/** The stash a write acts on, exactly as the person saw it. */
export interface StashTarget {
  /** Position in the list the person saw (0 is the newest). */
  readonly index: number;
  /** Full id of the stash commit the person saw at that position. */
  readonly id: string;
  /** Recorded message, if the stash has one. */
  readonly message: string | null;
}

/** The target of a write, taken from a listed stash. */
export function stashTarget(entry: StashEntry): StashTarget {
  return { index: entry.index, id: entry.stash_id, message: entry.message };
}

/** The stash writes that can be in flight. */
export type StashWriteAction =
  "save" | "apply" | "pop" | "drop" | "undo" | "branch";

/**
 * What a write left to say, as a code and its parameters. Never a sentence:
 * the text is composed when rendered so it follows a change of language.
 */
export type StashNoticeContent =
  | { readonly code: "saved"; readonly message: string }
  | { readonly code: "nothingToStash" }
  | { readonly code: "applied" }
  | { readonly code: "popped"; readonly message: string }
  | { readonly code: "dropped"; readonly message: string }
  | { readonly code: "restored" }
  | { readonly code: "notRecoverable" }
  | { readonly code: "changed" }
  | {
      readonly code: "refused";
      readonly reason: ApplyRefusal;
      readonly paths: readonly string[];
    }
  | { readonly code: "notRemoved"; readonly detail: string }
  | {
      readonly code: "branched";
      readonly branch: string;
      readonly savedLocal: boolean;
    }
  | { readonly code: "branchFailed"; readonly detail: string }
  | { readonly code: "failed"; readonly error: unknown };

/** What the last write left for the person to read. */
export interface StashNotice {
  readonly tone: "info" | "error";
  readonly content: StashNoticeContent;
}

/** A dropped stash that can still be put back. */
export interface UndoOffer {
  /** Recovery entry to pass to the undo command. */
  readonly recoveryId: string;
  /** Full id of the dropped stash; the object this offer is about. */
  readonly id: string;
  /** Message of the dropped stash. */
  readonly message: string;
}

/** A refused apply or pop, with the way out of it. */
export interface BranchOffer {
  readonly target: StashTarget;
  readonly origin: BranchFromStashOrigin;
  readonly reason: ApplyRefusal;
  readonly paths: readonly string[];
}

/** The write state of one project. */
export interface StashWriteState {
  readonly running: StashWriteAction | null;
  readonly notice: StashNotice | null;
  readonly undo: UndoOffer | null;
  readonly branchOffer: BranchOffer | null;
}

const IDLE: StashWriteState = {
  running: null,
  notice: null,
  undo: null,
  branchOffer: null,
};

interface Store {
  readonly byRoot: Readonly<Record<string, StashWriteState>>;
  readonly patch: (root: string, patch: Partial<StashWriteState>) => void;
}

/** Per-project state, kept outside any view so an undo outlives the stash panel. */
export const useStashWriteStore = create<Store>((set) => ({
  byRoot: {},
  patch: (root, patch) => {
    set((store) => ({
      byRoot: {
        ...store.byRoot,
        [root]: { ...(store.byRoot[root] ?? IDLE), ...patch },
      },
    }));
  },
}));

/** Forgets every project's write state; for tests. */
export function resetStashWrites(): void {
  useStashWriteStore.setState({ byRoot: {} });
}

async function unwrap<T>(
  response: Promise<
    { status: "ok"; data: T } | { status: "error"; error: AppError }
  >,
): Promise<T> {
  const value = await response;
  if (value.status === "error") throw new IpcError(value.error);
  return value.data;
}

function stateOf(root: string): StashWriteState {
  return useStashWriteStore.getState().byRoot[root] ?? IDLE;
}

/** What a write decided: what to show, what to keep and whether the repository moved. */
interface Settled {
  readonly patch: Partial<StashWriteState>;
  readonly scope: "all" | "stashes" | null;
}

/**
 * Runs one write. Nothing starts while another write of the same project runs,
 * and the running mark is cleared however the call ends.
 */
async function run<Outcome>(
  root: string,
  queryClient: QueryClient,
  kind: StashWriteAction,
  call: () => Promise<Outcome>,
  settle: (outcome: Outcome) => Settled,
): Promise<boolean> {
  const { patch } = useStashWriteStore.getState();
  if (stateOf(root).running !== null) return false;
  patch(root, { running: kind, notice: null });
  try {
    const settled = settle(await call());
    patch(root, { ...settled.patch, running: null });
    if (settled.scope !== null)
      void invalidateLive(queryClient, root, settled.scope);
  } catch (error) {
    patch(root, {
      running: null,
      notice: { tone: "error", content: { code: "failed", error } },
    });
    // A failed response may follow a write; refresh before anything else is offered.
    void invalidateLive(queryClient, root, "all");
  }
  return true;
}

const info = (content: StashNoticeContent): StashNotice => ({
  tone: "info",
  content,
});
const problem = (content: StashNoticeContent): StashNotice => ({
  tone: "error",
  content,
});
const CHANGED: Settled = {
  patch: { notice: problem({ code: "changed" }) },
  scope: "stashes",
};

/** The stash writes of one project. */
export interface StashWrites extends StashWriteState {
  /** Whether a write is in flight, so every control waits. */
  readonly busy: boolean;
  save: (message: string, includeUntracked: boolean) => Promise<boolean>;
  apply: (target: StashTarget) => Promise<boolean>;
  pop: (target: StashTarget) => Promise<boolean>;
  drop: (target: StashTarget) => Promise<boolean>;
  undoDrop: () => Promise<boolean>;
  branchFrom: (name: string) => Promise<boolean>;
  dismissUndo: () => void;
  dismissBranchOffer: () => void;
  clearNotice: () => void;
}

/** Commands bound to the project with `root`. */
export function createStashWriteCommands(
  root: string,
  queryClient: QueryClient,
): Omit<StashWrites, keyof StashWriteState | "busy"> {
  const patch = (value: Partial<StashWriteState>) => {
    useStashWriteStore.getState().patch(root, value);
  };
  const refuse = (
    target: StashTarget,
    origin: BranchFromStashOrigin,
    reason: ApplyRefusal,
    paths: readonly string[],
  ): Settled => ({
    patch: {
      notice: problem({ code: "refused", reason, paths }),
      branchOffer: { target, origin, reason, paths },
    },
    scope: null,
  });
  return {
    save: (message, includeUntracked) =>
      run(
        root,
        queryClient,
        "save",
        () =>
          unwrap(
            commands.saveStash(root, {
              message,
              include_untracked: includeUntracked,
            }),
          ),
        (outcome) =>
          outcome.kind === "Saved"
            ? {
                patch: {
                  notice: info({ code: "saved", message: outcome.message }),
                },
                scope: "all",
              }
            : {
                patch: { notice: info({ code: "nothingToStash" }) },
                scope: null,
              },
      ),
    apply: (target) =>
      run(
        root,
        queryClient,
        "apply",
        () =>
          unwrap(
            commands.applyStash(root, { index: target.index, id: target.id }),
          ),
        (outcome) => {
          switch (outcome.kind) {
            case "Applied":
              return {
                patch: { notice: info({ code: "applied" }), branchOffer: null },
                scope: "all",
              };
            case "Changed":
              return CHANGED;
            case "Refused":
              return refuse(target, "Apply", outcome.reason, outcome.paths);
          }
        },
      ),
    pop: (target) =>
      run(
        root,
        queryClient,
        "pop",
        () =>
          unwrap(
            commands.popStash(root, { index: target.index, id: target.id }),
          ),
        (outcome) => {
          switch (outcome.kind) {
            case "Popped":
              return {
                patch: {
                  notice: info({ code: "popped", message: outcome.message }),
                  undo: {
                    recoveryId: outcome.recovery_id,
                    id: outcome.id,
                    message: outcome.message,
                  },
                  branchOffer: null,
                },
                scope: "all",
              };
            case "Changed":
              return CHANGED;
            case "Refused":
              return refuse(target, "Pop", outcome.reason, outcome.paths);
            case "NotRemoved":
              return {
                patch: {
                  notice: problem({
                    code: "notRemoved",
                    detail: outcome.detail,
                  }),
                },
                scope: "all",
              };
          }
        },
      ),
    drop: (target) =>
      run(
        root,
        queryClient,
        "drop",
        () =>
          unwrap(
            commands.dropStash(root, { index: target.index, id: target.id }),
          ),
        (outcome) =>
          outcome.kind === "Dropped"
            ? {
                patch: {
                  notice: info({ code: "dropped", message: outcome.message }),
                  undo: {
                    recoveryId: outcome.recovery_id,
                    id: outcome.id,
                    message: outcome.message,
                  },
                },
                scope: "stashes",
              }
            : CHANGED,
      ),
    undoDrop: () => {
      const offer = stateOf(root).undo;
      if (offer === null) return Promise.resolve(false);
      return run(
        root,
        queryClient,
        "undo",
        () => unwrap(commands.undoDropStash(root, offer.recoveryId)),
        (outcome) =>
          outcome.kind === "Restored"
            ? {
                patch: { notice: info({ code: "restored" }), undo: null },
                scope: "stashes",
              }
            : // The object is gone: the offer must not outlive it.
              {
                patch: {
                  notice: problem({ code: "notRecoverable" }),
                  undo: null,
                },
                scope: null,
              },
      );
    },
    branchFrom: (name) => {
      const offer = stateOf(root).branchOffer;
      if (offer === null) return Promise.resolve(false);
      return run(
        root,
        queryClient,
        "branch",
        () =>
          unwrap(
            commands.branchFromStash(root, {
              index: offer.target.index,
              id: offer.target.id,
              name,
              origin: offer.origin,
            }),
          ),
        (outcome) => {
          switch (outcome.kind) {
            case "Applied":
            case "NotRemoved":
              return {
                patch: {
                  notice: info({
                    code: "branched",
                    branch: outcome.branch,
                    savedLocal: outcome.saved_local !== null,
                  }),
                  branchOffer: null,
                },
                scope: "all",
              };
            case "Popped":
              return {
                patch: {
                  notice: info({
                    code: "branched",
                    branch: outcome.branch,
                    savedLocal: outcome.saved_local !== null,
                  }),
                  undo: {
                    recoveryId: outcome.recovery_id,
                    id: outcome.id,
                    message: outcome.message,
                  },
                  branchOffer: null,
                },
                scope: "all",
              };
            case "Changed":
              return {
                ...CHANGED,
                patch: { ...CHANGED.patch, branchOffer: null },
              };
            case "Failed":
              return {
                patch: {
                  notice: problem({
                    code: "branchFailed",
                    detail: outcome.detail,
                  }),
                  branchOffer: null,
                },
                scope: "all",
              };
          }
        },
      );
    },
    dismissUndo: () => {
      patch({ undo: null });
    },
    dismissBranchOffer: () => {
      patch({ branchOffer: null });
    },
    clearNotice: () => {
      patch({ notice: null });
    },
  };
}

const NO_OP = () => Promise.resolve(false);
const NO_COMMANDS: ReturnType<typeof createStashWriteCommands> = {
  save: NO_OP,
  apply: NO_OP,
  pop: NO_OP,
  drop: NO_OP,
  undoDrop: NO_OP,
  branchFrom: NO_OP,
  dismissUndo: () => undefined,
  dismissBranchOffer: () => undefined,
  clearNotice: () => undefined,
};

/** The stash writes of the project with `root`, and what they left behind. */
export function useStashWrites(root: string | null): StashWrites {
  const queryClient = useQueryClient();
  const state = useStashWriteStore((store) =>
    root === null ? IDLE : (store.byRoot[root] ?? IDLE),
  );
  const commandsOfRoot = useMemo(
    () =>
      root === null ? NO_COMMANDS : createStashWriteCommands(root, queryClient),
    [root, queryClient],
  );
  return { ...state, busy: state.running !== null, ...commandsOfRoot };
}
