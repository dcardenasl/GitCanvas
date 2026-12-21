# ADR 0022 — Remote setup and push confirmation in the active worktree

## Status

Accepted and implemented — 2026-12-21. Published in v0.10.2. David approved this decision and the plan for [RP-1 through RP-4](../plan/2026-12-20-v0.10.2-implementacion.md).
This decision extends [ADR 0019](0019-repository-creation-and-connection.md)
and preserves [ADR 0006](0006-workspace.md) worktree isolation.

## Context

The shipped workspace exposes the regular push command. The connection and first
push controls were mounted only in tests. A branch can have a configured upstream
whose tracking ref is missing. A repository can have an origin without a release
provider. Guessing from either source risks sending the wrong branch to the wrong
destination. A boolean confirmation also survives changes to the underlying Git state.

## Decision

Read a local, typed remote setup snapshot through the existing repository allowlist.
Keep origin presence independent from the current branch's push route. Resolve
the route once in core for both reads and writes. Use the configured upstream for
ordinary pushes and origin plus the current branch name for a first push. Treat
incomplete, ambiguous or unsafe configurations as unavailable. Only present safe,
unambiguous targets. Never expose embedded credentials or use a display label as
a network address. Keep snapshots ephemeral and scoped to the canonical worktree.

Each push command requires the exact expected plan captured before confirmation.
The plan identifies the worktree, mode, branch, tip, remote, destination ref and
effective push address. It grants no authority. Authorize the path again, acquire
the existing common-directory write lock, reopen Git and compare the current
route with the expectation. Refuse stale requests before sending. Use the checked
remote and refspec for transmission. Check the outgoing update against the approved
tip and destination during negotiation. External Git processes do not share our lock.

Keep one action dispatcher per tab. A tab change discards pending confirmations.
An in-flight result remains attached to its originating worktree. Connecting never
starts a push. A successful first push sets tracking only after remote acceptance.
Report a failed local tracking update separately from a remote rejection. Never
retry writes automatically.

## Consequences

Bindings, IPC callers and test doubles change together. No credentials, persistent
schema, provider scopes or dependencies are added. The local snapshot costs one
read on activation and metadata refresh. An unresolved destination requires a user
review. A successful network update and local configuration writes cannot be made
atomic. Report partial completion, refresh state and avoid overwriting concurrent
edits. Native tests must verify the workspace entry point and on-disk results.
