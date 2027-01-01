---
title: Review Item
type: term
id: review-item
language: en
label: Review Item
alt-labels:
- Review Items
definition: >-
  An interactive document, such as a plan or proposed change, that people review in the Promptless
  dashboard. Reviewers comment on it and answer its questions, and its author revises it at the same
  persistent link.
related-terms:
- suggestion
- task
scope-note: >-
  New organizations start with Review Items turned on. An agent writes one in MDX with the `review-artifact` CLI.
  A task that delivers a Review Item links to it in `review_item_url` and can report an empty
  suggestions list, so check `review_item_url` as well. Don't call a Review Item a suggestion, a
  docs PR, or a docs MR.
project-subsets:
- Promptless for Docs
sources:
- src/content/docs/docs/for-docs/automate/review-items.mdx
- src/content/docs/docs/for-docs/reference/mcp-tools.mdx
---
