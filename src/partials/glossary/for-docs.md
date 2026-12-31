---
type: term-set
language: en
---

Admin role
organization admin
organization administrator
Admin
:   The Promptless role that can change organization settings, integrations, configuration, and billing, and manage members.

Agent Knowledge Base
Knowledge Base
:   The files Promptless reads to learn your documentation style, product context and workflow preferences, such as PROMPTLESS.md and promptless.yaml.

agent-ready docs
:   Documentation that AI agents can read, search, and cite on their own. This may include llms.txt files, a read-only docs MCP server, page actions, agent-readiness scoring, and more.

AGENTS.md
:   A repository file that gives coding agents instructions.

API key
:   A key that authenticates calls to an API, such as the Promptless API or a model provider's API.

assignee
:   A team member a suggestion is assigned to. A suggestion can have more than one.

audience
audiences
:   A group that a set of content, such as docs or agent instructions, is written for, described as a role in a context. An audience says who the content is for and who it is not for.

backfill
backfills
:   A run that applies a saved pull request or merge request trigger to the open and merged pull requests from a recent period, so Promptless catches up on documentation for changes it didn't handle.

branch
:   A named line of commits in a repository.

calibration
:   The early period when Promptless learns your team's preferences from the first suggestions you publish and the feedback you give.

changelog
changelogs
:   A file or page that records a product's changes.

citation
citations
:   A link from a suggestion to the source that backs a change, such as a pull request, a ticket, or a Slack thread.

code repository
source code repository
source repository
:   A repository that holds a product's source code, as opposed to its docs.

coding agent
AI agent
:   An AI tool that writes and changes code for a developer.

commit
:   One recorded change to the files in a repository, with an author and a message.

connection health
:   The status label on an Integrations page card. Connected means the latest check succeeded. Problem means Promptless could not verify the integration or reach the service. Needs reconnect means the authorization expired or was disconnected.

connection
:   One authorized link between your Promptless organization and an account on another service, such as your GitHub organization or Atlassian site.

content strategy
:   The goals, audiences, personas, and critical user journeys that say what your docs are for, who they serve, and what readers need to do.

context source
context sources
:   A read-only integration that gives Promptless context for documentation work. Issue trackers, wikis, and shared drives provide the product knowledge behind a change. Docs analytics and support tools provide what readers search for and ask about.

credential
:   A value that proves identity to a service, such as an API key, an access token, a password, or a service account key.

critical user journey
CUJ
critical user journeys
:   A path a reader takes through your docs to get something done. Each journey names the pages that carry a step.

custom task
:   A workflow you teach Promptless by pairing a trigger, which sets when it runs, with written instructions for what Promptless does. Examples include reviewing contributor PRs and turning weekly analytics into suggestions.

dashboard
Promptless dashboard
:   The Promptless web app, where your team reviews Promptless's work and changes settings.

data retention
retention policy
retention
:   How long a service keeps each kind of data, and when it deletes it.

Deep Analysis
:   A New Task option for large documentation projects, such as audits, section rewrites, and multi-page work. Promptless plans the work before it drafts.

doc collection
doc collections
:   A set of documentation that Promptless maintains and publishes updates to. It is a Git repository, or a folder or space in a supported component content management system (CCMS). Each doc collection has its own settings, such as its default branch and path scope.

docs-as-code
docs as code
:   An approach that keeps documentation as source files in a Git repository, changed through pull requests and published by a build.

docs as tests
docs-as-tests
:   An approach that runs the procedures in your docs against the product as tests. A page whose steps don't match the product fails, the way broken code fails a test.

docs debt
:   The backlog of stale steps, off-style prose, duplicate pages, and outdated structure that builds up in a large docs set.

docs goal
docs goals
:   One job that your documentation does for the business, stated in a sentence, such as cutting support tickets.

docs MCP server
:   A read-only MCP server that a docs site serves so AI agents can search and read its pages.

docs migration
:   A one-time project that moves documentation off a hosted platform and onto a Git-backed docs-as-code platform, with redirects from old URLs.

docs MR
documentation MR
docs merge request
documentation merge request
:   The GitLab merge request that Promptless opens in a doc collection to ship a suggestion.

docs platform
documentation platform
:   The system that builds, hosts, or manages your docs, such as Starport or a component content management system (CCMS).

docs PR
documentation PR
docs pull request
documentation pull request
:   The GitHub pull request that Promptless opens in a doc collection to ship a suggestion.

docs repository
documentation repository
:   A Git repository that holds a doc collection, where Promptless opens docs PRs or docs MRs.

documentation gap
documentation gaps
doc gap
:   A reader question that the docs don't answer, or answer only in part or wrongly. Search terms, support tickets and assistant questions show where gaps are.

feature flag
:   A switch that turns a product feature on or off without a deploy, managed in a service such as LaunchDarkly.

feedback
:   The requested changes, comments and close reasons you give Promptless on a suggestion.

hook
If, then hook
:   A rule or script that runs when a set event or condition occurs.

issue
:   A work item in an issue tracker, such as a Jira issue, a Linear issue, or a GitHub issue.

llms.txt
:   A plain-text file at a docs site's root that names the site and links AI agents to plain-text versions of its pages.

localization
:   Publishing docs in more than one language and keeping the translations current as the source pages change.

