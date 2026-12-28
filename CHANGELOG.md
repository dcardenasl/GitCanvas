# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.11.0] — 2026-12-28

### Added

- **Stash writes** — save, apply, apply-and-remove and discard stashes, and create a branch from a stash. Applying is simulated first and refused, with nothing changed, when it would conflict or overwrite local work.
- **Local branch writes** — create, rename and delete local branches, and save changes as a stash before switching. Branches held by another worktree are protected.
- **Undo for removals** — discarded stashes and deleted branches are kept in a local recovery record (the latest 20, under `refs/gitcanvas/recovery/`) while Git still keeps their objects. Everything is local; no network.

### Changed

- Stash dates use the same format as the history, and the stash inspector's close button matches the release detail.
- The toolbar shows the connected remote in one row, and only `origin` in narrow windows.

### Fixed

- A repository without a GitHub or GitLab remote no longer shows its releases section as an error.
- Plural forms and the untranslated "parent" label in Spanish.
- Stash dialogs, filters and the message for a branch held by a worktree.
- Looking up saved account tokens no longer blocks history loading.

### Security

- Updated `zbus` to 5.19.1 (RUSTSEC-2026-0724) and `git2` to 0.22 (RUSTSEC-2026-0706).

### Verification

- Verified on macOS only. One end-to-end case (stash reading at 940 by 600) failed intermittently in the past and its cause is not identified; Windows and Linux have only the CI run. See the [verification](docs/verification/v0.11.md).

## [0.10.2] — 2026-12-21

### Fixed

- **Remote setup and first push** — an opened repository without an `origin` can now connect one, and a branch with commits but no upstream can be published once after an explicit confirmation, from the workspace itself. The connection never replaces an existing origin, the push sends only the confirmed branch and its tracking is saved only after the remote accepts it. Covered with local temporary repositories and the native macOS E2E; creation and push against a real GitHub account (CR-G2) remain unverified.

## [0.10.1] — 2026-12-18

### Fixed

- **`NewRepositoryDialog`** — move the New repository action into the Home screen actions and the TabBar open menu, defer local `git init` until confirmation, offer explicit local-only and GitHub modes, fold manual organization input into the Owner selector, allow inline GitHub token entry on auth errors, and add dedicated logical CSS layout and keyboard navigation.
- **`AccountsControl`** — display a clean connected state with Change and two-click Forget confirmation, add direct token-creation links for GitHub and GitLab, show real error diagnostics, and invalidate provider caches on credential updates.
- **`GitHubPicker`** — avoid the token-form flash while checking credentials, add instant search, owner/visibility filters, refresh, local open/recent status badges, two-click Disconnect confirmation, calmer row actions, and a guided GitHub token link.
- **`RemoteControls`** — present remote connection inside a dedicated dialog that lets signed-in users pick a GitHub repository directly in addition to manual HTTPS/SSH URLs.

## [0.10.0] — 2026-12-15

### Added

- **New repository** — initialize a local folder as a Git repository without a commit, create an empty private-by-default GitHub repository in your account or an organization, or connect a folder with no `origin` to an existing remote (HTTPS or SSH). A creation that already exists is offered as a connection instead of being repeated. Tested against a simulated GitHub API only; real-account creation is still unverified.
- **First push** — after a remote is connected and the branch has a commit, push it explicitly with a confirmation and set its upstream. Nothing is pushed automatically.
- **GitLab release details** — show release metadata and assets according to each provider's capabilities, with contextual access recovery and external asset links.
- **Markdown preview** — render `.md` and `.markdown` files directly from the file toolbar in commits, file history, local changes, and stashes, with syntax highlighting for supported fenced code blocks.
- **Local file comparisons** — read the previous text version of staged and unstaged changes, including typed outcomes for unavailable content.

### Fixed

- **`PreferencesMenu`** — use compact token fields and consistent button styles for GitHub and GitLab accounts.
- **File viewer toolbar** — keep view controls in the same order and fit the available pane width across commits, history, local changes, and stashes.
- **Local changes** — refresh staged and unstaged diffs from backgrounded windows when Git changes externally.
- **Typed omission notices** — binary, conflicted, intent-to-add and no-previous files show a specific notice instead of stale or unrelated text, and large files keep their expansion control.
- **Release detail focus** — restore keyboard focus after closing a release detail even when WebKit suspends animation frames.
- **Release panel** — show the cache and rate-limit times of release data as readable dates instead of raw Unix timestamps.

