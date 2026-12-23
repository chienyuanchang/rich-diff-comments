# Azure DevOps feature notes

This document records Azure DevOps-specific behavior and constraints for the shared product roadmap in [Features & parity roadmap](../FEATURES.md). It is **not a second roadmap**: priorities and GitHub/ADO status are updated only in the shared document.

For the original port sequence and detailed acceptance records, see the [ADO adapter design and validation record](./ADO_ADAPTER_PLAN.md). For REST payloads, DOM findings, lifecycle behavior, debugging commands, and manual evidence, see [ADO developer notes](./ADO_DEV_NOTES.md).

## Surface mapping

| Shared capability | Azure DevOps implementation |
|---|---|
| Rendered review surface | Azure DevOps Markdown Preview on a pull request's Files page. Preview displays the final rendered document rather than a rendered diff. |
| Activate rendered review | Preview is a sticky PR-wide mode. The sidebar's Open Markdown Preview action selects the current or first changed Markdown file and opens Preview. |
| Create and manage threads | Documented Azure DevOps REST endpoints use the existing signed-in browser session and need no PAT. |
| Comment preview | The bundled local Markdown renderer powers Write/Preview tabs because ADO has no equivalent server-preview endpoint used by this extension. |
| Changes | The extension compares target and source Markdown, calculates line hunks, and maps them to rendered blocks because ADO Preview has no native change markers. |
| Cross-file navigation | Exact native TreeEx selection, collapsed-ancestor expansion, virtual-row materialization, and Preview restoration precede a same-PR route fallback. |
| Lifecycle | Same-PR file switches retain warm PR-wide catalogs. A direct PR-to-PR SPA transition performs one document reload so stale asynchronous state cannot cross PR identities. |
| Theme | Azure DevOps semantic theme properties and defensive fallbacks support light, dark, and forced-colors modes. |

## Current platform advantages

- Preview is sticky across the pull request, so ADO needs one Open Markdown Preview action instead of GitHub's render-all sweep.
- The REST API provides stable documented thread, reply, status, edit, and delete endpoints.
- PR-wide Changes and Outline can be assembled from source and iteration data before every file has been opened in Preview.
- Azure DevOps' native file tree already identifies the selected file; the extension does not add a second active-row treatment.

## Current platform constraints

