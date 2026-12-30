# Set up a Docs Factory with Promptless

These instructions are for a coding agent, such as Claude Code, Codex, or Cursor. The person who gave you this link wants Promptless to keep their docs current. Promptless watches the pull requests they merge, drafts the docs changes those need, and opens docs pull requests.

Work through the steps in order. Where a step says **Human**, stop and ask the person to act. Don't approve access or choose settings for them.

## Before you start

You need Node.js 22 or later, and code and docs on GitHub.com. For GitLab, or if setup fails, send the person to the [quickstart](https://promptless.ai/docs/for-docs/start-here/quickstart.md) to set up in the browser.

**Human:** Ask for these in one message:

- The email for their Promptless account. Signing in creates an account if they have none. Pricing is at https://promptless.ai/pricing.md.
- The repository that holds their docs. If they have no docs yet, use the repository where they want them. It needs at least a README, so offer to add one if it's empty.
- The repositories whose merged pull requests should update the docs.

If they mention a partner offer for Promptless, they redeem it where they found it before you run setup, and use the same email here.

## 1. Connect Promptless

Run this from a clone of one of the code repositories. Repeat `--source-repo` for each repository.

```bash
npx -y --package=@promptless/cli@latest promptless setup \
  --email <email> --docs-repo <owner/repo> --source-repo <owner/repo> </dev/null
```

When setup needs something, it exits with code 3 and prints a `Next:` command, such as:

```text
Next: npx -y @promptless/cli@latest setup --email <email> --docs-repo <owner/repo> --source-repo <owner/repo> --code <code>
```

That short form fails in CLI 0.4.4. Keep its flags, but start the command with `npx -y --package=@promptless/cli@latest promptless setup` and end it with `</dev/null`, so setup never waits at a prompt.

Expect two pauses:

1. **Human:** Promptless emails them an 8-digit code. Ask for it, and pass it as `--code`. It expires in 10 minutes.
2. **Human:** Setup prints a link to install the Promptless GitHub App. They open it, choose **Only select repositories**, and pick the docs repository and the code repositories they named. If they don't own the GitHub organization, an owner has to approve the install. Then run setup again.

Setup is done when it exits with code 0 and prints `Promptless is watching`. If it stops with a `promptless-error:` line, show the person the message. For `browser_sign_in_required`, they run the setup command themselves in a terminal, with `--browser` instead of `--email` and without `</dev/null`.

Setup changes nothing in their repository. It saves an API key in `~/.config/promptless/env`. Don't print or commit that key.

## 2. Connect yourself to Promptless

Add the Promptless MCP server:

- **Claude Code:** Run `claude mcp add --transport http promptless https://api.gopromptless.ai/mcp`. **Human:** They run `/mcp`, select **promptless**, and approve in the browser.
- **Codex:** Run `codex mcp add promptless --url https://api.gopromptless.ai/mcp`. If it doesn't start the sign-in itself, run `codex mcp login promptless`. **Human:** They approve in the browser.
- **Cursor:** Add `{"mcpServers": {"promptless": {"url": "https://api.gopromptless.ai/mcp"}}}` to `~/.cursor/mcp.json`, keeping any servers already there. **Human:** They select **Needs login** in Cursor's MCP settings and approve in the browser.

They sign in with the same email and choose the organization that setup used. If the Promptless tools don't appear, restart your session and continue from here.

Call `get_account_status`. Check that the docs repository is listed, and show the person any `next_steps`.

## 3. Add the first check

Promptless now looks for one recently merged change that the docs don't cover, and drafts it. If it finds one, the draft appears on the [Suggestions page](https://app.gopromptless.ai/suggestions). This first draft waits there until someone selects **Create PR**. Later ones open as pull requests.

Meanwhile, add a check for docs pull requests. **Human:** Ask which one they want first:

- **[Doc Detective](https://promptless.ai/docs/for-docs/improve/doc-detective.md)** runs documented steps against the real product. Pick this if they have a quickstart or an install guide.
- **[Vale](https://promptless.ai/docs/for-docs/teach/vale.md)** checks wording against their style rules. Pick this if they have a style guide or strong preferences. Promptless writes the config, and their CI needs a job that runs Vale.

Send the request with `submit_documentation_task`. Name the repository, and add what you know about the product and how to run it. For example:

- `Set up Doc Detective in acme/docs. Add tests for the quickstart, and a GitHub Actions workflow that runs them on pull requests.`
- `Set up Vale in acme/docs with our style rules.`

Follow the task with `wait_for_task_update`, and give the person the link to the result.

## 4. Agree on when a human reviews

By default, Promptless opens docs pull requests and a person merges each one. Leave it that way until they trust the results.

When they're ready to let some changes merge without review, an Admin adds a rule. **Human:** On the **Policies** tab of the [Configuration page](https://app.gopromptless.ai/configuration), they select **Add a rule**, set **Trigger** to one they trust, and turn on **Open a pull request automatically** and **Merge the pull request automatically**. Promptless still leaves a pull request open when it needs a decision or when the base branch is protected. See [Control when a suggestion publishes](https://promptless.ai/docs/for-docs/review/release-timing.md).

## Finish

Tell the person which repositories Promptless watches, where docs pull requests will arrive, which check you requested, and anything still waiting on them.

For anything these steps don't cover, see the [docs index](https://promptless.ai/docs/llms.txt).
