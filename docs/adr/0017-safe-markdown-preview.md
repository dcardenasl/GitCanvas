# ADR 0017: Safe Markdown rendering for file previews and release notes

## Status

Accepted and implemented — 2026-11-29. Published in v0.10.0 (the release absorbed the v0.11 scope on 2026-12-15; see the roadmap scope log). Approved by David and the Architect with the [v0.10 implementation plan](../plan/2026-11-29-v0.10-implementacion.md) (decisions MV-D26–D34). MV-G1 is resolved by David: all Markdown images remain inert text.

## Context

Release notes are rendered in `ReleaseDetailView` with `react-markdown` and `remark-gfm`;
links become buttons that call the native opener after validation, and images render as
nothing. v0.10 adds a Markdown preview of repository files (`.md` / `.markdown`, any case)
in the commit, per-file history, local changes and stash readers. Repository content is
untrusted. The webview CSP blocks remote images but allows `data:` images, and the current
renderer passes URLs through unchanged (`urlTransform` is the identity), so safety cannot
rely on the CSP alone. Local changes have no text read for the previous side today.

## Decision

**One renderer.** A shared `SafeMarkdown` component, extracted from the release reader,
renders both release notes and file previews. It uses only the existing `react-markdown`
and `remark-gfm` dependencies, never `rehype-raw`.

**No active content.** Raw HTML is not rendered; a local remark plugin detects HTML nodes so
the view can say content was withheld. No `img` element is produced for any destination
(relative, remote or `data:`); an inert text marker shows the alternative text and the
destination. No rendering path issues a network request.

**Links by policy.** The `file` and `release-gitlab` policies turn only absolute HTTPS URLs
without credentials into buttons; any other destination is shown as text. The
`release-github` policy keeps v0.9 behavior. Every activation is an explicit click and goes
through `open_external_url`, which revalidates in Rust. The renderer also filters URL schemes in `urlTransform` as defense in depth before component replacement; the existing identity transform is removed without widening the GitHub link policy.

**Bounds.** Reads keep the existing 2 MiB initial and 32 MiB expanded budgets. Rendering is
allowed up to 2 MiB of text; larger expanded files show source only. MV-14 measures a pathological deeply nested fixture within that limit in a production build on the recorded reference machine. Parsing plus rendering must complete within 500 ms; if that fails, lower the render threshold to a measured passing value and keep source available. This timing is an acceptance target, not a measurement already performed.

**Sides.** Previews render the selected side. Commit and history read the previous side
from the first parent; local changes gain a `version` (`previous` | `saved`) and
`previous_path` on the worktree text read, reusing the image read's resolution; stash uses
its existing content sides.

**Amendment (2026-12-15, David).** After the file viewer was unified (`14245ca`), previews in
commits, file history and local changes show the saved side only, and a deleted file shows its
previous version; there is no previous/saved selector and no Render/Code toggle there. The
worktree text read keeps `version` and `previous_path` in the core and the IPC. Stash keeps
its content sides and its version selector. See MV-D28 in the v0.10 plan.

## Consequences

- Release notes and file previews share one audited surface; a fix applies to both.
- Documents that rely on inline HTML or images look incomplete by design; the source view
  remains one click away.
- Relative links and anchors are not navigable in previews or GitLab notes.
- Showing repository images is excluded by the resolved MV-G1; any future change would be a separate decision: it needs path
  resolution inside the repository, the v0.8 image reader and SVG isolation.
- The worktree text request contract grows, so bindings and IPC tests change.
