# Inline code comment anchors

`snake_case` sets the mode; `some_other_identifier` overrides it.

Later, `snake_case` sets it again.

## Manual check

1. In PR #2, open **Files changed** and switch this file to the rendered Markdown diff.
2. With the extension enabled, use the inline **+** on the first paragraph. Post a test comment and switch back to the source diff.
3. Confirm the comment is on line 3 (the paragraph with both identifiers), not line 5 (the paragraph starting with "Later"). Reload the rendered diff and check that the thread appears under the first paragraph.
