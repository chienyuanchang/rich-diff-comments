---
PRD Name: Question Bank v2
"Feature Owner": Test User
area: testing
Target Release: 2027-Q1
reviewers:
  - alice
  - bob
---

# Frontmatter sample

This file starts with YAML frontmatter. GitHub renders it as a table at the top of the rich diff.

## What to check

- A comment on a frontmatter row should land on that field's line in the source diff, including fields whose names contain spaces or quotes.
- After a field is removed in a pull request, comments on the remaining fields should still land on their own lines.
- Comments on the body below should land on the body, not on a frontmatter line.
- A comment on a Markdown table row should appear directly below that row and point to its line in the source diff.
- In **Review settings**, `Review mode` should stay unmarked, `cache_size` should show an edited cell, `Legacy mode` should show as removed, and `Cache policy` should show as added.
- The **Review guide** link should show a change even though only its destination changed.

## Body paragraph

The draft status was removed from the frontmatter. Comment on `PRD Name`, `"Feature Owner"`, and `area`, then check in source diff that each comment points to its own YAML line. Comment on this paragraph to check that it points to the body instead.

## Review settings

| Setting | Default | Description |
|---------|---------|-------------|
| Review mode | Standard | Controls the default review flow. |
| `cache_size` | 512 | Maximum number of cached questions. |
| Guide | [Review guide](https://example.com/review-guide/v2) | Documents the review flow. |
| Cache policy | LRU | Evicts the least recently used questions. |
