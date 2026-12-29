import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  checkoutBranch,
  pullFastForward,
  pushCurrentBranch,
  pushFirst,
} from "../lib/ipc";
import type { DirtyPath, PushPlan } from "../bindings";
import {
  IDLE_GIT_ACTIONS,
  type BlockedCheckout,
  type GitActionState,
  type GitTransition,
  type Notice,
  type RunningAction,
} from "./gitActionState";
import { saveAndSwitchTo, switchStatus, useBranchUi } from "./branchWrites";
import { invalidateLive } from "./queryKeys";
import { gitActionsOf, tabOf, useWorkspace } from "./workspace";

/** Checkout, pull and push for one project, and the state around them. */
export interface GitActions {
  /** Root of the project these actions belong to; `null` when none is open. */
  readonly root: string | null;
  /**
   * Whether an action must not start: one is running, or the project has not
   * been verified since it was last on screen.
   */
  readonly busy: boolean;
  readonly pulling: boolean;
  readonly pushing: boolean;
  readonly notice: Notice | null;
  readonly clearNotice: () => void;
  readonly confirmingPush: boolean;
  readonly pendingPushPlan: PushPlan | null;
  readonly blocked: BlockedCheckout | null;
  pull: () => void;
  requestPush: (plan: PushPlan) => void;
  confirmPush: () => void;
  cancelPush: () => void;
  /** Switches branch, asking first if work would be lost. */
  checkout: (branch: string) => void;
  /** Switches branch discarding local changes; only after the user confirmed. */
  confirmDiscardAndCheckout: () => void;
  cancelBlocked: () => void;
  /**
   * Saves the local changes as a stash and switches to the blocked branch.
   * The stash stays in the list; nothing is reapplied on the new branch.
   */
  saveAndSwitch: (message: string, includeUntracked: boolean) => void;
  /** Offers to deal with a branch that was created but could not be checked out. */
  offerBlockedSwitch: (branch: string, conflicts: readonly DirtyPath[]) => void;
  /**
   * A branch was created, switched or renamed: the push offer follows its
   * tracking, so a confirmation prepared for the old state is discarded.
   */
  branchChanged: () => void;
}

/** What an action's outcome does to the state, and whether it moved the repository. */
interface Settled {
  readonly transition: GitTransition;
  /** Whether history or the working tree may have changed. */
  readonly refresh: boolean;
}

function info(content: Notice["content"]): GitTransition {
  return (state) => ({ ...state, notice: { tone: "info", content } });
}

function problem(content: Notice["content"]): GitTransition {
  return (state) => ({ ...state, notice: { tone: "error", content } });
}

/**
 * Runs one action against the project with `root` and records what happened in
 * that project's own state.
 *
 * Every write goes through here, so the rules are in one place: nothing starts
 * while another action of the same project is running, the running mark is
 * always cleared however the call ends, and the result lands on the project
 * that asked for it even when another one is on screen by then.
 */
async function run<Outcome>(
  root: string,
  queryClient: QueryClient,
  kind: RunningAction,
  start: GitTransition,
  call: () => Promise<Outcome>,
  settle: (outcome: Outcome) => Settled,
): Promise<void> {
  // Not open, or already busy: either way there is nothing to start.
  const tab = tabOf(useWorkspace.getState(), root);
  if (
    useWorkspace.getState().activeRoot !== root ||
    tab?.verification.status !== "verified" ||
    tab.gitActions.running !== null
  )
    return;

  const update = (transition: GitTransition) => {
    useWorkspace.getState().updateGitActions(root, transition);
  };
  update((state) => start({ ...state, running: kind }));

  try {
    const settled = settle(await call());
    update((state) => ({ ...settled.transition(state), running: null }));
    if (settled.refresh) void invalidateLive(queryClient, root);
  } catch (error) {
    update((state) => ({
      ...problem({ code: "failed", error })(state),
      running: null,
    }));
    // A failed response may follow a remote write; refresh the snapshot before
    // allowing another confirmation to be prepared.
    void invalidateLive(queryClient, root);
  }
}

/** The commands for the project with `root`, bound to it. */
export function createGitActionCommands(
  root: string,
  queryClient: QueryClient,
): Omit<
  GitActions,
  | "busy"
  | "pulling"
  | "pushing"
  | "notice"
  | "confirmingPush"
  | "pendingPushPlan"
  | "blocked"
  | "root"