## [0.9.0] — 2026-11-23

### Added

- **Release inspection** — browse compact release rows, read Markdown notes and inspect downloadable assets in the central view; mark the latest known stable release.
- **Tags and releases** — browse GitHub release notes and see which release tags are available in the local repository.
- **Release note links** — open explicitly selected HTTPS links from Markdown notes in the system browser, with native URL validation and no in-app navigation.
- **Release actions** — fetch release tags and download assets with progress, cancellation and contextual access recovery.
- **Author panel** — search repository authors and navigate their commits with keyboard controls.
- **Author emphasis** — focus the commit graph and table on one contributor without hiding history.

### Changed

- **Sidebar sections** — fold Authors and Releases with per-worktree preferences and consistent controls.
- **Repository writes** — serialize checkout, pull and push across linked worktrees and report when another write holds the repository lock.

### Fixed

- **Workspace tabs** — keep project tabs readable when many projects are open and reveal the selected project in the tab row.
- **Release panel** — keep release rows compact and render notes, tag availability and assets in the central detail view.

## [0.8.0] — 2026-11-15

### Added

- **Image preview** — compare supported image versions in commits, history, local changes and stash.

### Fixed

- **Commit tree image preview** — open supported images from the complete commit tree and show their saved version.

## [0.7.0] — 2026-11-09

### Added

- **Stash inspection** — browse and search saved states, inspect net, staged, unstaged and untracked changes, and read previous or saved files without modifying Git; linked worktrees share the inventory while each tab keeps its own inspection.
- **Stash graph markers** — see each unique stash object on its loaded base commit row and open the existing inspector from an accessible, bounded picker.

### Fixed

- **File previews** — enforce diff and content byte budgets after UTF-8 replacement so malformed text cannot exceed the viewer's limits.

## [0.6.0] — 2026-11-01

### Added

- **File history** — open the commit history of a file from the commit inspector or the local changes list, follow it through renames, and jump to any listed commit in the graph. Keyboard arrows, Home, End and Page keys move between commits.
- **Deleted files** — a commit that deleted a file can show the version before the deletion, read from its parent, in the file view.

## [0.5.0] — 2026-10-26

### Fixed

- **Context menus** — keep menus open when focusing their first item scrolls the underlying view on WebKitGTK.
- **Update checks** — report a network or release-service failure accurately and keep the retry action available instead of claiming the installed version is current.

### Added

- **App updates** — check GitHub releases for signed updates and install them with a restart from Preferences.
- **Linked worktree inventory** — read shared Git metadata for worktree roots, HEAD and lock state, with refresh notifications from the active repository.
- **Reference filters** — filter the complete commit history by selected branches, tags and HEAD, with per-worktree saved selections, search terms and stable pagination scopes.
- **Reference explorer** — browse nested branches and tags, toggle their history visibility with eye controls, fold groups, and use contextual help; remember folded groups and folders per worktree across restarts.
- **Worktree panel** — inspect and open linked worktrees, identify occupied branches, and group contiguous repository tabs without changing their global order.
- **Reference sidebar** — search and organize branches and tags with virtual folders, bulk selection, undo and a temporary diff-panel shortcut.
- **Shared graph preferences** — share branch colors and the visual main branch across validated linked worktrees while migrating existing preferences atomically.

### Changed

- **Update settings** — show the installed version and clarify update status and recovery actions.
- **Reference sidebar** — align visibility and action controls in stable columns and use a compact worktree badge with the full path available on hover.
- **Feature loading** — load the GitHub picker and file diff viewer only when those views are opened, keeping their code out of the initial application bundle.

## [0.4.0] — 2026-10-19

### Fixed

- **Branch curves** — keep the same compact join for every branch sharing a base, including an adjacent tip; simplify only connections that actually detour.
- **Merge connections** — connect adjacent commits directly without bending through a temporary lane and back.
- **History reference labels** — keep the color dot a fixed size and truncate only the name with an ellipsis, list tags first, always show at least one label without reserving empty space, and collapse overflow into a `+N` menu that copies any hidden name.

### Added

- **Branch appearance** — choose a named branch color and visual main branch from each branch menu; preferences survive closing projects and restarting, independently for each worktree.

