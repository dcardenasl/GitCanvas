# Design

The application window in `docs/mockup.html` is the visual reference. Preserve its compact
Git workspace while carrying the GitCanvas orchid identity through purposeful UI accents.

## Surface and hierarchy

Dense desktop Git workspace: compact toolbar, 220px branch sidebar, flexible history
and a 310px inspector when a commit is selected. Sidebar width is bounded to 160–420px;
inspector width to 240–620px; history keeps at least 360px. The Tauri window minimum
is 940×600. One vertical scroll owner contains virtualized commit rows and their SVG
graph. Row height is 40px. Preserve horizontal space for the commit message; allow
horizontal graph scrolling for many lanes.

## Tokens

- Dark theme: background #10131a; sidebar #14161d; toolbar #12141b; controls #171a22; borders #262b38; text #d3d6e0.
- Light theme: background #f7f6f3; sidebar #f0efeb; toolbar #fbfaf8; controls white; borders #d9d6d0; text #25232c.
- Orchid remains the brand accent (#c4a3ff dark, #6941a5 light); selected rows use a subtle violet tint in both themes.
- Green and red identify added and removed code in diffs; the graph uses its own named eight-color palette with stable branch identities and a surface outline.
- Code colors: 13 semantic tokens (`--syntax-keyword`, `--syntax-string`, …), each defined
  in both themes and checked at 4.5:1 or more over plain, added and deleted rows. Added and
  deleted rows keep their green and red as a row surface and marker; the text itself uses
  the ordinary ink so the code, not the change status, carries the color.
- Brand artwork: the wordmark is white on the dark theme and near-black on the light one;
  the mark is shared. Files are exported at up to 4× their drawn size.
- Theme preference is window-level, persisted locally, defaults to dark, and can follow the operating system.
- Sans: `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, sans-serif. Code and
  SHAs: `ui-monospace`, JetBrains Mono, SF Mono, Menlo, monospace.
- Controls: 7px corner radius, 13px text, explicit hover/focus/disabled states.

## Interaction

Operate mode. Open repository is the primary entry. Branches and tags are navigation
into history, and selecting a commit reveals its metadata and diff. Errors and loading
states occupy their own region without replacing successful repository data. Keyboard
navigation, visible focus and descriptive accessible names accompany all controls.
Every label is translated and may grow by half in another language, so controls size
to their text; new components use logical CSS properties so the layout can mirror for
right-to-left languages. Window-level preferences (theme, language) live behind one
toolbar button so the toolbar stays on one row at the 940px minimum.

## Project navigation

A compact tab row sits above the toolbar. Its first tab is Home, always present and never
closable, draggable or starred; it shows the start screen without closing the project behind
it, and Ctrl+Tab walks through it. The rest of the row is the open projects. The active tab uses the ordinary surface,
favorites use the orchid star, and close, open and overflow controls retain the same
focus and hover treatment. Long names truncate inside the tab, with the full path in
the tooltip; duplicate names include their containing folder. Pointer dragging and
keyboard reordering share the workspace actions. Tabs show only writing, unverified
or inaccessible status, and the unverified mark stays quiet; inactive Git metadata is never
presented as current. A context menu on a tab lists close, close others, close to the right
and copy path; entries show their shortcut in a quiet `kbd` and group with separators. The
open menu groups folder and GitHub actions apart from favorites, recents and reopening the
last closed tab. While a folder is dragged over the window, a centered notice invites to
drop it.

Home exposes folder opening, GitHub, favorites and recent projects; the opening menu keeps
only the actions. On the empty screen a 180px logo, one line of guidance and the two actions sit
above a single centered column (at most 40rem) shared by both lists; the toolbar keeps only
the mark so the name is not repeated. Each list is one bordered group of plain rows, a name
over a one-line monospace path (truncated, full path in the tooltip), with an icon-only remove
button on recents and the favorite star always in the last slot. No cards or modal. Recovery replaces the inaccessible repository
view with Retry, Locate and Close. Storage errors occupy a wrapping banner above the
workspace and retain their original diagnostic. All new styles use logical properties
and are checked in both themes at the 940×600 window minimum.

## File previews

Long lines wrap by default, and the toggle shows its pressed state with the accent. Code is
colored only for the registered languages and within the size budgets; everything else is
plain text and equally complete. See [ADR 0005](docs/adr/0005-syntax-highlighting.md) for
how to register a language.

## File history (v0.6 in dev)

Opening a file's history keeps the commit list in the sidebar, where the branch list is,
and puts the file's change in the picked commit in the centre, against its first parent.
The right inspector keeps showing that commit. Moving through the list with the keyboard
selects the commit and updates the centre at once. A rename names the previous path on its
row, a merge says it is compared with its first parent, and a lineage that stopped at the
rename budget says so on that row. Escape returns to the graph unless a menu is open.
Each history action is labelled with its file, so a screen reader can tell the rows apart.
The sidebar does not fold away while a file's history is open.

## Stash inspection (v0.7 in dev)

Saved stashes appear in a foldable sidebar section below worktrees. Selecting a row keeps
the graph visible and opens metadata in the inspector; choosing a file opens its bounded
diff in the centre. Four modes are available: All, Staged, Unstaged and Untracked. Previous
and saved sides are read on demand. Search spans the complete snapshot, and a selected
stash remains addressable by object id outside the current page or search. The inventory is
shared across linked worktrees, while selection and navigation are per tab. Only folding
persists. Inspection does not write to Git; closing it restores the graph selection and focus.
When the base commit is already among the loaded rows, a compact Orchid stash chip with
a unique-object count sits after reference labels and before the commit message. It adds
no graph node or connector. Activating it opens a bounded anchored popover; choosing an
entry opens the existing stash inspector and leaves graph selection and position intact.
The chip remains visible on narrow rows while the commit message truncates. Its active
group uses a subtle Orchid fill. Unknown base commits have no canvas marker; the sidebar
inventory remains complete. See ST-9 in the v0.7 plan.

Actions on a list item live in that item's three-dot menu, never as text buttons beside
it. A stash row, the section header and the stash inspector each carry one three-dot
button (`aria-haspopup="menu"`) that opens the same context menu as a right click or
Shift+F10: apply, apply and remove, and, in a separate group, discard (which still asks
first); the header offers saving changes as a stash. Results, undo, create-branch and
dismiss show as one compact line of text links, not block buttons.

## Image previews (v0.8 in dev)

The selected image occupies the existing centre file viewer, while the inspector and
history navigation keep their current positions. Binary images open in image mode after
their format is confirmed; supported images can also be selected beside Changes and
Whole file. Added/deleted files show their one available side; modified files show
Previous and Saved side by side, with an optional reveal slider. Controls expose fit or
actual size, dimensions and byte size. Oversized images offer an explicit bounded
expansion. The same surface is used by commit, history, local-change and stash readers.
Labels are translated in English and Spanish; sliders and playback are keyboard
operable, and animated images begin paused when reduced motion is enabled. See ADR 0010.

## Platform behavior

The product is a desktop Tauri application for macOS, Linux, and Windows. The layout is
designed for the 940×600 minimum window; there is no separate responsive web or mobile
layout. No decorative cards, marketing header, fake traffic lights or mock profile
identity.

## Branch appearance (v0.4 in dev)

Branches have named, theme-paired colors shared by their configured upstream component.
Color dots appear beside branch names and row badges. HEAD, visual main and remote
default use separate markers and accessible labels; inspecting does not change them.
Every branch has a visible action menu for appearance and existing eligible checkout.
A compact inline named palette uses native buttons, selected state and Escape/focus recovery.

Compact curves connect vertical lanes at the actual commit node. The visual principal
follows first parents in the leftmost reserved lane; side paths stay visible through
merges. Outlines are drawn before colored connections and nodes to preserve continuity.
Palette contrast is checked against normal and selected rows in both themes. No graph
animation, panel redesign, filtering or new repository mutation is added.