> {
  const update = (transition: GitTransition) => {
    useWorkspace.getState().updateGitActions(root, transition);
  };
  const checkout = (branch: string, force: boolean, start: GitTransition) =>
    run(
      root,
      queryClient,
      "checkout",
      start,
      () => checkoutBranch(root, branch, force),
      (outcome): Settled =>
        outcome.kind === "Blocked"
          ? {
              transition: (state) => ({
                ...state,
                blocked: { branch, conflicts: outcome.conflicts },
              }),
              refresh: false,
            }
          : {
              transition: (state) => ({
                ...info({ code: "checkedOut", branch: outcome.branch })(state),
                blocked: null,
                pendingPushPlan: null,
              }),
              refresh: true,
            },
    );
  const push = (plan: PushPlan) =>
    run(
      root,
      queryClient,
      "push",
      (state) => ({ ...state, pendingPushPlan: null }),
      () =>
        plan.mode.kind === "First"
          ? pushFirst(root, plan)
          : pushCurrentBranch(root, plan),
      (outcome): Settled =>
        "RejectedNonFastForward" in outcome
          ? {
              transition: problem({
                code: "pushRejected",
                branch: outcome.RejectedNonFastForward.branch,
              }),
              refresh: false,
            }
          : "Pushed" in outcome
            ? {
                transition: info({
                  code: "pushed",
                  branch: outcome.Pushed.branch,
                  remote: outcome.Pushed.remote,
                }),
                refresh: true,
              }
            : {
                transition: problem({
                  code: "failed",
                  error: new Error(outcome.PushedTrackingNotSaved.reason),
                }),
                refresh: true,
              },
    );

  return {
    clearNotice: () => {
      update((state) => ({ ...state, notice: null }));
    },
    pull: () => {
      void run(
        root,
        queryClient,
        "pull",
        (state) => state,
        () => pullFastForward(root),
        (outcome): Settled => {
          switch (outcome.kind) {
            case "UpToDate":
              return { transition: info({ code: "upToDate" }), refresh: false };
            case "FastForwarded":
              return {
                transition: info({
                  code: "fastForwarded",
                  commits: outcome.commits,
                }),
                refresh: true,
              };
            case "DivergedRequiresMerge":
              return {
                transition: problem({
                  code: "diverged",
                  local: outcome.local,
                  remote: outcome.remote,
                }),
                refresh: false,
              };
            case "NoUpstream":
              return {
                transition: problem({ code: "noUpstream" }),
                refresh: false,
              };
          }
        },
      );
    },
    requestPush: (plan) => {
      // A plan is a snapshot; confirmation never re-reads and silently changes it.
      update((state) => ({ ...state, pendingPushPlan: plan }));
    },
    confirmPush: () => {
      const plan = gitActionsOf(useWorkspace.getState(), root)?.pendingPushPlan;
      if (plan !== null && plan !== undefined) void push(plan);
    },
    cancelPush: () => {
      update((state) => ({ ...state, pendingPushPlan: null }));
    },
    checkout: (branch) => {
      void checkout(branch, false, (state) => ({ ...state, notice: null }));
    },
    confirmDiscardAndCheckout: () => {
      const blocked = gitActionsOf(useWorkspace.getState(), root)?.blocked;
      if (blocked === null || blocked === undefined) return;
      void checkout(blocked.branch, true, (state) => ({
        ...state,
        blocked: null,
      }));
    },
    cancelBlocked: () => {
      update((state) => ({ ...state, blocked: null }));
    },
    saveAndSwitch: (message, includeUntracked) => {
      const blocked = gitActionsOf(useWorkspace.getState(), root)?.blocked;
      if (blocked === null || blocked === undefined) return;
      void run(
        root,
        queryClient,
        "checkout",
        (state) => ({ ...state, blocked: null, notice: null }),
        () =>
          saveAndSwitchTo(root, {
            branch: blocked.branch,
            message,
            include_untracked: includeUntracked,
          }),
        (outcome): Settled => {
          useBranchUi.getState().setStatus(switchStatus(outcome));
          return {
            // The save happened even when the switch did not: either way the
            // push confirmation prepared for the old branch is stale.
            transition: (state) => ({ ...state, pendingPushPlan: null }),
            refresh: true,
          };
        },
      );
    },
    offerBlockedSwitch: (branch, conflicts) => {
      update((state) => ({ ...state, blocked: { branch, conflicts } }));
    },
    branchChanged: () => {
      update((state) => ({ ...state, pendingPushPlan: null }));
      void invalidateLive(queryClient, root);
    },
  };
}

/**
 * The git actions of the project with `path`, as that project's tab holds them.
 *
 * One instance is shared by everything that can start an action — the toolbar
 * buttons and the branch list — so they see the same busy state and the same
 * confirmation dialogs, and two actions of one project can never run at once.
 * Another project's actions are its own: they neither show here nor block it.
 */
export function useGitActions(path: string | null): GitActions {
  const queryClient = useQueryClient();
  const tab = useWorkspace((workspace) =>
    path === null ? null : tabOf(workspace, path),
  );
  const state: GitActionState = tab?.gitActions ?? IDLE_GIT_ACTIONS;
  const commands = useMemo(
    () =>
      path === null ? NO_COMMANDS : createGitActionCommands(path, queryClient),
    [path, queryClient],
  );

  return {
    root: path,
    // A project that has not been checked since it was last on screen is not
    // written to: what the buttons would act on may no longer be there.
    busy: state.running !== null || tab?.verification.status !== "verified",
    pulling: state.running === "pull",
    pushing: state.running === "push",
    notice: state.notice,
    confirmingPush: state.pendingPushPlan !== null,
    pendingPushPlan: state.pendingPushPlan,
    blocked: state.blocked,
    ...commands,
  };
}

const NO_COMMANDS: ReturnType<typeof createGitActionCommands> = {
  clearNotice: () => undefined,
  pull: () => undefined,
  requestPush: () => undefined,
  confirmPush: () => undefined,
  cancelPush: () => undefined,
  checkout: () => undefined,
  confirmDiscardAndCheckout: () => undefined,
  cancelBlocked: () => undefined,
  saveAndSwitch: () => undefined,
  offerBlockedSwitch: () => undefined,
  branchChanged: () => undefined,
};
