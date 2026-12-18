# GitHub feature notes

This document records GitHub-specific behavior and constraints for the shared product roadmap in [Features & parity roadmap](../FEATURES.md). It is **not a second roadmap**: priorities and GitHub/ADO status are updated only in the shared document.

For durable GitHub architecture decisions, see [Approach](./APPROACH.md). For endpoint payloads, DOM findings, debugging recipes, and manual checks, see [GitHub developer notes](./DEV_NOTES.md). The implemented sidebar-header design is preserved in the [GitHub sidebar header v2 record](./SIDEBAR_HEADER_V2.md).

## Surface mapping

| Shared capability | GitHub implementation |
|---|---|
| Rendered review surface | GitHub's per-file rich-diff view on a pull request's Files changed page. |
| Activate rendered review | Each Markdown file has its own source/rendered toggle. The extension's render-all action opens every changed Markdown file in one pass. |
| Create and manage threads | Same-origin GitHub page-data endpoints use the existing signed-in session. |
| Comment preview | GitHub's server renderer provides full GitHub Flavored Markdown; the bundled renderer is a fallback. |
| Changes | Native rich-diff added/removed markers identify changed rendered blocks. New and deleted files receive summary cards. |
| Cross-file navigation | File-tree anchors, rendered file containers, and scroll position keep Changes, Threads, and Outline synchronized. |
| Lifecycle | Mutation and route observation rebuild the review surface as GitHub replaces rich-diff DOM or moves between pull requests. |
| Theme | Primer variables and defensive light/dark fallbacks match the active GitHub theme. |

## Current platform advantages

- `@mention` autocomplete uses GitHub collaborator suggestions and is pre-warmed during initialization.
- Comment bodies and previews can use GitHub's own renderer.
- GitHub exposes author-association and outdated-thread information, so the extension can show role badges and outdated state.
- Rich diff already marks additions and removals, so the extension does not need to calculate the document diff itself.

## Current platform constraints

