---
title: backfill
type: term
id: backfill
language: en
label: backfill
alt-labels:
- backfills
hidden-labels:
- Replay recent PRs
definition: >-
  A run that applies a saved pull request or merge request trigger to pull requests that already exist,
  so Promptless catches up on documentation for work that merged before the trigger was watching.
related-terms:
- trigger
scope-note: Only GitHub PR and GitLab merge request triggers support it.
project-subsets:
- Promptless for Docs
sources:
- src/content/docs/docs/for-docs/connect/triggers.mdx#backfill-suggestions
designations:
- term: Replay recent PRs
  administrative-status: deprecated
  notes: Rejected. Use backfill.
---
