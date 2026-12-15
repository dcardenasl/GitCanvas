# ADR 0019: Repository creation and connection

## Status

Accepted and implemented — 2026-12-09. Published in v0.10.0 (the release absorbed the v0.11 scope on 2026-12-15; see the roadmap scope log). Approved by David with the [v0.11 implementation plan](../plan/2026-12-09-v0.11-implementacion.md)
(decisions CR-D1–D15). Gate CR-G1 is resolved: no new token scope is requested and the
organization list does not use `/user/orgs`.

## Context

Up to v0.10 the GitHub REST client only reads: it verifies the token with `GET /user`, lists
repositories with `GET /user/repos` and reads releases. Git writes are limited to fetch, pull,
push and clone, and the GitHub token is already offered to `github.com` over HTTPS for push
(ADR 0003, ADR 0016). v0.11 adds the first REST write (creating a repository), the first
change to repository configuration (adding `origin`) and repository initialization.

ADR 0016 requires a David decision before any PAT permission is expanded, and it forbids
`/user` for GitLab. GitHub has used `/user` since v0.9 to verify the token.

GitHub's documentation (checked 2026-12-09) states that creating a private repository needs
the classic `repo` scope, that `auto_init` defaults to false, that `GET /user/orgs` needs
`read:org` or `user`, and that 422 means "Validation failed" without naming duplicates.
Repository name rules are not documented.

## Decision

**Creation is GitHub only**, in the token's account (`POST /user/repos`) or an organization
(`POST /orgs/{org}/repos`), with the existing classic token. No second token and no new scope
is requested. Missing permission is reported as such (403) and never retried automatically.

**Repositories are created empty and private by default**: `auto_init: false`, `private:
true` unless the user chooses public. The 201 response's `name`, `full_name` and `clone_url`
are the truth after creation.

**No duplicate creation.** `GET /repos/{owner}/{name}` runs before every create. An existing
repository is offered for connection instead. A 422 triggers one recheck; nothing is
retried and no state is persisted between attempts.

**Owner information is bounded.** Account and organization data are requested only when the
create dialog opens, are not cached or written to disk, and feed no other view. By default
the organization list is derived from `/user/repos` owners, which needs no new scope, plus a
manual organization name. `/user/orgs` is not used because it requires `read:org`.

**Initialization writes no commit.** It uses the user's `init.defaultBranch`, or `main`, and
refuses a folder inside an existing work tree. The initialized folder is authorized like an
opened repository.

**Connecting only adds `origin` when it is absent.** HTTPS and SSH URLs are accepted, with no
embedded credentials. Only `github.com` URLs trigger a network check. Replacing a remote is
v0.11.

**The first push is explicit.** It pushes the current branch to `origin` under the same name,
without force or tags, and sets the upstream only after success.

## Consequences

- The app gains one REST write and one configuration write, both covered by the existing
  write lock and error taxonomy.
- A token with only `public_repo` can create public repositories but gets a clear 403 for
  private ones.
- An organization with no repositories visible to the token does not appear in the list
  until its name is typed.
- Repositories created by tests or manual verification cannot be deleted by the app, which
  never requests `delete_repo`.
- Partially supersedes ADR 0016's statement that the GitHub REST client only reads.