### Changed

- **History memory** — obsolete history walks are released when references move, while unchanged roots reuse their loaded pages.
- **Branch graph** — branch colors remain stable across pages and restarts, the visual main branch keeps the leftmost lane, and compact curves join at the actual destination commit.

## [0.3.1] — 2026-10-14

### Fixed

- **macOS installer** — the app opened from a downloaded `.dmg` was reported as damaged because its signature did not cover the bundle; it is now sealed, so the usual first-launch steps in the README are enough.

## [0.3.0] — 2026-10-14

### Added

- **Home tab** — the first tab is always Home: the start screen with open, clone, favorites
  and recent projects. Go back to it at any time without closing the project you were in.
- **Project tabs** — keep several projects open at once in ordered tabs. Drag or use the keyboard
  to reorder them, and use the open and overflow menus to switch. Your tabs and where you were in
  each one come back when you reopen the app.
- **Tab context menu** — right-click a tab (or press the menu key) to close it, close the other
  tabs, close the tabs to its right, or copy its path.
- **Reopen closed tab** — brings back the most recently closed tab with its selection and search
  (Ctrl+Shift+T, ⇧⌘T on macOS, or the open menu).
- **Drop a folder** — drag a folder onto the window to open it as a project in a new tab.
- **Favorites and recent projects** — pin projects and pick from the last twenty from the open menu
  and the start screen. Entries whose folder is gone can be removed.
- **Missing projects** — a tab whose folder disappeared stays open so you can retry, locate the new
  folder, or close it. If saving your workspace fails, the app tells you and keeps working.
- **macOS menu** — open and close a project with the native shortcuts, and reopen a closed tab.
- **Syntax highlighting** — diffs and whole-file views color CSS, JavaScript, JSON, JSX, Markdown,
  HTML, PHP, Rust, TypeScript and TSX. Large or unknown files stay readable as plain text and
  never freeze scrolling.

### Fixed

- **Start screen** — the logo is smaller and the toolbar no longer repeats it; favorites and
  recent projects share one centered column with a path on each row and a compact remove button.
  The oversized Back button is gone, replaced by the Home tab.
- **Quitting** — the app now closes even if its window stops responding, instead of hanging.
- **History table** — the commit summary stays readable at the minimum window size with both
  panels open; the hash, then the author's name, then the date drop out as the table narrows.
- **Cloned repositories** — a clone that an open tab is using is never removed to make room for
  another, including repositories shared through external worktrees and tabs you have not
  visited yet.
- **Project menus** — long menus stay inside the window and scroll without closing, including
  with the keyboard.
- **Library views** — going back returns to the tab you were on, and long project lists scroll.
- **Restored tabs** — the inspector keeps a restored commit even when it is outside the loaded
  history, and reports when the commit no longer exists.
- **Error recovery** — restarting after an error waits for any repository change in progress
  before relaunching.

### Changed

- **Memory use** — closed tabs release their data, and only the active tab plus the five most
  recently used inactive ones keep theirs in memory.
- **Logo** — uses the final artwork and picks the high-contrast wordmark for the active theme;
  the files are about 60% smaller.
- **Diff wrapping** — long lines wrap by default, and the wrap toggle shows when it is on.
- **Diff colors** — added and deleted rows keep their green and red background while the code uses
  the normal text color, so it stays readable in both themes.

## [0.2.0] — 2026-10-12

### Added

- **`PreferencesMenu`** — a toolbar button groups theme and the new language choice
  (System, English, Spanish). System follows the operating system and falls back to
  English, the choice is remembered, and switching is immediate without losing the
  open repository or selection.

### Changed

- **Interface text** — every label, message, tooltip and accessible name now comes
  from per-language catalogs, with dates, numbers and plurals formatted for the
  active language instead of fixed Spanish.
- **Error messages** — failures show a translated summary and keep the backend's
  original English diagnostic in an expandable, copyable detail.
- **Pull and push notices** — they wrap instead of being cut off with an ellipsis, so
  an error message can be read in full.

### Fixed

- **Toolbar layout** — at the 940 px minimum window the toolbar could widen the
  window and scroll sideways; it now stays within the window, and the search field
  and a long repository name give way before the buttons do.

## [0.1.0] — 2026-10-08

### Added