- Comment actions differ in scope. Edit and Delete apply only to the reviewer's own comments, while Copy link and Copy Markdown work for every visible comment. Copy Markdown uses the stored raw body without generated attribution or links. GitHub's native menu also offers Quote reply, Reference in a new issue, and permission-gated Hide. Keep issue creation exploratory until there is evidence of demand, and keep Hide delegated to GitHub rather than reproducing moderation permissions and reason selection.
- Rich diff is enabled separately for each Markdown file, which is why GitHub needs the render-all action. Azure DevOps Preview is PR-wide and sticky instead.
- Render-all must move through intermediate viewports because GitHub mounts some file controls lazily; jumping directly to the end can skip files. The sweep should wait adaptively for newly exposed controls, retain a bounded fallback timeout, and use route data as the expected-file count when available. After activating the toggles, it must wait boundedly for each visible rich-diff root to enter layout, explicitly rerun review initialization so suppressed sweep-time mutations cannot omit Threads, then restore position. Keep the loading surface modal so pointer actions and extension navigation shortcuts cannot compete with temporary sweep scrolling; completion or cancellation restores the same file-relative reading position because enabling rich diff can change the height of every preceding file.
- The book action renders Markdown and selects Outline without expanding a collapsed sidebar. Collapse/expand remains owned by its dedicated control and `t`; when the reviewer expands later, the prepared Outline is already active.
- Long Threads, Changes, Outline, and TOC jumps must track the semantic target rather than trust one initial page coordinate. GitHub can revise lazy file heights while navigation is in progress, so distant jumps should avoid traversing every intermediate viewport and all jumps need bounded post-layout correction. Sidebar-card visibility updates must adjust only the sidebar's own scroll container.
- Initial heading-hash navigation is consumed only once its target is available on the current review path. Comment-driven rebuilds must not replay it. Explicit TOC clicks (including repeated clicks on the same link), hash changes, and browser history still navigate, while a new review path re-arms initial heading navigation.
- GitHub's virtualized large-PR mode unloads offscreen files, so it must never run the PR-wide sweep. Keep bulk controls hidden, but offer a sequential **Switch next Markdown file to rich diff** action that uses the ordered route inventory and GitHub's native file destination to mount and activate one file at a time. The action must not wrap at the end or assume offscreen rich-diff state is retained; live validation must confirm navigation to an initially unmounted file before release.
- Outline bulk controls currently apply Fold H1/H2/H3 and Expand all across every rendered Markdown file in the pull request. This is useful for PR-wide triage but broader than ADO's current-file behavior; labels do not yet make that scope explicit.
- A future Threads-toolbar **Collapse all conversations** / **Expand all conversations** action should affect conversation bodies across every currently rendered Markdown file. Badges and table/code markers remain visible so comments stay discoverable.
- The sidebar can collapse to its header and can be toggled with the keyboard, but unlike ADO it has no × control that fully hides it and no compact launcher for restoring it.
- Deleted prose appears in rich diff, but posting on it requires LEFT-side source mapping and payloads. That remains tracked in the shared roadmap.
- Source-line mapping reads the HEAD blob page's textarea, embedded JSON, or serialized `rawLines` string array. Serialized hexadecimal escapes are decoded without executing page scripts. See [the captured response and verification requirements](./DEV_NOTES.md#serialized-blob-data-2026-11-03).
- **View options** opens from the header's gear icon in either expanded or collapsed mode. The **Visibility** section contains **Show removed content** and **Show resolved comments**; **Behavior** contains **Render Markdown when selected** and **Show What's new**; **Listening** contains the optional playback and voice controls. An indicator and accessible label identify hidden content even when the dropdown is closed; hiding What's new does not count as hidden content. **Restore defaults** resets the visibility, auto-render, What's new, Listening, and online-voice switches without changing the sidebar layout or speed. A saved voice is retained, but the selector falls back to Default while that voice is unavailable or disallowed. The dropdown supports keyboard focus, Escape, and outside-click dismissal and appears above the sidebar when needed to fit the viewport. Resizing the viewport dismisses it without changing preferences.
- **Listening** uses the browser's speech voices, which vary by browser and device. Listening and online voices are separately opt-in; enabling online voices also warns that the text being read may be sent to the voice provider. Listening, voice, speed, and online-voice settings sync across open GitHub tabs; disabling Listening or online voices in one tab stops playback in the others, and disabling online voices immediately removes network voices from their selectors. The default voice prefers a browser-reported on-device voice, falling back to an online voice only when allowed and no on-device voice is available. Manual page scrolling pauses automatic following until an explicit Listening navigation; a speech error stops playback and displays a message.
- **What's new** bundles the complete changelog for the latest five releases and stores the last viewed feature announcement and the **Show What's new** choice in GitHub-origin local storage; it makes no external request. It never opens automatically, including on a fresh install, which shows only the unread dot because existing releases do not record installation state. Opening it temporarily expands a collapsed sidebar without changing the saved layout. Add bug-fix releases to the history without advancing the separate announcement version.
- **Render Markdown when selected** is off by default and persists across page reloads and pull requests. When enabled, file-tree and Jump to file selections activate only the chosen Markdown file after it mounts, including on the first selection, without a PR-wide sweep. A newer selection cancels an older pending activation. If the reviewer manually switches a file to source, later selections keep that file in source while they stay on the same pull request's Files changed page. This per-file choice resets on reload, when switching pull requests, or when leaving Files changed, even when returning to the same pull request.
- **Show removed content** is checked by default. Unchecking hides deletions across rendered Markdown files, including files rendered later, without removing host content or changing comment anchors. Addition highlights remain; deletion-only Changes stops are omitted, while conversations remain accessible subject to the independent resolved-comments option. Selecting a thread reveals hidden context around its mapped anchor until the next thread selection, option change, or review-data rebuild. This does not add LEFT-side mapping or recover conversations the existing renderer cannot anchor. The mode is not saved across page reloads or different pull requests.
- Removal-only document mutations refresh Changes cards, counts, and navigation targets alongside visibility without rebuilding comment editors. Captured newly added Markdown strikethrough and raw HTML `del` both use `span.github-user-del` and do not match the removal visibility selector. Neither needs a classification change. Unchanged-base strikethrough needs separate evidence; see [the captured DOM](./DEV_NOTES.md#authored-strikethrough-in-rich-diff-2026-11-03).
- **Show resolved comments** inversely exposes the existing saved Unresolved only preference, preserving its default and stored value. Unchecking hides resolved conversation bodies and badges in both the document and Threads; table/code markers count and cycle only unresolved conversations, and range highlights and Outline counts follow the same filter. Resolving a conversation updates these surfaces immediately. Checking again restores conversations without resetting their expansion state or drafts. This does not change stored resolution state. The old Threads checkbox and separate eye button are replaced by View options.
- Valid HTML and syntax-highlighting constraints keep table-row and code-line thread bodies below the containing table or code block. Persistent keyboard-accessible markers now provide the in-place signal, show conversation counts, and cycle through threads without altering table or highlighted-code markup.
- Changes navigation currently covers rendered Markdown only. Extending it to source-diff hunks for other file types remains shared roadmap work.

## Open GitHub design notes

### Extension-owned settings

GitHub account switching can clear `github.com` local storage, which previously held every extension preference. Preferences and the What's new read marker now live in extension-owned `storage.local` (the `storage` permission), shared across accounts in the same browser profile. Startup waits for them to load before rendering the sidebar. The first run copies surviving legacy values that are absent from extension storage and then records that migration happened, so later resets are not undone by stale page values. Extension storage change events refresh the settings cache in open tabs and update the What's new and Listening controls immediately; sidebar position and size are restored on reload. The browser test harness falls back to page `localStorage` unless a fixture supplies extension storage. See the [confirmed behavior and investigation notes](./DEV_NOTES.md#saved-settings-reset-after-switching-github-accounts-2026-12-15-to-2026-12-16).

### Current-file focus

A 2026-07 attempt rebuilt filtered Changes and Threads panes whenever the viewport crossed a file boundary. It was reverted because transient blank file detection, click-navigation pinning, and rebuilt flat indexes could leave the pane empty or one file behind.

A retry should keep navigation state independent from presentation. Prefer collapsible file groups or CSS-only visibility over rebuilding lists during scroll, retain the last known valid file, and restore selection by stable card key rather than array index.

### Native comment form cloning

The extension deliberately builds its own editor. GitHub's native form is mounted by Primer React; cloning its DOM produces buttons and tabs without their React state, event handlers, upload context, or current hidden inputs. Reusing GitHub's rendering and suggestion endpoints is stable enough; coupling to private React fibers is not.

### Activation after installation

Chromium does not inject a newly installed content script into an already-open pull-request tab. Documentation currently tells users to refresh. A toolbar-badge prototype was rejected because new extension icons are usually hidden behind the extensions menu. An in-page prompt would require broader permissions and should be reconsidered only if user feedback shows the documentation is insufficient.

## GitHub-specific delegation

The extension continues to delegate these capabilities to GitHub's native Files changed interface:

- Submit, approve, or request changes for a complete review.
- Mark a file as viewed.
- Navigate the pull request's complete file tree.
- Work in source diff, where GitHub already supplies line-comment controls.
- Upload images through GitHub's native editor.
