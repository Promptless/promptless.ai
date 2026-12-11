---
title: context source
type: term
id: context-source
language: en
label: context source
alt-labels:
- context sources
definition: >-
  A read-only integration that gives Promptless context for documentation work. Issue trackers, wikis, and
  shared drives provide the product knowledge behind a change. Docs analytics and support tools provide what
  readers search for and ask about.
related-terms:
- doc collection
- trigger
- read-only access
- issue
scope-note: >-
  Promptless reads a context source and never writes to it through that connection. Connecting a tool
  as a context source does not make it a trigger. Jira can be both, set up separately. Promptless reads
  docs analytics and support tools, such as a docs platform's analytics or Pylon, when a task asks it to
  find documentation gaps.
project-subsets:
- Promptless for Docs
sources:
- src/content/docs/docs/for-docs/connect/context-sources.mdx
- src/content/docs/docs/for-docs/teach/configuration-reference.mdx#context-sources
- src/content/docs/docs/for-docs/start-here/concepts.mdx#context-sources
---
