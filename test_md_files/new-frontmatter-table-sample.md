---
PRD Name: Review Queue
"Feature Owner": Sample Team
status: draft
reviewers:
  - reviewer-a
  - reviewer-b
---

# New frontmatter and table sample

This entire file is new in the PR. Its frontmatter and Markdown table have no previous version.

## Review settings

| Setting | Default | Description |
|---------|---------|-------------|
| Review mode | Standard | Applies to new reviews. |
| `cache_size` | 128 | Maximum number of cached questions. |
| Queue order | Oldest first | Shows the oldest pending review first. |

## Manual checks

1. In rich diff, confirm the frontmatter and the Markdown table both render in the new file, with no removed content.
2. Leave comments on `PRD Name`, `"Feature Owner"`, and `reviewers`. In source diff, check that each comment points to its YAML key line, not to the start of the file or an item in the list.
3. Leave a comment on the `cache_size` row. In rich diff, the editor and thread should appear directly below that row. In source diff, the comment should point to the matching Markdown row.
