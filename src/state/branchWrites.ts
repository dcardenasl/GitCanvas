import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { create } from "zustand";

import { commands } from "../bindings";
import type {
  AppError,
  BranchDeletionPreview,
  CreateBranchOutcome,
  CreateBranchRequest,
  DeleteBranchOutcome,
  DeleteBranchRequest,
  SaveAndSwitchOutcome,
  SaveAndSwitchRequest,
  UndoDeleteBranchOutcome,
} from "../bindings";
import { errorMessage } from "../lib/errors";
import { invalidateLive } from "./queryKeys";

/** A failed branch write, carrying the backend's category for `describeError`. */
export class BranchWriteError extends Error {
  readonly kind: AppError["kind"];

  constructor(error: AppError) {
    super(errorMessage(error));
    this.name = "BranchWriteError";
    this.kind = error.kind;
  }
}

async function result<T>(
  response: Promise<
    { status: "ok"; data: T } | { status: "error"; error: AppError }
  >,
): Promise<T> {
  const value = await response;
  if (value.status === "error") throw new BranchWriteError(value.error);
  return value.data;
}

/** Creates a local branch at HEAD or at the commit named by the request. */
export const createBranchAt = (path: string, request: CreateBranchRequest) =>
  result(commands.createBranch(path, request));
/** Renames a local branch and returns its new name. */
export const renameLocalBranch = (path: string, from: string, to: string) =>
  result(commands.renameBranch(path, from, to));
/** Reads what deleting a branch would lose, without writing. */
export const previewBranchDeletion = (path: string, name: string) =>
  result(commands.previewBranchDeletion(path, name));
/** Deletes a local branch, keeping its tip recoverable. */
export const deleteLocalBranch = (path: string, request: DeleteBranchRequest) =>
  result(commands.deleteBranch(path, request));
/** Recreates a deleted branch at the tip it had. */
export const undoBranchDeletion = (path: string, recoveryId: string) =>
  result(commands.undoDeleteBranch(path, recoveryId));
/** Saves the local changes as a stash and switches branch. */
export const saveAndSwitchTo = (path: string, request: SaveAndSwitchRequest) =>
  result(commands.saveAndSwitch(path, request));

/** The branch dialog on screen, if any. */
export type BranchDialog =
  /** `from` is the commit to branch from; `null` means HEAD. */
  | { readonly kind: "create"; readonly from: string | null }
  | { readonly kind: "rename"; readonly branch: string }
  /** `tip` is the full id of the branch tip the person saw. */
  | {
      readonly kind: "delete";
      readonly branch: string;
      readonly tip: string;
      /** Name of another worktree that has the branch checked out, if any. */
      readonly worktree?: string;
    };

/** What the last branch write left to read; text is composed when rendered. */
export type BranchStatus =
  | { readonly code: "created"; readonly branch: string }
  | { readonly code: "createdAndSwitched"; readonly branch: string }
  | { readonly code: "createdNotSwitched"; readonly branch: string }
  | {
      readonly code: "renamed";
      readonly from: string;
      readonly to: string;
    }
  | {
      readonly code: "deleted";
      readonly branch: string;
      readonly tip: string;
      /** Entry to pass to the undo; `null` once it was used or offered. */
      readonly recoveryId: string | null;
      readonly notice: string | null;
    }
  | {
      readonly code: "savedAndSwitched";
      readonly branch: string;
      /** Whether there was anything to save; the stash is never reapplied. */
      readonly saved: boolean;
    }
  | {
      readonly code: "switchFailed";
      readonly branch: string;
      readonly detail: string;
    }
  | { readonly code: "restored"; readonly branch: string }
  | { readonly code: "notRecoverable"; readonly branch: string };

interface BranchUiState {
  readonly dialog: BranchDialog | null;
  readonly status: BranchStatus | null;
  readonly open: (dialog: BranchDialog) => void;
  readonly close: () => void;
  readonly setStatus: (status: BranchStatus | null) => void;
}