- **Read a file in full, not only what changed.** The centre panel switches
  between the patch and the file as it stands at that commit, with the same
  binary and size guards. A commit that deleted the file does not offer it.
- **Numbered diff lines.** Both revisions are numbered from the hunk headers,
  so the numbers are the file's rather than the row's position on screen, and
  long lines can be wrapped instead of scrolled.
- **Copy from the commit list.** Right-click a commit to copy its short hash,
  full hash, message or author.
- **The sidebar steps aside while a file is open**, giving its width to the
  code; a toolbar control brings it back.
- **Commit search.** Find a commit by message, author or abbreviated hash from
  the toolbar or with Cmd-F; Enter walks the matches and the count says how
  many there are. It searches the history already loaded, and says so rather
  than implying it searched the repository.
- **Branch and tag badges.** Every commit a ref points at carries it on the
  row, with the checked-out branch in the accent colour, so where the branches
  are is visible in the graph instead of only in the sidebar.
- **Resizable panels.** Drag or arrow-key the dividers to set the sidebar and
  inspector widths; they are remembered between sessions and never let the
  history shrink below what a commit message needs.
- **File-by-file diffs.** Selecting a commit lists the files it changed in the
  inspector; choosing one opens its diff across the whole centre panel, where a
  unified patch has room to read. Escape or the back control returns to the
  graph.
- **Sidebar navigation.** Branches and tags are now controls: choosing one
  selects the commit it points at and scrolls the history there, loading more
  pages if that commit has not been reached yet. A tag resolves to its commit
  rather than to the tag object.
- **Branch actions.** Check out a branch, pull, and push from the toolbar.
  Checkout refuses when uncommitted work would be lost and names the files at
  risk; discarding them takes a separate, explicit confirmation. Push always
  asks first.
- **Open a repository from the command line.** `gitcanvas /path/to/repo` opens
  straight into that repository.
- **GitHub integration.** Sign in with a personal access token, browse the
  repositories it can reach, and clone one into an application-owned cache with
  live transfer progress. Clones are always complete: a truncated history would
  make the graph convincing and wrong.
- **Credentials stay in the operating system keychain.** The token is verified
  before it is stored, is used only inside the Rust engine, and never crosses
  the IPC boundary — the interface can ask whether one exists, never what it is.
- **Bounded clone cache.** Ten repositories or five gigabytes, whichever comes
  first, evicting the least recently used and never the one just opened.
- **Commit inspector.** Selecting a commit shows its author, full message and
  changed files, with a line-by-line diff against the first parent.

- **Diff guards.** Binary files and diffs beyond 2000 lines are reported as
  such instead of being rendered, and an oversized diff loads only when asked
  for, so a generated bundle cannot stall the view.
- **Commit graph.** The history view draws branch lanes and merge curves in SVG
  over a virtualized commit table, sharing one scroll container so the graph can
  never drift out of step with its rows. Lane colours are a deterministic
  function of lane index, so they never change between renders.
- **Resumable graph layout.** `layout(commits, previousState)` extends a
  topologically ordered stream without rewriting earlier rows, so loading the
  next page of history leaves the lanes already on screen exactly where they
  were.
- **Cursor-paginated history.** The view loads 500 commits at a time and
  requests the next page as the tail comes into view, so a repository with a
  hundred thousand commits opens as fast as one with fifty.
- **Repository navigation.** A native folder picker opens a local repository,
  and the sidebar lists local branches, remote branches and tags, marking the
  checked-out branch.
- **Git data engine** — Open canonical working repositories, including linked worktrees, and browse topological history with stable cursor pagination, local/remote branches and annotated tags.
- **Repository diagnostics** — Structured errors and rotating JSON logs report failures while Git operations run outside the UI thread.

- **Keyboard access to history and branch checkout.** Commit rows support Tab, arrow keys, Home/End, PageUp/PageDown and their context menu; local branches can be checked out from that menu without a mouse.
- **Localized application error fallback.** A render failure now shows a Spanish recovery screen with a restart action instead of leaving the window blank.
- **GitCanvas branding** — the toolbar shows the mark beside the repository name, the
  empty state shows the full logo, and the application icons are the new ones.
- **Choose dark, light or system appearance.** The window-level preference is
  saved locally, defaults to dark and follows operating-system changes when
  system appearance is selected.
