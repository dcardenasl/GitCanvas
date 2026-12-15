# ADR 0016: Provider capabilities, isolated credentials and per-provider caches

## Status

Accepted and implemented — 2026-11-29. Published in v0.10.0 (the release absorbed the v0.11 scope on 2026-12-15; see the roadmap scope log). Approved by David and the Architect with the [v0.10 implementation plan](../plan/2026-11-29-v0.10-implementacion.md) (decisions MV-D10–D25). MV-1 confirms the documented API contract; MV-G3 is closed for that contract. No GitLab PAT `api`, `write_repository` or `read_user` scope is needed. Any later proposal to expand PAT permissions or in-app network reach requires a David decision. MV-G2 is resolved: no GitLab PAT for pull, push or cloning. Partially supersedes the credential callback scope of [ADR 0003](0003-scheduling-secrets-and-caches.md), the GitLab download size and redirect rules of [ADR 0012](0012-releases-tag-fetch-and-downloads.md), and the provider-scoped IPC identity rule of [ADR 0013](0013-release-asset-discovery-and-resolution.md). Other decisions, including GitHub cache v1 and download requirements, remain in force.

## Context

v0.9 reads release metadata from GitHub only. `ReleaseSource` has one variant, the
keychain holds one GitHub token (`dev.gitcanvas.github` / `personal-access-token`), the
libgit2 credential callback is shared by `pull`, `push`, `fetch_tag` and cloning and offers
that token only to `github.com`, the release cache lives in `releases/` with
`owner__name.json` entries, and downloads accept a fixed list of GitHub hosts. v0.10 adds
GitLab.com as a second, read-only provider with one account per provider. The roadmap asks
for a capability-based interface, local Git independent of provider REST, and no mixing of
accounts, servers or caches.

## Decision

**Capabilities.** Every release response carries the provider's declared capabilities
(`releases`, `remote_tag_detail`, `asset_download`, `asset_size`, `asset_digest`,
`prerelease_flag`, `upcoming_flag`). The interface renders actions from these flags and
never infers support from the provider name. A crate-internal `ReleaseProvider` trait is
implemented by the GitHub and GitLab clients and selected from `ReleaseSource`; IPC command
names do not change.

**Sources.** `ReleaseSource` gains `Gitlab { path }`, a project path of 2–20
validated segments including the project. Preserve project path case; official docs do not define normalization. Encode the full path exactly once as the project `:id` parameter. Only `https://gitlab.com` exactly is accepted (no userinfo, port or
subdomain), mirroring `is_github_https`. The remote selection rule is unchanged and applies
across providers. SSH and self-managed hosts answer `unsupported_source`.

**Data paths.** Git data still comes only from the local clone through libgit2. No
provider field feeds the graph, history or references.

**Credentials.** One keychain entry per provider. GitHub keeps its existing service and
account; GitLab uses `dev.gitcanvas.gitlab` / `personal-access-token`. A token is sent only
to its provider's exact API host for REST, never placed in a URL, and never returned over IPC. GitLab PAT uses `read_api` for REST; `read_repository` is needed only for explicit `fetch_tag` ([PAT scopes](https://docs.gitlab.com/security/tokens/access_token_scopes/)). Never require `api`, `write_repository` or `read_user`; do not call `/user` or expose a username. The UI reports that a credential is saved, and scoped resource requests distinguish invalid token from insufficient scope. Git credentials are offered only to the exact Git host in their allowed operation scope. The
credential callback takes an operation scope: the GitLab token is offered to `gitlab.com`
over HTTPS only during `fetch_tag`; `pull`, `push` and cloning keep v0.9 behavior unless
MV-G2 explicitly excludes those operations. Git HTTPS requires a nonempty username with the PAT as password. Each credential kind is still offered at most once.

**HTTP.** The GitLab client has a fixed base `https://gitlab.com/api/v4` (overridable only
by tests and the loopback E2E transport of [ADR 0014](0014-native-release-e2e-loopback-transport.md)),
the same timeouts and response bounds as GitHub, and no redirects for metadata. Downloads
follow at most five redirects; the token is sent only on the initial GitLab request and never on redirected requests, including redirects to the same host. GitHub keeps the fixed v0.9 download host list; GitLab has no host list and relies on the existing strict policy or the external opener. Only an exact same-project permanent release asset path is an in-app candidate. If the destination host cannot pass the existing strict policy, use the external opener. No CDN host list is confirmed; this bounds downloads only and does not block release/tag support or local Markdown. Asset size is optional only for GitLab: use Content-Length when available, otherwise require free disk space for the entire 1 GiB hard cap, enforced while streaming. GitHub still requires declared size. Paths reject traversal/encoded separators and other projects.

