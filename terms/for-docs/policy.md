---
title: policy
type: term
id: policy
language: en
label: policy
alt-labels:
- policies
definition: A set of rules or settings that controls what a system does.
narrower:
- publishing policy
related-terms:
- notification channel
- promptless.yaml
scope-note: >-
  Qualify it when the kind isn't clear, for example host policy. A PfD policy is the settings in promptless.yaml
  that control where Promptless sends notifications and escalations, and how it publishes suggestions.
  The default policy applies to every suggestion, and policy rules override it for the triggers or doc
  collections they match. Auto-merge and automatic PR creation are publishing settings inside a policy,
  not separate terms.
project-subsets:
- Promptless for Docs
- Promptless Instruction Governance
sources:
- src/content/docs/docs/for-docs/reference/configuration-reference.mdx#policies
---
