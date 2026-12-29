# ADR 0020: Recovery records and object identity for local writes

## Status

Accepted and implemented — 2026-12-28. Published in v0.11.0. Accepted 2026-12-27. Proposed 2026-12-16. David approved the
[v0.11 implementation plan](../plan/2026-12-16-v0.11-implementacion.md) (decisions EL-D3,
EL-D6, EL-D14, EL-D20). Revised 2026-12-27, before acceptance.

## Context

v0.11 adds the first writes that remove or move things a user cannot easily get back: dropping
a stash and deleting a local branch. The app already serializes writes that share a Git
common directory (`write_lock`), but two gaps remain:

- A dropped stash or deleted branch leaves its commit unreachable. Git keeps the object until
  garbage collection, but nothing in the app remembers which object it was, so an undo that
  works only inside one session is lost exactly when a user notices the mistake.
- The panel shows a list that may be stale. A terminal can change the stash or a branch tip
  while the app is open. Positions such as `stash@{2}` are not stable identities, so acting on
  a position can hit the wrong object.

## Decision

**Identity by object, never by position.** Every stash or branch write carries the commit SHA
the user was shown. Inside the write lock the operation re-reads the object at that position
or name and compares. A mismatch is rejected as `Changed` with nothing written. The v0.7 stash
fingerprint is checked in the same critical section.

**Local recovery record.** Dropping a stash, removing it on pop, or deleting a branch appends an entry to a record
kept per repository: kind, SHA, stash message or branch name, and date. The record keeps the
latest 20 entries. It lives in the app data directory, keyed by the Git common directory so
worktrees of one repository share it, and carries a schema version. Writes are atomic
(temporary file and rename). It holds no credentials and no file contents.

**Guaranteed undo.** Each entry keeps its object reachable through a private reference under
`refs/gitcanvas/recovery/`. The reference and the entry are written before the destructive
step; if either cannot be written, the operation is refused. The reference is removed when the
entry is evicted or undone. These references are excluded from the graph, history, reference
lists and the unmerged check. If one is removed outside the app and Git collects the object,
the entry is marked not recoverable and the interface does not offer an action that would fail.
An unreadable record is set aside, reported, and replaced by a new one.

**External operations.** A `index.lock` held by another process is reported as another Git
operation in progress and is never removed.

## Alternatives considered

- **Record the SHA without a reference:** rejected; Git may collect the object and undo would
  fail when it matters.
- **Undo only in memory:** rejected; it is lost on restart, which is when mistakes surface.
- **Rely on the reflog alone:** rejected for stash (the entry is removed from the stash reflog
  on drop) and for branches (a deleted branch's reflog is deleted with it).
- **Act on positions after a refresh:** rejected; the list can change between the refresh and
  the write.
- **Delete a stale `index.lock`:** rejected; it may belong to a live process.

## Consequences

Undo survives a restart and garbage collection while the entry is among the latest 20. The app
gains one small local file per repository and at most 20 references inside the repository.
Those references show up in `git log --all` and other tools, and `git push --mirror` would
copy them. A write can be refused because of
a change the user did not notice; the message says so and asks for a reload. Repositories
cloned elsewhere do not share the record.

## References

- [ADR 0009](0009-read-only-stash.md) (stash fingerprint and observation).
- [Git stash](https://git-scm.com/docs/git-stash) and
  [gitrepository-layout](https://git-scm.com/docs/gitrepository-layout).