/**
 * Which branch dialog is open and what the last branch write said.
 *
 * Shared, so the toolbar, the reference list and the history rows all open the
 * same dialogs, rendered once.
 */
export const useBranchUi = create<BranchUiState>((set) => ({
  dialog: null,
  status: null,
  open: (dialog) => {
    set({ dialog });
  },
  close: () => {
    set({ dialog: null });
  },
  setStatus: (status) => {
    set({ status });
  },
}));

/** Opens the create dialog from a commit, or from HEAD when `from` is `null`. */
export function openCreateBranch(from: string | null): void {
  useBranchUi.getState().open({ kind: "create", from });
}

/** Opens the rename dialog for a local branch. */
export function openRenameBranch(branch: string): void {
  useBranchUi.getState().open({ kind: "rename", branch });
}

/** Opens the delete confirmation for a local branch at the tip the person saw. */
export function openDeleteBranch(
  branch: string,
  tip: string,
  worktree?: string,
): void {
  useBranchUi.getState().open({
    kind: "delete",
    branch,
    tip,
    ...(worktree === undefined ? {} : { worktree }),
  });
}

/** The branch writes of one project, with the failure of the last attempt. */
export interface BranchWrites {
  /** A write of this hook is in flight. */
  readonly pending: boolean;
  /** Why the last attempt failed; cleared when the next one starts. */
  readonly error: unknown;
  readonly clearError: () => void;
  readonly create: (
    request: CreateBranchRequest,
  ) => Promise<CreateBranchOutcome | null>;
  readonly rename: (from: string, to: string) => Promise<string | null>;
  readonly preview: (name: string) => Promise<BranchDeletionPreview | null>;
  readonly remove: (
    request: DeleteBranchRequest,
  ) => Promise<DeleteBranchOutcome | null>;
  readonly undo: (
    recoveryId: string,
  ) => Promise<UndoDeleteBranchOutcome | null>;
}

/**
 * Create, rename, delete and undo for the project at `path`.
 *
 * A rejection is kept in `error` for the dialog to show next to its fields,
 * instead of being thrown at the caller; the outcome is `null` in that case.
 * Every success refreshes the live reads, so the list, the graph and the push
 * offer follow the branch that changed.
 */
export function useBranchWrites(path: string | null): BranchWrites {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const attempt = useCallback(
    async <T>(call: (root: string) => Promise<T>): Promise<T | null> => {
      if (path === null) return null;
      setPending(true);
      setError(null);
      try {
        const outcome = await call(path);
        void invalidateLive(queryClient, path);
        return outcome;
      } catch (failure) {
        if (mounted.current) setError(failure);
        return null;
      } finally {
        if (mounted.current) setPending(false);
      }
    },
    [path, queryClient],
  );

  return {
    pending,
    error,
    clearError: useCallback(() => {
      setError(null);
    }, []),
    create: useCallback(
      (request) => attempt((root) => createBranchAt(root, request)),
      [attempt],
    ),
    rename: useCallback(
      (from, to) => attempt((root) => renameLocalBranch(root, from, to)),
      [attempt],
    ),
    preview: useCallback(
      async (name) => {
        if (path === null) return null;
        setError(null);
        try {
          return await previewBranchDeletion(path, name);
        } catch (failure) {
          if (mounted.current) setError(failure);
          return null;
        }
      },
      [path],
    ),
    remove: useCallback(
      (request) => attempt((root) => deleteLocalBranch(root, request)),
      [attempt],
    ),
    undo: useCallback(
      (recoveryId) => attempt((root) => undoBranchDeletion(root, recoveryId)),
      [attempt],
    ),
  };
}

/** The status a save-and-switch outcome leaves for the person to read. */
export function switchStatus(outcome: SaveAndSwitchOutcome): BranchStatus {
  return outcome.kind === "Switched"
    ? {
        code: "savedAndSwitched",
        branch: outcome.branch,
        saved: outcome.stash_id !== null,
      }
    : { code: "switchFailed", branch: outcome.branch, detail: outcome.detail };
}
