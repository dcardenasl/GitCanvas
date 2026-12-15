# GitCanvas Context

## Product and architecture

GitCanvas is a Tauri 2 desktop application for inspecting Git history and working-tree
changes. The Rust `gitcanvas-core` crate owns Git operations and bounded data access;
`src-tauri` exposes typed IPC commands and schedules blocking Git work off the UI
runtime; React and TypeScript render the interface and compute the resumable commit
graph. `src/bindings.ts` is generated from Rust types.

## Live repository observation

The native watcher does not recursively watch project files. It subscribes to Git
metadata paths for the repository and its common directory, and recursively watches
only `refs` directories. It classifies `HEAD`, refs, packed refs and merge-related
metadata as history metadata; index changes invalidate working-tree data. Editors can
change files without changing Git metadata, so the visible UI also polls a bounded
working-tree fingerprint. Healthy watcher state uses a five-second base interval;
degraded state uses two seconds, with adaptive backoff capped at 60 seconds. Polling
invalidates local queries only when the fingerprint changes. The fingerprint is an
opaque revision token, not a durable or cryptographic identifier.

Watcher events are debounced (250 ms settle, at most two seconds). Watch and unwatch
operations use generations so stale asynchronous starts cannot replace or stop the
current watcher. A watcher failure is surfaced as a recoverable degraded state.

## Repository mutation boundary

GitCanvas is read-mostly, not read-only. Its ordinary inspection paths do not stage,
unstage, commit, or delete user files. Explicit Git actions can check out a branch,
fast-forward pull, and push the current branch. Checkout is guarded against losing
local changes and requires a separate explicit force option to discard them; pull does
not merge, and push does not force. GitHub clone creates an application-owned local
copy. Repository commands require a canonical path previously authorized through the
repository-opening, startup, or clone flow; each operation opens its own short-lived
Git handle.

## Resource limits and UI contract

History pages are capped at 500 commits. Worktree snapshots page at most 250 files per
side. Initial file content is capped at 2 MiB and explicit reads at 32 MiB; initial
patches are capped at 1 MiB and explicit patches at 16 MiB. Oversized or omitted
content is reported through typed outcomes. Syntax highlighting is a frontend concern with
its own bounds (5 000 rows, 2 MiB) and falls back to plain text. Commit diffs compare against the first
parent. Pull is fast-forward only. GitHub credentials are stored in the operating
system keychain and remain inside Rust after entry.

Image previews (v0.8) reuse the 2 MiB / 32 MiB byte budgets and cap reported
dimensions at 40 megapixels. Rust identifies PNG, JPEG, GIF, WebP, BMP, ICO and SVG by
content signature; paths only decide whether the frontend probes. Rust returns exact
bytes and bounded header metadata, while the platform WebView decodes fixed-MIME `data:`
URLs. SVG is never parsed or inserted as markup. Commit, per-file history, staged and
unstaged changes, and read-only stash views share one comparison component and policy.
Image queries are per version and expire after 15 seconds. ICO dimensions come from the
first directory entry; final decoding support depends on the platform WebView. See ADR
0010 and `docs/verification/v0.8.md`.

## Markdown file previews (v0.10)

Markdown files in commits, file history, local changes and read-only stash comparisons
offer a preview (rendered, the default) and the full file. Commits, history and local
changes show the saved side, and a deleted file shows its previous version; stash
comparisons keep their own version selector. Stash previews read the immutable stash
object and never the live worktree. Binary, unresolved conflict,
intent-to-add, missing previous version and oversized content show typed notices without
rendering omitted content. Initial content is capped at 2 MiB; an explicit expansion may
read up to 32 MiB, while larger requests return a resource-limit error. Markdown rendering
keeps raw HTML and remote images inactive. These contracts are covered by the native
`mv19` omission fixture and Rust blob, worktree, stash and IPC integration tests.

## Authors and GitHub releases (v0.9 implementation)

Author identity is `(name, email)` after the repository's bounded `.mailmap`; authors
are not merged by name or similarity. The author catalog is a progressive delta walk
independent of loaded history pages and filters. Per-author commit IDs are paginated and
scoped to repository roots and the effective `.mailmap` hash. Frontend emphasis preserves
all graph nodes, edges and geometry; navigation can reveal an author commit outside loaded
pages. See ADR 0011.

GitHub release metadata is provider data, not Git data. A dedicated bounded REST resolver
lists published releases and fresh asset metadata; asset URLs, sizes, digests and save
destinations are resolved/selected in Rust, not supplied by the webview. Bounded notes are
plain text at IPC and render as Markdown; raw HTML and remote images stay inactive, while
explicit HTTPS links open in the system browser only after native validation. Release cache
v1 is separate from the clone cache, and only explicit `fetch_tag` creates a local tag.
`checkout`, `pull`, `push` and `fetch_tag` share the common-directory write lock; long
release reads/downloads use the transfer gate, while cancellation bypasses it. GitHub
releases and tags do not feed graph/history state. Only HTTPS GitHub remotes are supported
for releases and tag fetching; SSH remotes and other providers remain out of scope. See
ADR 0012, ADR 0015 and `docs/verification/v0.9.md`.