**Caches.** Caches are separated by provider. GitHub stays in `releases/` with its v1
format unchanged, so v0.9 offline data keeps loading. GitLab uses the sibling directory
`releases-gitlab/` with its own lock; entries are named by the SHA-256 of the
validated path and record their source, which is checked on load. Eviction enumerates both roots and enforces the existing aggregate 50-repository / 20 MiB budget, including GitLab entries.
Because eviction may delete files in either root, every write takes both cache locks in a
fixed order: the existing `releases/.cache.lock` first, then `releases-gitlab/.cache.lock`,
creating both roots if needed, and releases them in reverse order. Reads take only their own
root's lock and never acquire another while holding it, so no wait cycle exists, and no
file is deleted from a root whose lock is not held. The first lock is the same file v0.9
uses, so a concurrent v0.9 writer is excluded from a v0.10 eviction; v0.9 still evicts only
its own root, an accepted limit. Eviction orders candidates by modification time, then
provider (GitHub first), then name, and never removes the entry being written. The
implementation must test exclusion across threads and processes rather than assume the
semantics of the current file-lock mechanism; if handles in one process do not exclude each
other on a supported platform, a process-wide mutex is taken first, in the same order.

**Identity and compatibility.** GitHub `ReleaseInfo.id` remains `u64`, including its numeric
representation in version-1 cache files. Internal dispatch uses
`ReleaseKey::Github(u64) | Gitlab(TagName)`; only IPC uses provider-scoped strings. GitLab
tags are validated and bounded to 1,024 bytes, then encoded as one URL component.
`link:<id>` accepts canonical positive decimal IDs; `source:<format>` accepts only `zip`,
`tar.gz`, `tar.bz2`, or `tar`. Backend validation rejects malformed identities before any
request. GitLab never receives a synthetic numeric ID; its key is the tag.

**Records and list projection.** `ReleaseInfo` stays the GitHub core record: same fields,
`id: u64`, and the element type of the version-1 cache; it gains no fields, so the v1 file
shape is unchanged in both directions. The outer `StoredReleaseData` wrapper has
`deny_unknown_fields` and receives no new fields. Nested `ReleaseInfo` does not deny unknown
fields, but remains unchanged here as well: `upcoming` lives in the projected DTO, not in
the v1 cache. GitLab has its own record (`GitlabReleaseRecord`),
persisted only under `releases-gitlab/` with its own versioned schema. Release lists use a
new provider-neutral DTO, `ProviderRelease { key: ReleaseKey, tag_name, name, notes,
html_url, prerelease, published_at, upcoming }`, built only by projection from either
record (GitHub: `Github(id)`, `upcoming = false`; GitLab: `Gitlab(tag)`,
`prerelease = false`). `ReleaseListEntry::Release` carries `ProviderRelease` instead of
`ReleaseInfo`; list entries are not persisted, so this does not touch the cache. The IPC
`ReleaseInfoIpc` is built from the DTO: `id` is GitHub's canonical decimal (as in v0.9) or
the GitLab tag, interpreted with `source`, and it gains `upcoming`. GitHub cache v1 is not
migrated or rewritten with string IDs.

## Consequences

- Adding a provider means implementing the trait, a host check, a keychain entry and a
  cache root; the interface needs no provider-specific branches beyond labels.
- Two tokens exist; forgetting one never affects the other. Users with private GitLab
  projects may still need external credentials for `pull`/`push` because MV-G2 excludes them.
- GitLab assets without known size show indeterminate progress, and assets hosted outside
  `gitlab.com` open in the browser instead of downloading in the app.
- The GitHub cache path and token location do not move, so upgrading from v0.9.0 strands
  nothing.
- Multiple accounts per provider and self-managed servers will require extending the
  keychain account and cache naming; this ADR deliberately keeps one account per provider.
