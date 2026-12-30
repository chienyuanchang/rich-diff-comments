---
PRD Name: Question Bank
"Feature Owner": Test User
status: draft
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

## Body paragraph

The status above tracks the review stage. Repeating the word draft here checks that body text does not pull a frontmatter comment away from its field.

## Review settings

| Setting | Default | Description |
|---------|---------|-------------|
| Review mode | Standard | Controls the default review flow. |
| `cache_size` | 256 | Maximum number of cached questions. |
| Legacy mode | Enabled | Supports older clients. |
| Guide | [Review guide](https://example.com/review-guide/v1) | Documents the review flow. |
