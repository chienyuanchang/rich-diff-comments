# Firefox Add-ons submission: GitHub v1.18.0

Use the blocks below for the next version of the existing [GitHub add-on](https://addons.mozilla.org/en-US/firefox/addon/markdown-pr-comments-github/) in the [AMO Developer Hub](https://addons.mozilla.org/developers/).

## Package and compatibility

- Upload `releases/firefox/1.18.0/rdc-firefox-1.18.0.zip`, not the Chrome/Edge ZIP.
- Select **Firefox** (desktop 140+) only. Leave **Firefox for Android** unchecked.
- The package already contains the add-on ID `markdown-pr-github@chienyuanchang`. Keep it unchanged for updates. The listing URL below is separate from the ID.

## Name

Keep the name from the manifest, if already filled in:

```text
Markdown PR — Markdown PR Comments for GitHub
```

## Add-on URL

Keep the existing listing slug unchanged:

```text
markdown-pr-comments-github
```

## Summary

```text
Comment, reply, and resolve threads directly in rendered Markdown diffs on GitHub pull requests.
```

## Description

This is the listing description, not a field under **Submit a New Version → Describe Version**. Keep the feature descriptions consistent with Chrome and Edge, but leave the release history in **Release Notes**.

```markdown
Review Markdown pull requests on GitHub without switching back to source diff. Add inline comments, reply, and resolve threads directly in the rendered Markdown view on the Files changed tab.

- Comment on paragraphs, headings, lists, table rows, and code blocks. Drag the + button across blocks to comment on a range.
- Read existing review threads inline. Reply, resolve, or use Reply and resolve to do both in one step. Edit or delete your own comments, and copy a comment link or its original Markdown.
- Compose with a Markdown toolbar, preview, and @mention suggestions.
- Use the Changes, Threads, and Outline sidebar tabs to jump to edits, conversations, and headings. Fold sections, hide resolved threads or removed content, or opt in to automatically rendering selected Markdown files.
- Enable Listening to read changes aloud with sentence highlighting. Only on-device voices are offered by default. If you enable online voices and use one, your browser may send the PR text being read to its voice provider.
- Open What's new from the sidebar when you're ready. An unread dot marks feature updates, and you can hide the button in View options.

Open a GitHub pull request with Markdown changes, go to Files changed, and switch the Markdown file to rich diff using its document button. Hover over the rendered content to see the + button. Reload any GitHub PR tab that was already open when you installed the extension.

Works with your existing GitHub session on public and private repositories you can access. No personal access token or separate extension account is required. Review requests use GitHub; the extension has no backend, analytics, or telemetry.

Open source: https://github.com/chienyuanchang/rich-diff-comments

This independent extension is not affiliated with or endorsed by GitHub.
```

## Categories, support, and license

| AMO field | Selection |
|---|---|
| This add-on is experimental | Leave unchecked. |
| This add-on requires payment, non-free services or software, or additional hardware | Leave unchecked. A free GitHub account is sufficient to test posting comments. |
| Categories | **Web Development**. No additional category needed. |
| Support email | Leave blank unless you have an address you want to publish for support. |
| Support website | `https://github.com/chienyuanchang/rich-diff-comments/issues` |
| License | **MIT License**, matching [LICENSE](../../../../LICENSE). |

## Privacy policy

Check **This add-on has a Privacy Policy**. Paste the full text of the GitHub extension's [PRIVACY.md](../../../../PRIVACY.md), not just its URL or the separate Azure DevOps policy. Append this Firefox-specific paragraph:

```text
Firefox displays a data transmission notice at installation. The extension declares website content, browsing activity, and personal communications for its GitHub review features. This covers the current pull request and repository context, GitHub request metadata (including the existing session cookies sent to GitHub by the browser), and review comments and replies. The notice does not enable online voices. Those remain off unless you select Allow online voices in the extension's View options.
```

## Release Notes

Paste into **Submit a New Version → Describe Version → Release Notes**. These notes are public. Keep them in sync with the current version in [CHANGELOG.md](../../../../CHANGELOG.md); do not paste the Chrome and Edge three-version summary.

```text
Edited tables now appear once in rich diff, with only added, removed, or edited rows highlighted. In edited cells, the old value is struck through beside the new one, and link destination changes are shown even when the link text stays the same. Comments on a table row appear right beneath that row.

Comments on frontmatter fields now land on the right line even when a field name contains a space, and table header comments no longer jump to matching text earlier in the document.

Clicking the help button again now closes What's new, just like the × button.
```

## Notes to Reviewer

Paste into **Submit a New Version → Describe Version → Notes to Reviewer**. Only you and AMO reviewers can see these notes.

```text
This is a minor update for Firefox desktop 140 and later. It shows edited Markdown tables cell by cell and places table-row comments beneath their row. Extension permissions, host access, and data transmission declarations are unchanged from the listed v1.17.2.

Read-only example: https://github.com/chienyuanchang/rich-diff-comments/pull/28/files
1. Open Files changed and use the document button on CHANGELOG.md to switch to rich diff (rendered Markdown). If the page was open before installation, reload it.
2. Hover a changed paragraph to reveal the inline + button. Open the comment box and try Write / Preview. You can also use the Changes and Outline sidebar tabs to navigate the diff.
3. For write testing, sign in to GitHub and use a test pull request with a changed .md file. Post a comment on a changed paragraph, reopen the inline thread, and try Reply and resolve using an account allowed to resolve that thread. Reload and verify the reply and resolved state. There is no separate extension login.
4. Open View options to enable Listening if an on-device voice is available. The separate Allow online voices option is off by default. When an online voice is used, the browser may send the spoken PR text to its provider.
5. To verify the change, open https://github.com/chienyuanchang/rich-diff-comments/pull/2/files and switch test_md_files/frontmatter-sample.md to rich diff. The Review settings table appears once: the cache_size row shows 256 struck through beside 512, Legacy mode is marked removed, Cache policy is marked added, and Review mode is unmarked. Open the comment box on the cache_size row; it appears directly beneath that row. No need to post a comment.

The add-on sends review requests to GitHub using the browser's existing GitHub session. No extension backend, analytics, or telemetry is used. The Android compatibility warning does not apply to this desktop-only submission. The uploaded version still has dynamic innerHTML warnings, including paths that render GitHub's HTML for comment previews and review threads.

Source: https://github.com/chienyuanchang/rich-diff-comments
The submitted JavaScript is not minified or obfuscated. The README in the accompanying source ZIP contains step-by-step instructions to reproduce the submitted add-on, including its generated changelog data and Firefox manifest.
```

For full write testing, append the URL of a disposable test PR and a dedicated GitHub test login in the **private** reviewer field. Confirm the login can access the PR, post comments, and resolve a thread. Do not use a personal login or put credentials in this document, the package, or the public listing. The public example above is for read-only testing.

## Source code and build instructions

For v1.18.0, select **Yes** and upload `releases/firefox/1.18.0/rdc-firefox-1.18.0-source.zip` in **Upload source code**. Its README includes the rebuild steps, and its npm lockfile pins `web-ext` 10.9.0 and its dependencies.

Provide a matching source archive and include these rebuild steps in its README or in the private reviewer notes. [AMO's source submission policy](https://extensionworkshop.com/documentation/publish/source-code-submission/) also covers custom pre-processing: the build generates `changelogData.js` from `CHANGELOG.md` and writes the Firefox-specific manifest.

1. Use the exact source snapshot used to build the uploaded ZIP, including `extensions/github/`, `src/lib/`, `CHANGELOG.md`, `PRIVACY.md`, `scripts/dev-sync.ps1`, and the Firefox-capable `scripts/package.ps1`. Do not include credentials, local-only files, or installed dependencies. Record the exact `web-ext --version` used and include the build tool's dependency lockfile if using a project-local npm install.
2. The original build used Windows x64, Windows PowerShell, Node.js 24.18.0, and Mozilla `web-ext` 10.x. Install the recorded `web-ext` version from npm and put `web-ext` on `PATH`.
3. From the extracted source root, run:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\package.ps1 -Target github -Firefox
   ```

4. The script syncs source and privacy files, generates the bundled changelog, applies the Firefox data declaration, lints the package, and writes `releases\firefox\1.18.0\rdc-firefox-1.18.0.zip`. Compare the extracted files with the uploaded package; ZIP metadata such as timestamps can differ.