- **Browse changed files as paths or a directory tree.** Commit and working-tree
  panels share the same view switcher; commit trees can include unchanged files
  and load directory contents in bounded pages while retaining change status.
- **Local changes are a bounded, live view.** Staged and unstaged changes plus
  new non-ignored project files share one revisioned snapshot, paginated
  summaries and on-demand diffs and contents. Native observation listens only
  to Git metadata, protected by generation tokens and backed by a visible
  fingerprint fallback, so ignored files cannot degrade the repository view.
- **Local reads are confined and typed.** Traversal and external symlinks are
  rejected, disk reads use a stable stat/read/stat policy, and binary, UTF-8,
  stale-read and resource-limit outcomes cross IPC as explicit errors.

- **Switch branch from the sidebar.** Right-click a local branch and choose "Cambiar a
  …". A checkout that would lose local changes asks first, exactly as the backend
  guard has always required.

### Fixed

- **The window keeps up with the repository.** Commits, branches and tags made
  anywhere else now appear without reopening: the repository's metadata is
  watched, coming back to the window re-reads it, and a refresh control covers
  the cases where a watch cannot be established.

- **The system folder panel is pre-initialised at startup**, so the first
  "open repository" no longer pays for AppKit loading its frameworks while the
  interface cannot repaint.
- **Opening a repository shows it is working.** The button now reports the wait
  while the system's folder panel comes up, cannot be clicked into opening a
  second one, and starts in the directory it last opened.

- **The history no longer reflows when a commit is selected.** The inspector
  column is reserved from the start, so choosing a commit stops shrinking the
  list by 310px and redrawing the graph under the cursor that just clicked.
- **File paths read at any width.** The list leads with the file name and
  follows with a dimmed directory, instead of truncating the path from the left
  and running a half-cut directory into the name.
- **The window says which repository it is showing**, so two of them are
  tellable apart.
- **Commit rows read properly to a screen reader.** Each row is named
  explicitly instead of leaving the browser to concatenate its cells, which ran
  the hash straight into the date.
- **Commit rows no longer sit under the graph.** Rows were drawn from the
  window's left edge, so the lane lines overlapped the first characters of the
  message; rows now start past the graph column's width.
- **Collapsing a panel no longer misaligns the layout.** A hidden sidebar or
  inspector kept its grid column instead of closing it up, so the panels next
  to it drifted out of step with the columns they were assigned.