Model Context Protocol
MCP
:   An open protocol that lets AI tools call outside services.

merge request
MR
:   GitLab's request to merge one branch's changes into another, the GitLab counterpart of a pull request.

model
language model
:   A large language model that an AI tool uses to read and write text.

notification channel
:   A Slack or Microsoft Teams channel where Promptless announces suggestions.

Open Source Program
open-source program
:   The Promptless program that makes Promptless free for eligible open-source projects, such as projects in the CNCF or the Linux Foundation.

organization
Promptless organization
:   A shared account that groups a team's members and resources on a service, such as Promptless, GitHub or Atlassian.

passive listening
passive channel listening
:   A way of starting work where Promptless reads every message in the Slack or Microsoft Teams channels you choose, without being mentioned, and drafts a suggestion when a conversation shows a docs gap.

path scope
path scope limit
:   The folders and files in a doc collection that Promptless may create or change.

people directory
:   The records Promptless keeps of each team member's accounts across connected tools.

permissions
permission
:   What a person, app or service is allowed to read or change in another service, such as the OAuth scopes, app permissions or token role an integration grants.

persona
personas
:   One reader modeled from an audience, with the goals, knowledge, and questions they bring to your docs.

pilot
pilots
:   A limited trial of a product or a change on your own work before you adopt it more widely.

policy
policies
:   A set of rules or settings that controls what a system does.

Promptless Capture
:   The Promptless for Docs feature that keeps product screenshots in your docs current. When a change affects a screen your docs show, Promptless opens your product, captures a new screenshot, and proposes it in a suggestion.

Promptless connector
connector
Claude connector
ChatGPT app
:   The Promptless MCP server as Claude and ChatGPT use it.

Promptless for Docs
:   The Promptless product that keeps a team's documentation current. It drafts suggestions from code changes, conversations and requests, and publishes each one to your docs platform for your team to review.

Promptless MCP server
MCP server
Promptless MCP
:   The Promptless server that AI assistants and code editors connect to through the Model Context Protocol (MCP). It lets them submit and follow tasks, and review or edit suggestions.

PROMPTLESS.md
:   The main instruction file in your Agent Knowledge Base. It holds the standing rules Promptless follows on every task.

@Promptless mention
@Promptless
mention
:   A message or comment that tags @Promptless to ask it for documentation work directly, such as in Slack, Microsoft Teams, GitHub or GitLab.

promptless.yaml
:   The configuration file that defines your doc collections, triggers, context sources, policies, and where your style rules live. It lives in your Agent Knowledge Base.

prose linter
prose linters
:   A tool that checks documentation text against style rules, such as terminology, capitalization, and sentence length.

publishing policy
:   The policy settings that control how Promptless publishes a suggestion: whether it opens a docs PR, merges it automatically, and what the PR contains.

pull request
PR
:   A GitHub request to merge one branch's changes into another, where reviewers comment and approve before the merge.

read-only access
read-only
read access
:   Access that lets an account or app read a service's content but not change it.

redirects
redirect
:   Rules that send readers, search engines or other clients from one URL to another, such as from an old page URL to its new page after a move or a migration.

release notes
:   Published notes that describe what changed in one product release.

repository
:   A Git project that holds files and their history, on GitHub, GitLab, or another Git host.

Review Item
Review Items
:   An interactive document in the Promptless dashboard, such as a plan, an investigation, or a proposed change, that people review at one persistent link. Reviewers comment on it and answer its questions, and the agent that wrote it revises it at the same link.

review queue
Suggestions page
:   The list of open suggestions in the dashboard, where your team claims, assigns, filters, and triages them.

role
roles
:   A named set of permissions that a member or account has on a service, such as the Admin, Editor, or Collaborator role in a Promptless organization.

schedule trigger
schedule
scheduled trigger
:   A trigger that runs standing instructions on a repeating schedule, with no other event needed. Use it for recurring checks, such as comparing the changelog with recent releases.

security review
vendor review
:   A buyer's review of Promptless's security, data handling and compliance before purchase, often with a questionnaire.

service account
:   A non-human account that a service or program uses to act on its own.

sign in
:   To prove who you are to Promptless or another service, such as GitHub, so you can use it.

source PR
code PR
:   The pull request in a code repository whose change started Promptless work.

Starport
:   A managed docs-as-code framework from Promptless. Promptless sets up your docs site and its build and deploy pipeline, and keeps the framework current.

style guide
:   Your team's written rules for documentation style.

suggestion
suggestions
:   A documentation change that Promptless proposes when a trigger event shows your docs need an update.

task
documentation task
:   A documentation request that you or an AI agent send Promptless directly: from New Task, the API, the MCP server, Zapier, or a direct mention of Promptless in Slack or Microsoft Teams.

term base
:   The list of terms your docs use, each with its definition, the forms allowed, and the forms to avoid.

trigger event
trigger events
:   One event that matched a trigger and started Promptless work, such as one merged pull request or one Slack thread.

trigger
triggers
:   A rule that tells Promptless which events start documentation work, such as a pull request merging in a repository or a message in a watched Slack channel.

versioned docs
:   Documentation that keeps more than one product version live, with each version on its own branch or in its own folder.

webhook
:   An HTTP request a service sends when something happens in it, such as a merged pull request.
