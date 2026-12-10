---
type: term-set
language: en
---

agent instructions
instructions
:   The guidance AI agents load while they work, such as skills, rules, and project files like AGENTS.md.

agent session
session
agent sessions
:   A period of work that an AI agent records in its own logs.

analyzer release
analyzer releases
:   A version of the trace analyzer.

asset
assets
:   A file that a project uses or publishes, such as an image or a download.

canonical trace
:   A trace's records organized into one common form for analysis, whichever agent produced them.

cloud integration grant
:   An authorization an admin creates so agent runs in cloud sandboxes can enroll themselves and upload traces.

collector
:   The program on a host that reads an agent's native session logs and uploads new records to the trace analyzer.

evidence occurrence
:   The link between a finding and one session where it appeared, including what happened there.

finding
findings
:   A problem or result that a check, review or analysis reports.

Friction Analyzer
:   The analysis component inside the trace analyzer. It examines finished or quiet sessions with the configured model provider and Instruction Hub context.

GitOps
:   Managing deployment configuration in a Git repository that a controller applies to your infrastructure.

host enrollment
enrollment
:   The browser approval that connects a host to a Promptless organization and its trace analyzer, so PIG collects that host's sessions.

host runtime
:   The collector that the pig plugin includes when trace ingestion is on. It runs on each host and uploads agent sessions.

host
hosts
:   A machine or service that runs or serves something, such as a workstation where an AI agent runs, or a Git host like GitHub.

hub release
hub releases
:   The versioned result of compiling an Instruction Hub's selected plugins for its selected targets.

Instruction Hub
hub
:   A Git repository that holds the shared instructions your team maintains for AI agents, including assets, plugin definitions and a hub.yaml configuration.

instruction repository
:   A GitHub repository of agent instructions that an organization admin selects for the trace analyzer to analyze.

marketplace
:   A catalog where users find and install apps or plugins, such as the Vercel Marketplace.

model provider
model providers
:   A company or service that hosts language models for other software to call, such as OpenAI, Azure OpenAI or AWS Bedrock.

object storage
trace bucket
:   Cloud storage that keeps data as objects in buckets, such as Amazon S3 or Google Cloud Storage.

pig CLI
pig toolchain
:   The pig command-line tool that scaffolds, scans, validates, and compiles an Instruction Hub.

Promptless Instruction Governance
PIG
Instruction Governance
:   The Promptless product that governs the instructions AI agents use. Teams publish shared instructions from an Instruction Hub, learn how they perform in real agent sessions, and review evidence-backed changes.

PIGDeployment
:   The Kubernetes custom resource that declares one PIG trace analyzer deployment: its release, storage and analysis settings.

plugin
plugins
:   An add-on that a user installs in a tool to extend what it does.

quiet window
:   How long the trace analyzer waits after it last receives data for an agent session before it analyzes that session.

release
:   A version of software that its team publishes for users.

remediation
remediations
proposed fix
:   The proposed change to your agent instructions that addresses a finding.

schema migration
:   A change to a database's schema that software applies when it upgrades.

self-hosting
self-hosted
:   Running software on infrastructure your organization controls.

skill
skills
:   A reusable procedure for an AI agent, with a description of when to use it.

supervisor
:   The trace analyzer's update controller. By default it moves the analyzer to each new stable release.

target
targets
:   An agent format that the pig CLI builds plugins for: claude, codex, cursor, or gemini.

trace analyzer
analyzer
analyzer worker
:   The PIG service your team deploys in its own cloud. It receives traces from enrolled hosts, stores them, analyzes agent sessions for findings, and sends the findings to Promptless.

trace ingestion
:   The PIG setting that turns on trace collection for a hub, so the pig plugin includes the host runtime.

trace
traces
:   A record of one agent session, rebuilt from the agent's own logs. It can hold messages, tool activity and timestamps.

workload identity
:   A cloud provider's way to give a Kubernetes workload, such as the trace analyzer, cloud permissions without a stored key.
