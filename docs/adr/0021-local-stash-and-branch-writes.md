# ADR 0021: Local stash and branch writes

## Status

Accepted and implemented — 2026-12-28. Published in v0.11.0. Accepted 2026-12-27. Proposed 2026-12-16. David approved the
[v0.11 implementation plan](../plan/2026-12-16-v0.11-implementacion.md) (decisions EL-D2,
EL-D4, EL-D5, EL-D9 to EL-D13, EL-D17 to EL-D19, EL-D21). Revised 2026-12-27, before acceptance.

## Context

After v0.10 the app can read stashes and branches and can check out, pull fast-forward and
push. v0.11 adds stash writes (save, apply, pop, drop with undo) and local branch writes
(create, rename, delete with undo). These change the working tree and references, so each one
needs a guard contract before it is exposed. No merge, rebase or conflict resolution exists in
the app, so an operation that would leave a conflicted tree must refuse.

## Decision

**Engine.** All writes use libgit2 (`git2`), like `checkout_branch`. The system `git` is not
used in this version. If libgit2 cannot do something, the task stops for a decision; it never
falls back silently.

**Apply in two phases.** The merge is simulated in memory first (`merge_trees` over the
stash base, the stash tree and the current tree). The disk is touched only if there are no
conflicts, no overlap with local changes and no collision with untracked files the stash
brings. A refusal leaves the working tree byte-identical and reports the paths. Apply runs on
the active worktree only.

**Index.** Apply restores what was staged and what was not (libgit2 reinstate-index). The
simulation covers the saved index too; if it cannot be rebuilt, the apply is refused.

**Branch from stash.** A refused apply or pop offers a new branch at the stash base commit:
switch to it and apply there. The stash is kept when the user asked to apply, and removed with
undo when the user asked to pop. Local changes are first saved to another stash, including
colliding untracked files, and are not reapplied.

**Pop.** Removes the stash only after the apply is verified. If removal fails the stash stays
and the user is told.

**Save.** A short dialog with a prefilled message (default names the branch). Untracked files
are included by default and can be excluded; ignored files are never included. No partial save
(paths, keep index) in this version.

**Drop and undo.** Drop shows the message and SHA, warns when other worktrees see the shared
stash, and records the SHA ([ADR 0020](0020-recovery-records-and-object-identity.md)). Undo
reinserts the commit as the most recent stash.

**Branches.** Create from the selected commit or `HEAD`, without checkout and without upstream;
an optional checkout reuses the protected `checkout_branch`. Rename keeps the configured
upstream and never renames the remote branch. Delete is local only: the current branch and any
branch checked out in another worktree are refused outright; a branch whose commits are not
reachable from any other local reference or its upstream needs a confirmation showing the
commit count and tip SHA. The "unmerged" computation is bounded by a commit limit and, when the
limit is reached, is treated as unmerged with a notice. Undo recreates the branch at the
recorded SHA and refuses if the name exists.

**Save and switch.** When a checkout is blocked by local changes, the dialog may save and
switch: save first, then check out. If the switch fails the stash is kept and reported. The
saved changes are never reapplied automatically on the destination branch.

## Alternatives considered

- **System `git`:** rejected for this version; it adds an installation and version dependency
  and no hook or signing behavior is needed yet (that belongs to commits, v0.13).
- **Apply and resolve conflicts in the app:** rejected; there is no conflict interface planned.
- **Delete remote branches here:** rejected; it is a network write that others can observe and
  belongs with remote management in v0.12.
- **Apply with conflict markers, as GitKraken does:** rejected; same reason.
- **Drop the staged selection on apply:** rejected; it loses work the user did elsewhere.
- **Reapply after save and switch:** rejected; it would silently merge onto a branch the user
  did not choose to merge into.

## Consequences

Every rejection is explainable and leaves the repository unchanged. The user takes one extra
step to bring saved work onto another branch. Large repositories may reach the unmerged-check
limit and see the conservative result. The tag, remote and fetch work moves to v0.12 and
commits to v0.13.

## References

- [ADR 0009](0009-read-only-stash.md), [ADR 0020](0020-recovery-records-and-object-identity.md).
- [Git stash](https://git-scm.com/docs/git-stash), [git branch](https://git-scm.com/docs/git-branch).
