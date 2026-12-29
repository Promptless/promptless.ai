---
title: task
type: term
id: task
language: en
label: task
alt-labels:
- documentation task
definition: >-
  A documentation request that you or an AI agent send Promptless directly: from New Task, the API, the
  MCP server, Zapier, or a direct mention of Promptless in Slack or Microsoft Teams.
broader:
- trigger event
narrower:
- '@Promptless mention'
related-terms:
- Promptless MCP server
- Review Item
scope-note: >-
  A task is a trigger event someone asked for. An event that a watched pull request or a passively listened
  channel starts is not a task. The MCP tools use task for every trigger event. Custom task names a different
  concept, a trigger with standing instructions. New Task is the dashboard page for sending one, shown
  in the sidebar as New task. It offers Fast for small fixes, Default for most changes and Deep Analysis
  for large projects.
project-subsets:
- Promptless for Docs
sources:
- src/data/mcp/catalog.json
---
