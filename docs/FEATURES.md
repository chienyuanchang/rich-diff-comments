# Features & parity roadmap

This is the authoritative product roadmap for both browser-extension targets:

- **Markdown PR — Markdown PR Comments for GitHub**
- **Markdown PR — Azure DevOps PR Comments**

The goal is the same reviewer outcome on both services whenever the host platform makes that possible. Implementations do not need to be identical: GitHub rich diff and Azure DevOps Preview expose different DOM, navigation, identity, and API models.

Target-specific mechanics and constraints live in the small [GitHub feature notes](./github/FEATURES.md) and [Azure DevOps feature notes](./ado/FEATURES.md). Those pages do not duplicate priorities or status. Release history belongs in [CHANGELOG.md](../CHANGELOG.md) and [CHANGELOG_ADO.md](../CHANGELOG_ADO.md).

---

## How to use this roadmap

Every capability is defined once here from the user's perspective. Its two target cells expose parity gaps directly.

| Mark | Meaning |
|---|---|
| ✅ | Available in the target |
| △ | Partially available; follow-up remains |
| 📋 | Planned |
| ⏳ | Blocked on a platform capability or investigation |
| ↔ | Equivalent outcome supplied differently or natively by the host |
| — | Not applicable to that target |

Versions are independent and always target-qualified as **GitHub vX.Y.Z** or **ADO vX.Y.Z**.

Priority applies to the shared user outcome:

- **P0** — correctness or usability gap with frequent user impact
- **P1** — high value, planned next
- **P2** — useful follow-up
- **P3** — exploratory; build only with evidence of demand

### Documentation rule

- Update priority and target status **only here**.
- Add a target-note entry only when host behavior changes scope, acceptance criteria, or implementation risk.
- After shipping, condense the roadmap entry. Put user-visible release detail in the matching changelog, durable decisions in [GitHub approach](./github/APPROACH.md), and captured DOM/API findings in [GitHub developer notes](./github/DEV_NOTES.md) or [ADO developer notes](./ado/ADO_DEV_NOTES.md).

---

## 🎯 Current release plans

The targets version and release independently. These lists summarize the intended scope of each next release; the detailed shared outcomes and per-target statuses remain defined once in the roadmap sections below.

### GitHub v1.17.2

