---
title: trigger
type: term
id: trigger
language: en
label: trigger
alt-labels:
- triggers
definition: >-
  A rule that tells Promptless which events start documentation work, such as a pull request merging in
  a repository or a message in a watched Slack channel.
narrower:
- schedule trigger
related-terms:
- backfill
- context source
- doc collection
- passive listening
- trigger event
- feature flag
- webhook
scope-note: >-
  The rule, not the occurrence. One event that matches a trigger is a trigger event. A trigger decides
  when work starts. A context source only supplies background, and a doc collection is where the update
  lands. Built-in triggers, such as @Promptless mentions and API requests, are always on once their integration
  is connected.
project-subsets:
- Promptless for Docs
sources:
- src/content/docs/docs/for-docs/reference/configuration-reference.mdx#triggers
- src/content/docs/docs/for-docs/reference/configuration-reference.mdx#built-in-triggers
---