- Comment actions differ in scope. Edit and Delete apply only to the reviewer's own comments, while Copy link appears beside every visible comment. Azure DevOps identifies the containing conversation with `discussionId` and the selected comment with its publication-time fragment, allowing each reply to retain its distinct native destination. The native surface also exposes Like, Resolve/Reopen, and a work-item picker with Issue, Epic, and Task choices. Investigation confirmed that picker loads a private in-page contribution form, so extension support is deferred beyond v1.4.0. A later version should open ADO's standalone native creation form in a new tab; formal PR/thread linking still requires a captured supported relation payload and must not be guessed.
- Native Preview omits deleted content and does not visually distinguish changed blocks. The extension compares source versions for Changes navigation and adds persistent highlighting to mapped added and modified blocks.
- List-item mapping now accepts only Markdown list-marker lines, preventing matching bullet text from being assigned to a section heading. Automated coverage verifies the third bullet's posted ADO line; the original live PR still needs manual confirmation before release.
- List-item `+` buttons use the first rendered line's height, keeping single-line and nested-list controls centered on the bullet text. Automated geometry coverage also protects ordinary single-line paragraphs; live confirmation remains pending.
- Table threads remain below the complete table to preserve valid markup, while a persistent marker in the affected row's first cell identifies the exact source row. The marker shows a count for multiple threads and cycles through their badges by mouse or keyboard without collapsing an already open conversation.
- Code-block thread bodies remain below the complete block. Persistent markers use a non-destructive right-edge overlay calculated from the fenced source range, show counts, and cycle through same-line conversations. This keeps syntax-highlighted markup intact, with proportional placement accepted when rendered rows wrap or compress.
- Cross-file Outline clicks restore and center the selected destination after every PR-wide row rebuild, keeping nearby headings visible while Preview opens the destination. Ordinary Preview scroll-follow still uses minimal nearest-edge movement.
- Outline bulk controls apply Fold H1/H2/H3 and Expand all only to the current file. This matches ADO's one-file-at-a-time Preview surface but differs from GitHub's all-rendered-files scope.
- A future Threads-toolbar **Collapse all conversations** / **Expand all conversations** action should affect conversation bodies in the current Markdown Preview only. Badges and table/code markers remain visible so comments stay discoverable.
- Shared frontmatter masking is loaded by the ADO target, but ADO-specific frontmatter rendering and line mapping do not yet have dedicated fixture coverage; the shared roadmap therefore records partial confidence rather than full parity.
- ADO has no direct equivalent of GitHub's author-association roles. Identity GUIDs can establish comment ownership but not Owner, Member, or Contributor badges.
- ADO thread tracking differs from GitHub's outdated-thread model; status should be presented using ADO semantics rather than forced into GitHub labels.
- ADO soft-deletes individual comments rather than deleting the thread record. A thread remains visible while it has any undeleted reply, preserving deleted-comment placeholders for context; after its last visible comment is deleted, it is omitted from inline review, sidebar counts, and navigation.
- Mention autocomplete queries active IdentityPicker users and inserts ADO's native identity token in new comments, replies, and edits. Multi-word search, keyboard/mouse selection, readable inline rendering, Threads snippets, edits, cross-file navigation, and email notification delivery are live validated.
- The sidebar intentionally lists Markdown-file threads only. Threads on other file types have no rendered Preview destination in this extension.
- The sidebar has no full-hide × or separate restore launcher; collapse/expand is the only space-saving state. A previously saved hidden layout comes back collapsed, and the `t` toggle plus saved position, size, active tab, filter, and collapsed state are preserved.
- The default sidebar position is the top header bar, horizontally centred (matching GitHub), using fixed positioning rather than inserting extension controls into ADO's page markup. Aligning to the Files toolbar gap between the file name and **Preview** was considered and dropped: ADO rebuilds that toolbar on file switches and it has little room on narrow windows. The default can overlap a long breadcrumb; no automatic collision avoidance is planned because any automatic placement can still collide with variable header content. A saved dragged position takes precedence.
- The collapsed sidebar shows **Loading…** while the Changes or Threads catalogs load, or while Markdown Preview opens or is being prepared for review. Expanded panes report their own progress: **Finding changed Markdown files…**, **Loading review threads…**, or **Loading pull request outline…** instead of showing a premature empty state.
- The browser extension uses the current Azure DevOps Services origin for its review APIs and session cookies. Organization-scoped requests omit the organization path segment on legacy `*.visualstudio.com` URLs. This is limited to the supported review APIs, not general resource-area discovery; see [Microsoft's organization URL guidance](https://learn.microsoft.com/en-us/azure/devops/extend/develop/work-with-urls?view=azure-devops).
- ADO's PR-wide Changes list can include files whose Preview is not currently mounted, as well as deleted or unavailable files. Read-aloud parity needs route-aware Preview mapping and explicit behavior for non-renderable stops; GitHub's speech helpers contain GitHub-specific rendered-content and injected-UI assumptions.
- The GitHub announcement bundle is generated from the GitHub changelog only. An ADO announcement would need its own locally bundled `CHANGELOG_ADO.md` and independent version marker. Browser storage is origin-scoped: `dev.azure.com` and each `*.visualstudio.com` origin cannot be assumed to synchronize with one another.

## ADO design notes

### Persistent change highlighting

ADO Preview renders only the final document. The extension compares target and source text for the Changes pane and applies persistent added/modified rails or tints to mapped rendered blocks. Removed content cannot be displayed without introducing a separate rendered representation.

Added blocks use green and modified blocks use the warning/brown treatment. A newly added file receives a subtle file-level green marker instead of an all-green document; edited files highlight only added and mixed hunks. Highlights follow progressive Changes analysis and Preview remounts without adding another source fetch.

### Deleted-line comments

Unlike GitHub rich diff, ADO Preview provides no DOM for removed prose. Parity therefore depends on first designing a safe representation for removed blocks; REST payload support alone is insufficient.

### Mentions and collaboration polish

Identity search uses `POST /_apis/IdentityPicker/Identities`; native comments store a selected person as `@<identity-guid>`. Search results provide the local identity GUID and display metadata. The extension resolves those tokens before rendering inline conversations or Threads snippets, including after a cross-file document fallback. A live mentioned-account check confirmed email notification delivery. Role badges should remain not applicable unless ADO exposes a stable relationship model. Reactions and live updates remain shared roadmap items but require ADO-specific endpoint investigation.

### Navigation safety

Native selection is authoritative; URL movement alone is not proof that ADO selected the requested file. Preview options must be discovered only inside the visible mode popup because file-tree rows use the same generic list primitives. Full PR identity—origin, organization, project, repository, and PR ID—is the runtime boundary.

## ADO-specific delegation

The extension continues to delegate these capabilities to Azure DevOps:

- Complete-review voting and pull-request completion.
- Native source-diff review for non-Markdown files.
- Repository-wide file browsing outside the changed-file inventory.
- Organization identity and permission management.