- [x] **Keep comment lines accurate around underscores and inline code** — a paragraph mentioning identifiers such as `snake_case` no longer shifts its own and later comment targets. Patch release in preparation ([PR #31](https://github.com/chienyuanchang/rich-diff-comments/pull/31)); the shared matcher fix also reaches the next ADO release.

### GitHub — future releases

- [ ] **Switch the next Markdown file to rich diff in large pull requests** — replace passive one-file guidance with a sequential action that opens the next Markdown file in PR order and activates its rich diff without starting the unsupported PR-wide render sweep.
- [ ] **Collapse or expand all inline conversations** — add a Threads-toolbar toggle across all currently rendered Markdown files while keeping comment badges and markers visible.

### Azure DevOps v1.5.0

- [ ] **Remove full sidebar dismissal and its restore launcher** — keep the sidebar's discoverable collapse/expand behavior instead of allowing it to enter a fully hidden state. Preserve the existing keyboard toggle and saved layout preferences.
- [ ] **Keep Outline preparation from expanding a collapsed sidebar** — let the book action select and prepare Outline in the background while preserving the reviewer's collapsed layout; keep the `b` shortcut's existing expand-and-show behavior.
- [ ] **Reply and resolve from an inline conversation** — add **Reply and resolve** beside **Reply** in the inline reply editor, matching GitHub v1.17.0, while keeping standalone **Resolve**.
- [ ] **Place the sidebar at the top of the page by default** — move the default position to the empty space in ADO's top header bar, horizontally centred like GitHub, so the sidebar no longer covers Markdown content. Keep a saved custom position.
- [ ] **Show the review sidebar on both Azure DevOps URL forms** — ADO: support `dev.azure.com/{org}` and `{org}.visualstudio.com`, including projects with spaces. Verify that Changes, Threads, and Preview load using the current organization's URL form, without redirects or new permissions. GitHub: N/A.
- [x] **Keep comment lines accurate around underscores and inline code** — shared fix already merged ([PR #31](https://github.com/chienyuanchang/rich-diff-comments/pull/31)); ships with this release.

Top-position validation: check in a real ADO pull request that Changes, Threads, and Outline jumps leave their targets visible below the sticky toolbar. Adjust the existing scroll offset only if a target is obscured. Overlapping a long breadcrumb is accepted; reviewers drag the sidebar elsewhere and that position is remembered.

### Azure DevOps v1.6.0

- [ ] **Collapse or expand all inline conversations** — add a Threads-toolbar toggle scoped to the current Markdown Preview while keeping comment badges and markers visible.
- [ ] **Hide resolved conversations throughout Preview** — leading parity candidate for v1.6.0, not committed scope. Put **Show resolved comments** in **View options** and keep Threads, inline markers, and counts in sync.

### Azure DevOps — parity candidates

These candidates have no assigned release. Preview and origin differences may require different behavior from GitHub.

- [ ] **Discover feature updates** — revisit after the top-position layout is stable. Show ADO's own release notes behind a **?** button with an unread dot, never open them automatically, and allow hiding the button in **View options**.
- [ ] **Listen to changes** — revisit if reviewers ask for it. First validate cross-file Preview readiness, behavior for deleted or unavailable content, and online-voice privacy.
- [ ] **Keep settings across account switches** — first verify whether an ADO account switch actually resets saved sidebar layout or preferences. Do not migrate storage without a reproduced problem.
- [ ] **Keep sidebar list position while resizing** — verify the ADO experience against GitHub before deciding whether a fix is needed.
- [ ] **Confirm frontmatter line mapping** — validate ADO Preview and comment placement before claiming GitHub parity.

---

## ✅ Shipped

### Rendered commenting

| Capability | GitHub | Azure DevOps |
|---|---|---|
| Add a review comment from rendered paragraphs, headings, list items, table rows, and code blocks | ✅ GitHub v1.0.0 | ✅ ADO v1.2.0 |
| Create single-line and multi-line comments with editable source-line targets | ✅ GitHub v1.0.0 | ✅ ADO v1.0.0 |
| Track a specific line inside a fenced code block from the pointer position | ✅ | ✅ |
| Automatically render a selected Markdown file without overriding a manual source choice | ✅ GitHub v1.15.0, opt-in | ↔ Preview stays open across file selections |
| Keep the comment button aligned with the selected rendered line | ✅ | ✅ ADO v1.2.0 |
| Show new comments inline immediately without a manual refresh | ✅ | ✅ |
| Use the signed-in browser session without requiring a PAT | ✅ | ✅ |

### Threads and editor

| Capability | GitHub | Azure DevOps |
|---|---|---|
| Render existing conversations beside the corresponding rendered block | ✅ | ✅ |
| Mark table rows and code lines that contain conversations and navigate among multiple threads at the same position | ✅ GitHub v1.11.0 | ✅ ADO v1.3.0 |
| Reply, resolve/reopen, edit or delete owned comments, and copy a stable link to any visible comment | ✅ GitHub v1.11.0 | ✅ ADO v1.4.0 |
| Copy the original Markdown body of any visible comment | ✅ GitHub v1.12.0 | ✅ ADO v1.4.0 |
| Show resolved state and collapse resolved threads by default | ✅ | ✅ |
| Write with a Markdown toolbar, Write/Preview tabs, auto-grow, and Cmd/Ctrl+Enter | ✅ | ✅ |
| Complete `@mention` names with keyboard and mouse selection and preserve host notifications | ✅ | ✅ ADO v1.2.0 |
| Render deleted-comment placeholders safely | ✅ | ✅ |
| Hide a thread after its last visible comment is deleted | N/A — deleted comments are omitted by the host response | ✅ ADO v1.3.0 |
| Preserve reading position while thread actions update the page | ✅ GitHub v1.14.0 also avoids replaying visited heading links | ✅ |

### Changes, Threads, and Outline

| Capability | GitHub | Azure DevOps |
|---|---|---|
| Use a draggable, resizable, collapsible sidebar with persistent layout and selected tab | ✅ Resizing preserves tab scroll position | ✅ |
| Browse PR-wide Changes, Threads, and Outline lists grouped in stable file order | ✅ | ✅ |
| Navigate changed rendered blocks with cards, counters, clicks, and keyboard shortcuts | ✅ | ✅ |
| Listen to changes with adjustable speed and voice; sync settings across open tabs and stop playback when online voices are disabled; online voices require opt-in and a privacy notice | ✅ GitHub v1.16.0 | 📋 |
| Show one summary card for a newly added, deleted, or renamed Markdown file where applicable | ✅ | ✅ |
| Navigate threads globally and filter to unresolved conversations | ✅ | ✅ |
| Hide resolved conversations throughout the rendered document and Threads | ✅ GitHub v1.14.0 | △ Threads-list filter only; broader parity planned |
| Hide removed prose while retaining updated content and access to conversations | ✅ GitHub v1.14.0 | ↔ Native Preview omits removals |
| Independently choose removed-content and resolved-conversation visibility in View options | ✅ GitHub v1.14.0; active filters are indicated | — Preview omits removals; Threads has a separate unresolved filter |
| Browse headings across changed Markdown files with per-section thread counts | ✅ | ✅ |
| Keep the Outline focused when navigating to a heading in another file | ✅ | ✅ ADO v1.2.0 |
| Reach distant navigation targets as page layout changes | ✅ GitHub v1.13.0 | ↔ Preview navigates one file at a time |
| Fold individual sections or bulk-fold by H1/H2/H3 level and expand all | ✅ Bulk actions affect all rendered files | ✅ Bulk actions affect the current file |
| Show file-scoped position with a PR-wide total and jump header icons to the current file first | ✅ | ✅ |
| Follow native file navigation and keep sidebar selection synchronized | ✅ | ✅ |
| Follow repeated rendered Table of Contents links even when the destination fragment is already active | ✅ GitHub v1.10.0 | ✅ No equivalent Preview issue observed |
| Hide or stand down outside the host's changed-files review surface | ✅ | ✅ |

### Activation and lifecycle

| Capability | GitHub | Azure DevOps |
|---|---|---|
| Provide an obvious action when rendered Markdown is not active | ✅ Render all Markdown files | ✅ Open Markdown Preview, ADO v1.1.0 |
| Show progress, allow cancellation, and restore reading position during bulk rendering | ✅ GitHub v1.13.0 | — Preview opens one file at a time |
| Explain when GitHub's large-PR mode prevents PR-wide rendering instead of showing a transient bulk action | ✅ GitHub v1.10.0 | — |
| Offer bulk rendering from empty Changes or Threads states only while eligible Markdown files still need rich diff | ✅ GitHub v1.11.0 | — |
| Move between changed Markdown files without rebuilding all PR-wide review data | ✅ | ✅ ADO v1.1.0 |
| Reject stale navigation and review state when the pull-request identity changes | ✅ | ✅ ADO v1.1.0 |
| Preserve sidebar layout and user preferences across navigation | ✅ | ✅ |
| Show compact loading feedback when the sidebar starts collapsed | — | ✅ ADO v1.2.0 |
| Support light and dark themes | ✅ | ✅ |
| Support Windows forced-colors/high-contrast mode | △ Browser fallback | ✅ |

### Mapping and correctness

| Capability | GitHub | Azure DevOps |
|---|---|---|
| Map rendered blocks to source lines with the shared forward-scan matcher | ✅ GitHub v1.14.0 supports newer file-page responses | ✅ |
| Keep underscores in identifiers and inline code from shifting line mappings | ✅ GitHub v1.17.2 | 📋 Shared fix merged; ships in the next ADO release |
| Keep comments on ordered and unordered list items anchored to the selected bullet | ✅ | ✅ ADO v1.2.0 |
| Prevent diagrams, deleted content, and unmatched blocks from corrupting later line mappings | ✅ | ✅ where the content exists in Preview |
| Map table rows and fenced-code ranges without altering host markup | ✅ | ✅ |
| Handle YAML frontmatter without shifting the document's later line mappings | ✅ | △ Needs target-specific fixture validation |
| Build changed-block navigation from the host's available source information | ✅ Native rich-diff markers | ✅ Head/base source comparison |
| Highlight added and modified rendered blocks persistently | ↔ Native rich diff already supplies this context | ✅ ADO v1.2.0 |
| Keep diagnostic logging and local inspection hooks available without telemetry | ✅ | ✅ |

See [GitHub feature notes](./github/FEATURES.md) for View options, navigation, and bulk-rendering behavior, including the remaining uncaptured authored-strikethrough case.

---

## 🚧 Backlog

### Correctness

- [ ] **P1 — Preserve GitHub extension settings across account switches**
  - **Outcome:** switching GitHub accounts does not reset the reviewer's saved extension preferences or What's new read state.
  - **GitHub:** ✅ GitHub v1.17.1.
  - **ADO:** 📋 Verify on a real account switch whether the saved sidebar layout or preferences reset. Do not migrate storage unless the problem is reproduced.
  - **Acceptance:** keep GitHub settings in extension-owned storage, shared across accounts in the same browser profile. Load them before showing the sidebar and migrate surviving legacy values without replacing saved extension values. What's new and Listening controls update in open tabs. Clearing GitHub site data no longer resets saved settings; previously erased values cannot be recovered.

- [ ] **P1 — Keep comment line mapping accurate after YAML frontmatter**
  - **Outcome:** frontmatter does not shift comments on later Markdown content to the wrong source lines.
  - **GitHub:** ✅ GitHub v1.5.1.
  - **ADO:** △ Shared frontmatter masking is available, but the Preview rendering and comment placement need ADO-specific validation.
  - **Validation:** capture ADO's actual frontmatter rendering and check source-line targets for headings, paragraphs, and ordinary tables after it, including posting a comment on a later block. Do not assume ADO renders frontmatter as GitHub does; change the mapper only if the target-specific case requires it.

- [ ] **P1 — Improve rendered-block text-match accuracy**
  - **Outcome:** fewer comments rely on approximate fallback lines, especially in nested lists, blockquotes, fenced prose, and HTML-backed Markdown.
  - **GitHub:** 📋 Planned.
  - **ADO:** 📋 Planned through the shared matcher.
  - Establish a fixture baseline before changing the algorithm; preserve monotonic forward matching and safe source bounds.

- [ ] **P1 — Keep ADO change highlights aligned after generated tables of contents**
  - **Outcome:** changes below an ADO-generated table of contents remain highlighted on the content that actually changed.
  - **GitHub:** — ADO's `[[_TOC_]]` syntax has no equivalent rendered surface here.
  - **ADO:** ⏳ Not reproduced. A 2026-12-23 live ADO test with the released mapper highlighted only the edited paragraph below `[[_TOC_]]`; no release is assigned unless new evidence appears.
  - **Acceptance:** cover a source file containing `[[_TOC_]]` and the corresponding rendered Preview contents; changed blocks below the generated contents list retain their correct highlights and source-line anchors, while files without a generated contents list remain unchanged.

- [ ] **P2 — Comment on deleted lines**
  - **GitHub:** 📋 Planned. The LEFT-side payload is known; work needs base-source mapping, side-aware anchors, and a distinct removed-line affordance.
  - **ADO:** ⏳ Blocked on a safe representation because Preview omits removed prose entirely.
  - Multi-line LEFT ranges, cross-side ranges, and mixed table-row deletion remain later follow-ups.

- [ ] **P2 — Match fenced prose/code blocks by their first useful source line**
  - **GitHub:** 📋 Planned.
  - **ADO:** 📋 Planned through the shared matcher.

- [ ] **P3 — Improve raw HTML block mapping**
  - **GitHub:** 📋 Exploratory for `<details>` and source HTML tables.
  - **ADO:** 📋 Exploratory where Preview emits a corresponding rendered block.

- [ ] **P3 — Add hunk-aware comment eligibility only if rejection evidence requires it**
  - **GitHub:** ↔ Real-PR testing has accepted comments on unchanged lines outside visible hunks; do not restrict buttons without a reproducible rejection.
  - **ADO:** ↔ No current fixture or live evidence requires an additional hunk gate.
  - Retain this as a monitoring decision so marker/thread maps are not mistaken for the set of valid review lines again.

### Review and collaboration

- [ ] **P2 — Hide resolved conversations throughout rendered review**
  - **Outcome:** reviewers can focus on outstanding feedback without resolved conversation bodies, badges, or markers interrupting the document.
  - **GitHub:** ✅ GitHub v1.14.0.
  - **ADO:** △ The existing Unresolved only control filters the Threads list. Broader filtering through **View options** is the leading v1.6.0 parity candidate, not committed scope.
  - **ADO acceptance:** expose the existing saved filter as a positive **Show resolved comments** checkbox in a header **View options** menu, aligned with GitHub's gear and hidden-content indicator; replace the existing Threads-only filter control. Apply the filter to Threads cards, inline conversation bodies and badges, table-row and code-line markers, range highlights, navigation counts, and Outline conversation counts. Shared markers include only unresolved conversations and disappear when none remain. Resolving a conversation while filtered hides it immediately; showing resolved comments restores their prior expansion state unless a resolution action changed it. Preserve drafts, resolution state, the selected tab, and the existing saved preference across Preview rebuilds and file switches.
  - **Options scope:** support keyboard focus, Escape and outside-click dismissal. Offer **Restore defaults** for supported options without resetting sidebar layout or unrelated preferences. Do not copy GitHub's removed-content or auto-render switches: ADO Preview already omits removed prose and stays open across file selections.

- [ ] **P2 — Turn a conversation into tracked work if demand justifies it**
  - **Outcome:** reviewers can carry a rendered-review conversation into the host's work-tracking system with its source link and useful context already attached.
  - **GitHub:** 📋 Exploratory. GitHub provides a native **Reference in new issue** action, but there is no usage evidence that duplicating it in rendered review would benefit enough reviewers.
  - **ADO:** ⏸ Exploratory and technically constrained. The native Issue/Epic/Task picker opens a private in-page contribution form rather than a reusable page route; formal PR/thread linking also lacks a captured supported relation payload.
  - **Constraint:** do not schedule implementation without user-demand evidence. If justified later, open the host's normal creation form so the reviewer confirms the final work item; do not depend on private application state or create tracked work silently.

- [ ] **P2 — Reactions on comments**
  - **Outcome:** reviewers can acknowledge a comment without adding a reply.
  - **GitHub:** 📋 Planned; native reactions exist, but the mutation endpoint needs validation.
  - **ADO:** 📋 Planned; the native thread surface exposes a Like/thumbs-up action, but extension support needs endpoint investigation.

- [ ] **P2 — Collapse or expand all inline conversations**
  - **Outcome:** reviewers can return a comment-heavy rendered document to a compact reading view in one action, then reopen every conversation when needed.
  - **GitHub:** 📋 Planned after v1.16.0; version not yet decided. Apply the action across all currently rendered Markdown files in the pull request.
  - **ADO:** 📋 Targeted for ADO v1.6.0. Apply the action to the current Markdown Preview, matching ADO's one-file-at-a-time review surface.
  - **Acceptance:** place a **Collapse all conversations** / **Expand all conversations** toggle in the Threads toolbar; collapse only conversation bodies while keeping badges, table-row markers, code-line markers, and the Threads list visible. Do not change resolution state, the unresolved filter, or saved sidebar preferences.

- [ ] **P3 — Expose host-authorized moderation actions only when safely supported**
  - **GitHub:** ↔ Native **Hide** remains delegated to GitHub because availability and reason selection depend on repository moderation permissions.
  - **ADO:** — No corresponding action was present in the captured native toolbar.
  - Do not infer moderation permission from ordinary comment ownership or substitute Delete for Hide.

- [ ] **P2 — Reply and resolve from an inline conversation**
  - **Outcome:** reviewers can resolve without replying, reply without changing the thread state, or post a reply and resolve in one action.
  - **GitHub:** ✅ GitHub v1.17.0.
  - **ADO:** 📋 Targeted for ADO v1.5.0; inline Reply and Resolve already ship.
  - **Acceptance:** keep standalone **Resolve** in the existing unresolved conversation's footer when the reply editor is closed. In the open editor, make **Reply** the primary action and **Reply and resolve** a secondary action for unresolved threads when both actions are permitted. Require nonblank text to submit either. Keep the existing reopen action for resolved threads. No changes to the new-comment editor or Threads sidebar controls.
  - **Failure handling:** reuse the verified [GitHub reply and resolve paths](./github/DEV_NOTES.md#reply--resolve-endpoints-both-verified) and [ADO thread actions](./ado/ADO_DEV_NOTES.md#thread--comment-shape). Post first and only resolve after posting succeeds. If posting fails, preserve the draft and leave the thread unresolved. If only resolution fails, show that the reply was posted and let the reviewer retry resolution without reposting.

- [ ] **P2 — Quick reply from a sidebar thread card**
  - **GitHub:** 📋 Planned.
  - **ADO:** 📋 Planned.
  - Keep the input compact and reuse the existing editor and submission paths.

- [ ] **P2 — Character-range comments through portable metadata**
  - **Outcome:** visually highlight a selected phrase while retaining the host's native line-level review anchor.
  - **GitHub:** 📋 Exploratory.
  - **ADO:** 📋 Exploratory.
  - Metadata must survive host rendering/editing and degrade cleanly to the native line anchor when absent.

- [ ] **P3 — Apply suggested-change blocks from the rendered review surface**
  - **GitHub:** 📋 Exploratory; GitHub's native React-bound controls cannot be reused directly.
  - **ADO:** ⏳ Investigate whether an equivalent review suggestion model exists.

- [ ] **P3 — Live arrival of comments posted elsewhere**
  - **GitHub:** 📋 Exploratory.
  - **ADO:** 📋 Exploratory.
  - The Threads pane is the preferred notification and merge surface.

- [ ] **P3 — Print or save a reviewed Markdown file with its conversations**
  - **Outcome:** reviewers can produce a clean printout or PDF of one rendered Markdown file, optionally with its review conversations, for meetings, stakeholders without repository access, or a record of design decisions.
  - **GitHub:** 📋 Exploratory. Scope output to one file even though the page shows several rich diffs; respect the current **Show removed content** choice for a final-state or change-aware printout.
  - **ADO:** 📋 Exploratory. Preview already shows one final-state file.
  - **MVP:** a **Print** action for the current file that uses the browser's print dialog (including Save as PDF) and a print stylesheet that hides host chrome, the sidebar, and comment buttons and expands collapsed sections. Offer **Document only** or **Document + conversations**; conversations appear as numbered in-text markers with full threads as endnotes, honoring **Show resolved comments**. Require no new permissions.
  - Do not schedule without user-demand evidence; plain host printing already covers the document-only case.

- [ ] **P3 — Always-visible inline reply editor**
  - **GitHub:** 📋 Exploratory.
  - **ADO:** 📋 Exploratory.
  - Evaluate the reduced click cost against the permanent vertical space added to every expanded thread.

### Navigation and focus

- [ ] **P2 — Listen to changes**
  - **Outcome:** reviewers can optionally hear Markdown changes read aloud, follow the current sentence, and navigate changes and sentences while retaining control of the page.
  - **GitHub:** ✅ GitHub v1.16.0.
  - **ADO:** 📋 Deferred until there is reviewer demand; no release assigned. Its PR-wide Changes list and single-file Preview require ADO-specific navigation and speech mapping.
  - **Shared acceptance:** Listening is off by default. Provide voice and speed choices, sentence navigation, and visible speech errors; prefer browser-reported on-device voices and require separate opt-in with a privacy notice for online voices. Sync Listening, voice, speed, and online-voice preferences across open tabs on the same origin and browser profile; disabling Listening or online voices stops playback in the other tabs. Manual scrolling pauses automatic following until explicit Listening navigation resumes it.
  - **ADO validation before implementation:** define behavior for removed, deleted-file, renamed, and unavailable stops without inventing removed Preview content. Verify cross-file playback against ADO's asynchronous file selection and Preview remounts; never read stale content or include injected comment UI. Decide how automatic playback crosses files without pulling a reviewer away after manual scrolling.

- [ ] **P2 — Make new features discoverable after an update**
  - **Outcome:** reviewers discover notable new features after an automatic update and can revisit recent release details later.
  - **GitHub:** ✅ GitHub v1.16.0 introduced announcements and history; ✅ GitHub v1.17.0 replaces automatic opening with an unread dot and adds **Show What's new**.
  - **ADO:** 📋 Parity candidate after the top-position layout is stable; no release assigned. Use ADO's own changelog and independent feature-announcement version. Do not add an opt-out before What's new is available.
  - **Acceptance:** show a red unread dot on the sidebar **?** button when a feature announcement is unread. Never open the panel automatically, including on first install. Clicking **?** opens the changelog and clears the indicator; **×** closes it. Show the complete changelog for up to the latest five releases, newest first, including bug-fix-only releases without triggering a new unread dot. Sync unread state across open tabs on the same origin and browser profile. Preserve the selected tab and drafts, and bundle the notes locally without external requests or new permissions.
  - **Setting:** add a checked-by-default **Show What's new** checkbox under **View options**. Unchecking it hides the sidebar **?** button and its unread dot and closes the panel if open; the toolbar narrows to fit unless the reviewer has resized it wider. Save the choice across visits and sync it across open tabs in the same browser profile. Checking it again restores the button and any unread dot without opening the panel or marking an announcement as read.
  - **Sidebar layout:** Opening **?** from a collapsed sidebar temporarily expands it. Closing with **×** or hiding the notes in View options restores the collapsed layout without changing the saved preference. If the sidebar was already expanded, it stays expanded.

- [ ] **P2 — Restore the last expanded sidebar size**
  - **Outcome:** the sidebar remembers the last width and height the reviewer set, whether they made it larger or smaller.
  - **GitHub:** ✅ The sidebar already saves its resized dimensions across visits; no change planned for this fix.
  - **ADO:** 📋 Targeted for ADO v1.5.0. Use the same minimum size for resizing and restoring so a smaller size the browser allows is not discarded.
  - **Acceptance:** shrinking an enlarged sidebar to its allowed minimum persists across collapse/expand and page reload, even when the sidebar is collapsed right after resizing. Preserve the existing default size and `Shift+T` reset. The default top position and list scroll behavior are separate.

- [ ] **P2 — Keep sidebar list position while resizing**
  - **Outcome:** resizing the sidebar does not unexpectedly move the reviewer's place in Changes, Threads, or Outline.
  - **GitHub:** ✅ GitHub v1.10.0.
  - **ADO:** △ Resizing and layout persistence exist; list-position preservation during resize has not been validated in an ADO fixture.
  - **Validation:** check long, scrollable lists in all three panes while changing sidebar height and width. Preserve existing layout persistence and make an implementation change only if ADO does not already retain the reading position.

- [ ] **P1 — Preserve sidebar state while preparing rendered views**
  - **Outcome:** reviewers can prepare the rendered review surface without losing their compact sidebar layout.
  - **GitHub:** ✅ GitHub v1.13.0. The book action prepares Outline without expanding a collapsed sidebar, and long rich-diff finishing phases show continuous activity.
  - **ADO:** 📋 Targeted for ADO v1.5.0. A book click preserves the collapsed sidebar while selecting and preparing Outline; the `b` shortcut retains its existing expand-and-show behavior.
  - **Acceptance:** for ADO, if the book action starts while the sidebar is collapsed, keep it collapsed throughout preparation and reveal the prepared Outline when the reviewer expands it later. The collapsed **Loading…** hint covers opening and preparing Preview even after Changes and Threads finish loading; the bar does not reserve space for the hint or the expanded setup controls. Keep the expanded `Opening Preview…` / `Preparing…` status and Retry; no additional animation, progress bar, or overlay is planned.

- [ ] **P2 — Place the sidebar at the top of the page by default**
  - **Outcome:** by default the sidebar sits in otherwise empty space at the top of the page, so it does not cover the document being reviewed.
  - **GitHub:** ✅ The default top-centre position already sits on the PR title line (GitHub v1.7.0).
  - **ADO:** 📋 Targeted for ADO v1.5.0. Default to the top header bar, horizontally centred, matching GitHub. Docking into the Files toolbar was dropped: ADO recreates that toolbar and it has no reliable room on narrow windows.
  - **Acceptance:** like GitHub, the sidebar starts expanded on first install and remembers when the reviewer collapses it. Position it with a fixed offset rather than inserting it into ADO's page markup. A first install and `Shift+T` use the top-centre position; a reviewer's saved dragged position is kept and not forced back. Expanding the sidebar from the top keeps it within the viewport. No narrow-window special case beyond the existing keep-visible clamping. The default can overlap a long breadcrumb; no collision avoidance is planned because any automatic placement can still collide with variable host content, and a dragged position is remembered.

- [ ] **P1 — Switch the next Markdown file to rich diff in virtualized large pull requests**
  - **Outcome:** reviewers of a large pull request can continue to the next Markdown file in one action instead of manually finding the file and switching its view.
  - **GitHub:** 📋 Planned after v1.16.0; version not yet decided. Available only when GitHub's virtualized large-PR mode prevents the PR-wide render sweep.
  - **ADO:** — Preview already follows the selected file and does not have GitHub's per-file rich-diff mode.
  - **Acceptance:** replace passive large-PR guidance with a **Switch next Markdown file to rich diff** action. Use the ordered route file inventory to choose the next Markdown file after the current file, navigate through GitHub's native file destination, wait boundedly for that file to mount, and activate only its rich-diff toggle. Keep the page interactive, show progress in the initiating sidebar control, preserve the sidebar's collapsed state and selected tab, and refresh Threads, Changes, Outline, and comment markers after rich content appears. A newer navigation cancels an older pending switch. Do not wrap from the last Markdown file to the first; show that no later Markdown files remain. If navigation, mounting, or activation fails, leave the action retryable and do not start a page-wide scroll sweep. Validate the native destination against a live virtualized pull request before shipping.

- [ ] **P2 — Use discoverable sidebar collapse instead of full dismissal**
  - **Outcome:** reviewers can reclaim page space without creating a fully hidden state that is difficult to discover or recover from.
  - **GitHub:** ✅ The existing collapse control and `t` shortcut provide the intended outcome; do not add a full-dismiss button or separate launcher.
  - **ADO:** 📋 Targeted for ADO v1.5.0. Remove the header × full-dismiss action and separate restore launcher, keeping collapse/expand as the sole space-saving behavior.
  - **Constraint:** preserve the existing keyboard toggle and saved position, size, active tab, filter, and collapsed state. Removing full dismissal must not reset the reviewer's sidebar layout.

- [ ] **P3 — Evaluate active-file prioritization during startup**
  - **Outcome:** reviewers can begin commenting sooner without making Changes, Threads, or Outline feel noticeably slower or incomplete.
  - **GitHub:** — Rich diff supplies the rendered review surface and source positions directly; the same ADO startup tradeoff does not apply.
  - **ADO:** 📋 Deferred pending real timing evidence and UX evaluation.
  - Compare current parallel loading with active-file-first scheduling using `ADORC_probe.startup()` on small and large pull requests. Do not change scheduling unless the improvement in comment readiness clearly outweighs delayed PR-wide sidebar readiness.

- [ ] **P2 — Make bulk section-folding scope explicit and predictable**
  - **Outcome:** reviewers can tell whether Fold H1/H2/H3 and Expand all affect the current file or every Markdown file before applying the action.
  - **GitHub:** △ Shipped with PR-wide scope across all rendered Markdown files.
  - **ADO:** △ Shipped with current-file scope because Preview renders one file at a time.
  - Do not force identical mechanics without user evidence. First clarify the labels or expose an explicit scope choice; current-file scope is safer for focused review, while all-files scope is useful for PR-wide triage.

- [ ] **P1 — Current-file focus for Changes and Threads**
  - **Outcome:** reduce sidebar clutter while reviewing one file without corrupting global navigation state.
  - **GitHub:** 📋 Planned; a rebuild-on-scroll implementation was attempted and reverted.
  - **ADO:** 📋 Planned.
  - Prefer collapsible file groups or a presentation-only filter. Do not rebuild card arrays on file-boundary scroll events or share click-navigation pin state with natural scrolling. See [GitHub feature notes](./github/FEATURES.md#current-file-focus).

- [ ] **P2 — Extend Changes navigation beyond Markdown**
  - **GitHub:** 📋 Planned; group visible source-diff lines into hunk-level cards rather than one card per line.
  - **ADO:** 📋 Planned; use ADO source-diff destinations for files without Preview.
  - Keep Outline Markdown-only and avoid eagerly expanding large collapsed diffs in the MVP.

- [ ] **P2 — Persist section-collapse state per file for the browser session**
  - **GitHub:** 📋 Planned.
  - **ADO:** 📋 Planned.
  - Scope state by service, repository, pull request, file, and stable heading key.

### Onboarding

- [ ] **P1 — First-activation walkthrough**
  - **GitHub:** 📋 Planned around rich-diff activation, the block `+`, the sidebar, and render-all.
  - **ADO:** 📋 Planned around Open Markdown Preview, the block `+`, and the sidebar.
  - The tour must be dismissible, keyboard-accessible, and versioned so materially changed steps can be shown again deliberately.

- [ ] **P2 — Prompt to refresh a pull-request tab that was already open during installation**
  - **GitHub:** △ Documentation currently explains the required refresh.
  - **ADO:** △ The same Chromium content-script limitation applies.
  - Do not add broad tab/scripting permissions without evidence that the documentation is insufficient. A hidden toolbar badge is not an adequate prompt.

### Engineering quality backlog

These items protect both targets but are not user-visible features and do not belong in either changelog.

- [ ] Add focused DOM-injection tests for button/thread anchors and mutation-observer exclusions.
- [ ] Pin sanitized response fixtures for target endpoint normalization where mocked browser routes do not already cover the shape.
- [ ] Consider live throwaway-PR automation only if fixture suites stop catching a recurring host integration failure; never require credentials for the default test run.

---

## Intentional platform differences

Parity means the same useful outcome, not identical controls or internal behavior.

| Area | GitHub | Azure DevOps |
|---|---|---|
| Rendered surface | Rich diff is selected per file. | Preview is PR-wide and sticky. |
| Activation | Render every changed Markdown file as rich diff. | Open the selected or first changed Markdown file in Preview once. |
| Comment preview | Prefer GitHub's server renderer; bundled fallback. | Use the bundled local renderer. |
| Change discovery | Read native added/removed rich-diff markers. | Compare head and target Markdown because Preview has no markers. |
| File navigation | Synchronize GitHub anchor destinations and add an active-row treatment. | Drive ADO's native virtual TreeEx selection and rely on its selected-row state. |
| PR lifecycle | Reinitialize as GitHub replaces route and diff DOM. | Reload once on direct PR-to-PR SPA navigation to replace the complete runtime context. |
| Roles and outdated state | GitHub provides author-association and outdated-thread fields. | ADO has a GUID identity model and different thread-tracking semantics; do not invent GitHub-style labels. |
| Rendered thread scope | Markdown rich-diff files. | Markdown Preview files; non-Markdown threads have no rendered destination. |

---

## 🚫 Won't do (deliberate trade-offs)

The extensions fill gaps in rendered Markdown review. They do not replace native pull-request review surfaces.

- ❌ **Submit, approve, request changes, vote, or complete a full review.** Use the host's native pull-request controls.
- ❌ **Replace native viewed-state or whole-PR file navigation.** Use the host's file tree and viewed controls where available.
- ❌ **Duplicate line commenting in source diff.** Both services already provide it.
- ❌ **Replace the host's rendered-document surface.** The extensions augment GitHub rich diff and ADO Preview rather than becoming Markdown-rendering applications.
- ❌ **Clone host comment-form DOM.** Interactive behavior is tied to private application state; the extensions use their own stable editor instead.
- ❌ **Upload images through undocumented attachment endpoints.** Use the host's native editor when an upload is required.
- ❌ **Split or rewrite syntax-highlighted `<pre>` markup into permanent per-line wrappers.** Use overlays or non-destructive marks for code-line affordances.
- ❌ **Require a PAT or separate sign-in by default.** Existing signed-in browser sessions are the primary authentication path.
- ❌ **Promise perfect block matching for every renderer edge case.** Editable line targets remain the safety net while shared matching improves.
- ❌ **Build a VS Code extension for the same workflow.** The browser targets reuse the review pages, authentication, rendering, and native navigation that already exist.

Target-specific delegated behavior is documented in [GitHub feature notes](./github/FEATURES.md#github-specific-delegation) and [Azure DevOps feature notes](./ado/FEATURES.md#ado-specific-delegation).

---

## Documentation ownership

| Question | Source of truth |
|---|---|
| What should both products do, and what is each target's status? | This roadmap |
| How does GitHub differ? | [GitHub feature notes](./github/FEATURES.md) |
| How does Azure DevOps differ? | [Azure DevOps feature notes](./ado/FEATURES.md) |
| What changed for users in a release? | [GitHub changelog](../CHANGELOG.md) or [ADO changelog](../CHANGELOG_ADO.md) |
| Why is the architecture shaped this way? | [GitHub approach](./github/APPROACH.md) and the [ADO design/validation record](./ado/ADO_ADAPTER_PLAN.md) |
| What endpoint, DOM, or debugging detail was observed? | [GitHub developer notes](./github/DEV_NOTES.md) or [ADO developer notes](./ado/ADO_DEV_NOTES.md) |
| How is a target packaged and published? | [Publishing & Distribution](./PUBLISHING.md) |