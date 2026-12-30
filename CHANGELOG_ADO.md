# Changelog — Markdown PR — Azure DevOps PR Comments

All notable user-visible changes to the Azure DevOps browser extension are recorded here. Versions follow SemVer.

## [Unreleased]

## [1.5.0] — 2026-12-23

### Added

- **Reply and resolve an inline conversation in one step.** In Markdown Preview, you can still reply without resolving or resolve without writing a reply.

### Changed

- **The sidebar opens at the top center by default**, leaving more room for the file you’re reviewing. If you've moved it, your position stays put. Press **Shift+T** to return it to the default position.
- **The book button keeps the sidebar collapsed.** It opens Markdown Preview if needed and gets Outline ready for when you expand the sidebar. The compact bar shows **Loading…** while Preview opens and gets ready for review. Press **B** to open Outline and expand the sidebar immediately.
- **The sidebar can no longer be closed by accident.** The close button and the floating button that brought the sidebar back are gone. Collapse the sidebar to a compact bar that keeps change and thread navigation in reach. If you had hidden the sidebar before, it now comes back collapsed. The bar only widens to show the loading message while loading.

### Fixed

- **The sidebar now opens on pull requests that use a `visualstudio.com` organization address.** Changes, Threads, and Markdown Preview work without switching to a `dev.azure.com` link.
- **The sidebar remembers its smaller size.** After you resize the expanded sidebar, it keeps the new size when you collapse and reopen it or reload the pull request.
- **Comments land on the right line when text mentions names with underscores.** Paragraphs in Preview that include inline code or words like `snake_case` no longer send new comments to a later line, and the paragraphs after them stay correctly placed too.

## [1.4.0] — 2026-09-23

### Added

- **Copy a direct link from any rendered comment.** The comment-header action copies the same comment-specific destination used by Azure DevOps and confirms whether the link reached the clipboard.
- **Copy any rendered comment as Markdown.** The new comment-header action copies only the original Markdown body, preserving formatting for reuse without adding generated attribution or links.

## [1.3.0] — 2026-09-21

### Added

- **Table comments now identify their exact row.** A persistent marker appears on each table row with review threads; when several conversations share a row, the marker shows their count and cycles through them by mouse or keyboard.
- **Code comments now identify the affected lines.** Persistent markers appear beside commented lines in fenced code blocks; shared lines show the conversation count and let you cycle through each thread by mouse or keyboard.

### Fixed

- **Threads disappear after their final comment is deleted.** Empty conversations no longer remain in Preview, sidebar totals, or keyboard navigation as distracting **0 comments** entries; threads with an undeleted reply remain available.
- **Preview now highlights changed sections accurately from start to finish.** Added and modified paragraphs, headings, and list items keep the correct color across the whole section, while adjacent unchanged content remains clear—even after Preview refreshes itself.

## [1.2.0] — 2026-09-17

### Added

- **Changed content is now visible directly in Markdown Preview.** Added sections use a green highlight, modified sections use a warm warning highlight, and completely new files receive a subtle **NEW FILE** marker without tinting the entire document.
- **Mention teammates while reviewing rendered Markdown.** Type `@` in a new comment, reply, or edit to search for people—including multi-word names—and select them with the keyboard or mouse. Posted conversations and the Threads sidebar show readable names instead of identity codes.
- **Loading progress remains clear when the sidebar is collapsed or still gathering review data.** The compact header shows **Loading…**, while expanded Changes, Threads, and Outline panes describe what they are loading instead of briefly showing an empty state.

### Changed

- **The extension is now named “Markdown PR — Azure DevOps PR Comments.”** The shorter name identifies Azure DevOps sooner in browser and store displays; existing installations update automatically with no action required.

### Fixed

- **Comments on list items now stay attached to the selected bullet.** The comment button is also centered on the bullet's first rendered line, including list items with nested content.
- **Cross-file Outline navigation now keeps the selected section centered in the sidebar.** After opening a heading in another Markdown file, the Outline stays with that destination and shows nearby sections for context instead of returning to the top.

## [1.1.0] — 2026-09-15

### Added

- **Start rendered Markdown review from any pull request Files page.** Choose **Open Markdown Preview**, and the extension opens the selected Markdown file—or an available changed Markdown file when necessary—in Preview automatically. Changes, Threads, and Outline remain ready as you move between files.

### Fixed

- **Switching directly between pull requests now shows the new pull request's review data.** The extension refreshes the page once so Changes, Threads, and Outline are rebuilt for the newly opened pull request instead of retaining previous items.

## [1.0.0] — 2026-08-28

### Added

- **Review rendered Markdown directly in Azure DevOps pull requests.** Hover paragraphs, headings, list items, table rows, and code blocks in Preview mode to add real Azure DevOps review comments without switching back to source diff.
- **Create precise single-line and multi-line comments.** Drag between rendered blocks to select a range, or target an individual line inside a fenced code block; the selected range stays visibly marked beside its thread.
- **Read and manage review threads inline.** Existing conversations appear next to the rendered section they belong to, with reply, resolve, reopen, edit, and delete actions available in place.
- **Write comments with Markdown tools and Preview.** The editor includes formatting controls, Write/Preview tabs, automatic textarea growth, keyboard submission, and safe cancel behavior.
- **Navigate the full pull request from one sidebar.** Changes, Threads, and Outline tabs provide file-grouped cards, current-item highlighting, unresolved filtering, previous/next controls, and keyboard shortcuts.
- **Scan every Markdown change across the pull request.** Changed sections are grouped in Azure DevOps file-tree order, with current-file progress and pull-request totals. New, deleted, and renamed Markdown files receive clear summary cards.
- **Browse headings from every changed Markdown file.** The Outline shows the pull-request-wide document structure, section thread counts, cross-file navigation, per-heading folding, and Fold H1/H2/H3/Expand all controls.
- **Collapse long rendered sections.** Heading chevrons hide content until the next heading at the same or higher level, helping reviewers focus on unfinished sections.
- **Use a complete keyboard workflow.** Switch tabs with `1`/`2`/`3`, open Outline with `b`, toggle/reset the sidebar with `t`/`Shift+T`, walk threads with `j`/`k`/`h`/`l`, and walk changes with `[`/`]`/`{`/`}`.
- **Changes, Threads, and Outline stay in Azure DevOps file-tree order.** Opening another file highlights its group without moving it, so long review lists remain stable.
- **The sidebar header uses distinct document-change and discussion icons.** Each icon jumps to the first matching item in the current file, while scoped counters such as `2/4 (11)` show file progress and the pull-request total. Files with no threads show a dimmed `0/0 (11)` instead of a misleading flat count.
- **The complete interface follows Azure DevOps light, dark, and Windows high-contrast themes.** Theme changes update in place without closing drafts or resetting sidebar state.