## Repository creation and connection (v0.11 implementation)

A folder can be initialized as a repository (no commit; initial branch from `init.defaultBranch`,
else `main`; rejected inside an existing work tree), connected to an `origin` only when none
exists, and its current branch pushed once with upstream, only after an explicit confirmation
and only when it has a commit. Creating a remote is GitHub-only, uses the stored token, is
private by default and empty (`auto_init: false`), and never retries: an existing name is
checked first and offered as a connection, and a 422 re-checks once. Owner choices come from
`/user/repos` plus a typed organization, with no new token scope, and are read only when the
dialog opens. Tokens never cross IPC. Evidence is simulated GitHub REST, local repositories
and an IPC-mocked UI flow; creation against a real account and CITTVM (CR-G2) is unverified.
See ADR 0019 and `docs/verification/v0.11.md`.

## Workspace

Canonical worktree roots identify ordered tabs. Each keeps independent navigation and
Git action state. One watcher and poller follow the verified active root; inactive tabs
perform no periodic reads. Activation reopens and authorizes the root, compares refs and
reuses matching history pages. The target is gated synchronously before effects run;
verification awaits the local fingerprint and the write executor rejects unverified roots.
Heavy query data is retained for the active root and at
most five inactive roots by last activation; closing removes all queries for that root.

The Rust versioned workspace store remembers tabs, active root, durable navigation,
favorites and twenty recents through atomic replacement. Restoration precedes rendering;
only the active tab is validated initially. Stored paths authorize nothing. Missing tabs
remain recoverable; storage errors allow in-memory work with a visible notice. The
frontend serializes saves, debounces navigation and flushes before normal close or quit.
`OpenRepos` protects all open clones, including inactive and unverified tabs, rather than
one active path, including shared Git data used by external worktrees. Pending reports
and unknown dependencies prevent retention, and in-use entries cannot be replaced for
repair. Favorites and recents do not protect clones. See ADR 0006.

## Stable branch graph (v0.4 in dev)

References share one locally stable snapshot, including upstreams and symbolic targets.
History pages use frozen roots; obsolete frontend walks are released when roots change.
The pure layout preserves pending trajectories until their actual target node, follows
first parents, and reserves the left lane for a visual principal independent of HEAD.
Semantic colors are shared by configured upstream groups, never derived from lanes.
Schema 2 migrates schema 1 and retains graph preferences per canonical worktree after
its tab closes. Automatic reconciliation cannot overwrite a later explicit edit.
See ADR 0007 and docs/verification/v0.4.md for evidence and external gates.

## File history (v0.6 in dev)

A file's history is a view of one repository path from one start commit, opened from the
commit inspector (start = that commit) or from the local changes list (start = HEAD). It
replaces the graph while it is open and is kept only for the session, never written to
disk. Its query is immutable per start commit, so a refresh from a moved HEAD is a new
query. Opening it never changes the graph's reference filters.

## Stash inspection (v0.7, released)

Read-only stash listing and saved-state inspection are implemented from core through
IPC and UI. It reads a bounded shared reflog without creating it;
search covers the complete snapshot, and cursors bind repository, revision, search
and position. Saved OIDs are stable identities; reflog indexes are display aliases.
Git and libgit2 serve as integration-test oracles only. Product decisions, remaining
contracts and task dependencies are recorded in
[the v0.7 plan](docs/plan/2026-11-08-v0.7-implementacion.md) and
[ADR 0009](docs/adr/0009-read-only-stash.md). Stashes remain outside graph roots
and filter state. Listing uses the shared repository reflog, while inspection state
is per tab and session-only; only section folding is durable. Comparisons
are net/base, saved index, saved worktree after index, and saved untracked content.
Saved comparisons use exact origin/delta keys and shared header-bounded blob readers.
Content and patch limits also cover UTF-8 replacement expansion. Comparison work is
bounded to 64 MiB of unique readable blobs; oversized files keep metadata and exact
rename pairing with an explicit notice. Linux/Windows native verification and a real
screen-reader pass remain open. Evidence and platform limits are recorded in
`docs/verification/v0.7.md`.
The agreed ST-9 association is a compact Orchid count on already loaded base-commit
rows. Its revision-bound index resolves each unique stash OID to the stash commit's
first parent; it reads no trees and changes no graph geometry or filters. A bounded,
keyboard-accessible popover opens the existing inspector without changing graph
selection. Missing objects remain in inventory and have no anchor.

## Session entry points

Read `TASKS.md` for the next open task and its acceptance evidence. Read the referenced
plan before implementing it. `CLAUDE.md` records branch, commit, security, and
verification conventions; `DESIGN.md`, `PRODUCT.md`, and `docs/adr/` describe current
product and architecture decisions. `ARCHIVES.md` records completed tasks.