- **Neutral Spanish across the interface.** Copy written with Argentine voseo
  ("Abrí un repositorio") now reads in the neutral form ("Abre un
  repositorio").

- **Repository watcher startup** — change events are subscribed before watching begins, stale starts get unique generations, and degraded states show safe Spanish summaries.
- **Diff and history errors** — file expansion uses one shared state, local file reads wait for a revision, and a failed history page can be retried without hiding commits already loaded.
- **Diff content beginning with dashes** — hunk lines that resemble file headers now remain visible as additions or deletions.
- **GitHub token setup** — surrounding whitespace is removed before verification and storage, while keychain read failures now reach the interface as errors.
- **Repository listing waits** — GitHub discovery uses the read gate, and queued Git operations now return a clear timeout after 30 seconds.
- **Repository watcher lifecycle** — changing repositories or closing the watcher invalidates older starts, and watcher disposal runs off the async thread.
- **Pull and history safety** — fast-forwards update the branch only if its prior target still matches, and over-budget history walks cannot stall cache insertion.
- **Remote operation errors** — authentication, network failures and repository conflicts now have distinct backend and Spanish interface messages.
- **Large Git blobs** — initial reads and explicit expansions now check the recorded blob size before requesting its content, in both commit and staged-file views.
- **GitHub clone cache** — concurrent clones serialize per repository, abandoned staging directories are cleaned safely, and retention preserves the repository currently open in the app.
- **GitHub repository discovery** — API calls have bounded connection and request times, rate limits are identified, and the picker says when the 1,000-repository cap is reached.
- **Repository watcher classification** — metadata events are classified relative to the Git metadata directory, so a parent folder named `refs` cannot trigger a false refresh.
- **Local worktree file reads** — symbolic links and `.git` paths are rejected, and the opened file identity and canonical location are checked before and after reading.
- **Commit diffs** — changed-file lists now return summaries and load only the selected patch, with explicit per-file and file-count limits for large commits.
- **Reading a local file** — editing the file (or staging it) while its diff was open
  closed the view, because the read was refused as stale and any failure closed it. The
  view now takes the new revision and reads again, while other read failures stay visible
  in the selected file view. A local-changes listing torn by an edit that lands while it
  is being read is read again instead of leaving the view on the previous revision.
- **Error messages** — failures from the engine are introduced by a Spanish summary of
  their kind instead of appearing as raw English text in an otherwise Spanish interface.
- **Push confirmation** — the dialog now names the checked-out branch instead of the
  repository folder, and Push stays disabled on a detached HEAD.
- **`clone_github_repository`** — every repository now gets its own cache entry
  (`owner__name`), so two names that differed only by a separator no longer share a
  folder and serve the wrong history. A cached entry cloned from another remote is
  replaced, clones land atomically, and only `https://github.com` URLs that match the
  repository are accepted.
- **`pull_fast_forward`** — the working tree is updated before the branch moves, so a
  pull that local changes block leaves everything as it was, and it follows the branch
  the local one actually tracks instead of assuming both share a name.
- **`push_current_branch`** — a push the remote refused is no longer reported as
  pushed: the remote's tip is compared first and any per-ref rejection becomes an
  outcome or an error. A branch pushes to the name it tracks.
- **GitHub token** — offered only to `https://github.com`, once per kind, so a remote
  on another host never receives it and a rejected token cannot loop.
- **Content security policy** — the window now ships a strict CSP (no inline or remote
  scripts, only the IPC bridge as a network target), and the GitHub API address can no
  longer be redirected through an environment variable.
- **`Too many open files`** — reported as a typed `ResourceExhausted` error and retried
  from one place, instead of four copies matching on message text.
- **Git operation scheduling** — pushes, pulls and clones no longer share a gate with
  history reads, so a slow network operation cannot freeze the window, and only
  idempotent reads are retried.
- **`get_commits`** — the ordered history is cached up to 2,000,000 commits (it was
  100,000), so paging through a large repository slices a list instead of repeating
  libgit2's full traversal for every page.
- **History graph** — the layout is computed once and extended page by page (it was
  recomputed from the first commit twice per page), so scrolling deep into a large
  repository stays smooth.
- **Local-changes polling** — the wait between fingerprint reads scales with how long
  the last one took, so a very large working tree no longer keeps the machine busy
  checking it every five seconds. The watcher status also follows the repository it
  belongs to instead of carrying over from the previous one.
- **`get_worktree_snapshot`** — pagination cursors are bound to the revision they were
  read from and are refused as stale once the changes move on.
- **Local changes over 250 files** — the inspector listed only the first page and
  counted only what it had loaded. It now shows the real totals and loads the rest on
  request.

### Changed

- **Localized Git actions.** The toolbar, action notices, worktree label and GitHub token
  field use Spanish; repository opening uses the shared error summary.
- **Core diff and refresh limits.** Per-file statistics no longer allocate a `Patch` for
  every changed file, worktree revisions use incremental metadata hashing, invalid page
  sizes are rejected, and watcher events flush after at most two seconds.
- **Live repository reads and watchers.** Transient `Too many open files` errors
  retry with backoff, macOS's low Finder-launched descriptor limit is raised when
  permitted, concurrent Git operations are bounded, and degraded watcher recovery
  backs off to prevent resource exhaustion.
- **Project presentation and licensing.** The README, repository assets and package metadata now present GitCanvas as a cross-platform MIT-licensed desktop client.

### Known limitations

- **Merge diffs cover the first parent only.** A combined diff is a materially
  harder problem and is out of scope for this release; the inspector says so
  explicitly whenever it is showing one.
- **Pull is fast-forward only.** Anything that needs a real merge is reported
  with both branch names, not resolved automatically — creating a merge commit
  from a button has correctness implications that deserve a deliberate decision.
- **Push is never forced.** A rejected non-fast-forward push is explained, never
  retried with force: the remote having commits the local branch does not is
  exactly the case where forcing destroys someone else's work.

[Unreleased]: https://github.com/dcardenasl/gitcanvas/compare/v0.2.0...dev
[0.2.0]: https://github.com/dcardenasl/gitcanvas/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/dcardenasl/gitcanvas/compare/6c8b765...v0.1.0
