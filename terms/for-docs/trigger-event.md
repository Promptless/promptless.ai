---
title: trigger event
type: term
id: trigger-event
language: en
label: trigger event
alt-labels:
- trigger events
definition: >-
  One event that matched a trigger and started Promptless work, such as one merged pull request or one
  Slack thread.
narrower:
- task
related-terms:
- suggestion
- trigger
- webhook
scope-note: >-
  A trigger event can produce no suggestion, one, or several. The MCP tools call every trigger event a
  documentation task and identify it by trigger_event_id.
project-subsets:
- Promptless for Docs
sources:
- src/data/mcp/catalog.json
---
