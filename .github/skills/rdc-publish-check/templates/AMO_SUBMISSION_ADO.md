# Firefox Add-ons submission: Azure DevOps v1.5.0

Use the [AMO Developer Hub](https://addons.mozilla.org/developers/) to submit **a new listed add-on**. Do not upload this to the existing GitHub add-on's listing.

## Package and compatibility

- Add-on: `releases/firefox/ado/1.5.0/rdc-firefox-ado-1.5.0.zip`
- Source: `releases/firefox/ado/1.5.0/rdc-firefox-ado-1.5.0-source.zip`
- Select **Firefox** (desktop 140+) only; leave **Firefox for Android** unchecked.
- Keep Gecko ID `markdown-pr-ado@chienyuanchang` for future ADO updates. Do not upload the Chrome/Edge ZIP.

## Name

```text
Markdown PR — Azure DevOps PR Comments
```

## Add-on URL

In the AMO **Add-on URL** field, enter only this slug—do not include `https://addons.mozilla.org` or a full URL. It uses allowed characters and is 24 characters (the limit is 30); confirm availability in the Developer Hub:

```text
markdown-pr-azure-devops
```

## Summary

```text
Comment on rendered Markdown in Azure DevOps PRs with inline threads, Changes, Outline, and keyboard navigation.
```

## Description

```markdown
Review Markdown in Azure DevOps pull requests without switching back to source diff. Add and manage inline comments directly in Markdown Preview.

- Comment on paragraphs, headings, lists, table rows, and code. Drag the + button across blocks to comment on a range.
- Read threads inline. Reply, resolve or reopen a thread, or use **Reply and resolve** to do both in one step. Edit or delete your own comments, and copy a comment link or its original Markdown.
- Write with a Markdown toolbar, Write/Preview tabs, and @mention suggestions.
- Use the Changes, Threads, and Outline tabs to jump across changed Markdown files. Filter to unresolved threads and fold headings to focus on the sections you want to review.
- Drag or resize the sidebar and collapse it when you need more space. Press Shift+T to return it to the top center.

Open an Azure DevOps pull request that changes a Markdown file, select Files, then select **Open Markdown Preview** in the sidebar. Hover over the rendered content to see the + button. Reload any pull request tab that was already open when you installed the add-on.

Works on dev.azure.com and legacy visualstudio.com organization URLs with your existing Azure DevOps session. No Personal Access Token, separate extension account, analytics, or telemetry is required or used.

Open source: https://github.com/chienyuanchang/rich-diff-comments

This independent extension is not affiliated with or endorsed by Microsoft.
```

## Categories, support, and license

| AMO field | Selection |
|---|---|
| Experimental | Leave unchecked. |
| Requires payment, paid services, or additional hardware | Leave unchecked. An Azure DevOps account with access to a test PR is sufficient. |
| Category | **Web Development** |
| Support email | Leave blank unless you have an address you want to publish for support. |
| Support website | `https://github.com/chienyuanchang/rich-diff-comments/issues` |
| License | **MIT License**, matching [LICENSE](../../../../LICENSE). |

Use [the 32 × 32 ADO icon](../../../../extensions/ado/icons/icon-32.png) and ADO screenshots for the listing.

## Privacy policy

Check **This add-on has a Privacy Policy**. Paste the full text of [PRIVACY_ADO.md](../../../../PRIVACY_ADO.md) and append:

```text
Firefox displays a data transmission notice at installation. The extension declares website content, browsing activity, personal communications, and personally identifying information. This covers the current pull request and its Markdown, normal request metadata including browser-managed Azure DevOps session cookies, review comments and replies, and Azure DevOps identities used to show authors and find teammates for @mentions. These review requests go only to the Azure DevOps origin you have open. The extension does not read raw session cookies or passwords and has no separate backend, analytics, or telemetry.
```

## Release Notes

Use if the initial submission presents a public release-notes field:

```text
First Firefox desktop release. Review rendered Markdown in Azure DevOps Preview, jump between changes, threads, and headings, and use Reply and resolve to finish a conversation in one step. Works with both dev.azure.com and legacy visualstudio.com organization URLs.
```

## Notes to Reviewer

```text
This is the first submission of the separate Azure DevOps add-on for Firefox desktop 140 and later. Select Firefox only, not Android.

Test PR: https://dev.azure.com/chienyuanchang/test-ado-md-comments/_git/test-ado-md-comments/pullrequest/1?_a=files

1. Sign in to Azure DevOps and open the test PR or any accessible PR with a changed .md file. In Files, choose Open Markdown Preview. If the tab was already open at installation, reload it first.
2. Hover a rendered paragraph to see the + button. Open the comment editor and try Write / Preview. Changes, Threads, and Outline let you navigate without leaving Preview.
3. On a test PR where your account can write comments, post a comment and open its inline reply editor. Enter a reply and select Reply and resolve. Reload and verify the reply and the resolved state. Type @ and at least two characters in a draft to test teammate suggestions.
4. Press t to collapse or expand the sidebar. Drag it, then use Shift+T to reset its position.

The add-on makes same-origin requests on dev.azure.com and the current organization's legacy visualstudio.com origin. These requests use the browser's existing Azure DevOps session. No separate extension login, backend, telemetry, or remote code is used. The required Firefox data declarations cover PR context, browser-managed request metadata, comments, and teammate identity lookup. The JavaScript is not minified or obfuscated, and the source ZIP includes build instructions.

The Android minimum-version warning does not apply to this desktop-only submission. web-ext also flags dynamic HTML assignments in the existing Azure DevOps review UI; the Firefox build uses the same scripts as the Chromium build.
```

If needed, supply a disposable test account that can comment and resolve threads in the **private** reviewer field only. Do not include credentials in a package, repository, or public listing.

## Source code and build instructions

Select **Yes** on the source-code question and upload the separate source ZIP in **Upload source code**. Include the exact tracked inputs used for the add-on (`extensions/ado/`, `src/lib/`, `src/adapters/ado.js`, `PRIVACY_ADO.md`, `LICENSE`, `scripts/dev-sync.ps1`, and `scripts/package.ps1`), a README, and an npm manifest and lockfile pinning the `web-ext` tool. Exclude generated files, `node_modules`, and local configuration. [Mozilla's source-code policy](https://extensionworkshop.com/documentation/publish/source-code-submission/) covers source needed to reproduce the staged Firefox package.

The ADO source manifest already contains the stable Firefox ID, desktop minimum version, and required data declarations; the packager validates and preserves these values in the submitted add-on. Build from the extracted source root on Windows with Node.js 24.18.0, Windows PowerShell, and `web-ext` 10.9.0. Install the lockfile with `npm ci` and put `node_modules\.bin` on `PATH`, then run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\package.ps1 -Target ado -Firefox
```

It writes `releases/firefox/ado/1.5.0/rdc-firefox-ado-1.5.0.zip`. For Firefox, the current packager also generates a temporary staged manifest before running `web-ext`. Verify the rebuilt archive has the same entry paths and file contents as the add-on ZIP; ZIP timestamps can differ.
