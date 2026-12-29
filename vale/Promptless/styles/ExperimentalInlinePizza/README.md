# `ExperimentalInlinePizza`

Vale rules for wording and sentence structure that make a reader stop or go back. The rules apply to poor communication, whoever or whatever wrote it, and they don't detect AI writing.

The package ships this style, and no default enables it. To use it, add the style to `BasedOnStyles` in your own `.vale.ini`. Its rules can change or disappear. The tables show which ones are candidates for a shared house style.

## Read the results

The style has 53 rules from two rounds of work, with a separate measurement for each round. The evidence for the first 38 is a single run on 836,000 words of public documentation from late 2022. Except for `Lands`, their authors didn't use that text. One AI agent read every hit.

- **Hits** counts matches in that text. Repeated lines in one project count once.
- **False** counts hits where the sentence read well already, or where the advice would not improve it.
- **Candidate** means at least 10 hits, with at most one in five false.
- **Limits** apply to a rule with at least six hits. More than half false drops the rule. More than a third false turns a warning into a suggestion.
- **Not enough evidence** means fewer than 10 hits. The rule stays experimental, however good its count looks.

### What does this word point to?

| Rule                     | Level      | Before                                             | Better                                             | Hits | False | Recommendation      |
| ------------------------ | ---------- | -------------------------------------------------- | -------------------------------------------------- | ---: | ----: | ------------------- |
| `FormerLatter`           | warning    | `The latter is faster`                             | `Streaming is faster`                              |   16 |     0 | Candidate           |
| `ParagraphOpensWithThis` | suggestion | `This can fail.`                                   | `A retry can fail.`                                |    6 |     2 | Not enough evidence |
| `PronounHeading`         | suggestion | `Why nothing stopped it`                           | `Why validation missed the duplicate`              |    0 |       | Not enough evidence |
| `AmbiguousOfThem`        | suggestion | `Hosts run old servers, so we stopped ten of them` | `Hosts run old servers, so we stopped ten servers` |    2 |     2 | Not enough evidence |
| `SessionReference`       | suggestion | `As requested, the limit is 10.`                   | `The limit is 10 to match the API.`                |    0 |       | Not enough evidence |
| `MissingArticle`         | suggestion | `returns error`                                    | `returns an error`                                 |   13 |     6 | Keep experimental   |

### Who does what?

| Rule                 | Level      | Before                                           | Better                                 | Hits | False | Recommendation      |
| -------------------- | ---------- | ------------------------------------------------ | -------------------------------------- | ---: | ----: | ------------------- |
| `NoActorAfterOpener` | warning    | `Before upgrading, it is recommended to back up` | `Before upgrading, back up`            |   23 |     2 | Candidate           |
| `ThisIsDone`         | warning    | `This is done by adding a flag`                  | `Add a flag`                           |   19 |     0 | Candidate           |
| `BuriedVerb`         | warning    | `allows the creation of volumes`                 | `lets you create volumes`              |   12 |     0 | Candidate           |
| `ActionAsSubject`    | warning    | `Validation is performed by the gateway`         | `The gateway validates`                |    4 |     1 | Not enough evidence |
| `ActionStack`        | suggestion | `the plugin reload error handling is slow`       | `how the plugin handles reload errors` |    2 |     0 | Not enough evidence |
| `SoftwareDuty`       | warning    | `is responsible for writing the file`            | `writes the file`                      |    7 |     1 | Not enough evidence |
| `NegatedObject`      | suggestion | `performs no validation`                         | `doesn’t validate`                     |    0 |       | Not enough evidence |

### Where is the main point?

| Rule                 | Level      | Before                                     | Better                              | Hits | False | Recommendation      |
| -------------------- | ---------- | ------------------------------------------ | ----------------------------------- | ---: | ----: | ------------------- |
| `DummyThere`         | suggestion | `There are three plugins that cache pages` | `Three plugins cache pages`         |   23 |     2 | Candidate           |
| `OpenerWithoutComma` | suggestion | `For example the setter fails`             | `For example, the setter fails`     |   21 |     0 | Candidate           |
| `AnnouncedPoint`     | warning    | `The important thing is that it retries`   | `It retries`                        |    3 |     0 | Not enough evidence |
| `CaveatTail`         | warning    | `, but note that writes take longer`       | `, but writes take longer`          |    3 |     0 | Not enough evidence |
| `WhatOpener`         | suggestion | `What we need is a key`                    | `We need a key`                     |    1 |     0 | Not enough evidence |
| `IsWhatVerb`         | suggestion | `The key is what grants access`            | `The key grants access`             |    4 |     2 | Not enough evidence |
| `FactThat`           | warning    | `due to the fact that it expired`          | `because it expired`                |    1 |     0 | Not enough evidence |
| `DocumentTries`      | warning    | `This guide aims to explain`               | `This guide explains`               |    2 |     0 | Not enough evidence |
| `LongSubject`        | suggestion | `Any plugin that [9 or more words] must`   | `If a plugin [condition], it must`  |    2 |     0 | Not enough evidence |
| `SplitSubject`       | warning    | `The option, which [8 or more words], is`  | `The option is ready. It also …`    |    6 |     2 | Not enough evidence |
| `LongParenthesis`    | warning    | `Raise the limit (15 or more words) with`  | `Raise the limit with this command` |    3 |     0 | Not enough evidence |
| `CountStub`          | suggestion | `Two options.`                             | `You can retry or skip.`            |    0 |       | Not enough evidence |

### How does this follow?

| Rule                | Level      | Before                                 | Better                                    | Hits | False | Recommendation      |
| ------------------- | ---------- | -------------------------------------- | ----------------------------------------- | ---: | ----: | ------------------- |
| `CommaSplice`       | warning    | `The file is new, it has no history`   | `The file is new. It has no history`      |   25 |     4 | Candidate           |
| `OrphanClause`      | warning    | `Which means it is slow.`              | `…, which means it is slow.`              |    3 |     0 | Not enough evidence |
| `WithBeing`         | warning    | `, with 500 being the default`         | `. The default is 500`                    |    7 |     1 | Not enough evidence |
| `ChainedWhich`      | warning    | `, which locks it, which blocks reads` | `, which locks it. The lock blocks reads` |    2 |     1 | Not enough evidence |
| `CausalChain`       | suggestion | `, so it misses, so it is slow`        | `, so it misses. The load is then slow`   |    1 |     1 | Not enough evidence |
| `DoubledConnective` | warning    | `so therefore`                         | `so`                                      |    0 |       | Not enough evidence |
| `NotUnless`         | warning    | `does not run unless the key is set`   | `runs only if the key is set`             |    5 |     1 | Not enough evidence |
| `DoubleNegative`    | warning    | `not uncommon`                         | `common`                                  |    0 |       | Not enough evidence |
| `VagueLink`         | suggestion | `risks associated with caching`        | `risks of caching`                        |    1 |     0 | Not enough evidence |

### Which plain word does this stand for?

| Rule             | Level      | Before                         | Better                             | Hits | False | Recommendation              |
| ---------------- | ---------- | ------------------------------ | ---------------------------------- | ---: | ----: | --------------------------- |
| `Lands`          | warning    | `The fix lands on Friday`      | `The fix ships on Friday`          |    4 |     0 | Candidate, as a word choice |
| `GatesVerb`      | suggestion | `Reliability gates the launch` | `The launch requires reliability`  |    0 |       | Not enough evidence         |
| `CoinedCompound` | suggestion | `an event-shaped record`       | `a record with the event’s fields` |    0 |       | Not enough evidence         |
| `RedGreenResult` | suggestion | `CI is red`                    | `The CI unit tests fail`           |    0 |       | Not enough evidence         |

### Notes on these rules

- **`Lands` is a word-choice rule.** A hit is false only for a literal use, a name, or a quotation. The style wants the plain verb even where the meaning is clear. Its author had already searched this text for the word, so the count isn't independent.
- **`MissingArticle` ran as a warning** in this measurement and is now a suggestion. All six false hits are short changelog entries or error messages in a list.
- **Two rules absorbed others.** `NoActorAfterOpener` includes `DanglingPassive`, which had two hits, both correct. `PronounHeading` includes `NegatedHeading`, which had none.
- **`BareIdentifier` is out.** It flagged names with underscores that aren't marked as code. Seven of its 11 hits were false, all on one page that sets argument names in bold or italics.
- **Some hits get a second alert.** `Promptless.PassiveVoice` also reports nearly every `ThisIsDone` hit, so turn off one of the two.

### More frequent in AI-written text

Four rules match much more often in a 58,000-word set of documents that AI models wrote for this work. The human text is the same 836,000 words plus the 5.14 million used in the earlier measurement. The rules' authors worked from the AI set, so these rates may be too high.

| Rule                     | AI hits | AI, per million words | Human, per million words |
| ------------------------ | ------: | --------------------: | -----------------------: |
| `PronounHeading`         |      26 |                   445 |                      2.3 |
| `Lands`                  |       9 |                   154 |                      8.4 |
| `WhatOpener`             |       5 |                    86 |                      3.9 |
| `ParagraphOpensWithThis` |       4 |                    68 |                      7.2 |

## The earlier 15 rules

These rules mostly catch wording that says nothing. Their measurement uses different text, so don't compare their counts with the tables above. **Hits** and **False** come from 5.14 million words of public documentation. **False** includes arguable hits, and an empty cell means that nobody has read them. The last three columns are hits per million words.

| Rule                   | Level      | Catches                                                 | Hits | False | New text | Tuning text | AI-assisted | Recommendation                                      |
| ---------------------- | ---------- | ------------------------------------------------------- | ---: | ----: | -------: | ----------: | ----------: | --------------------------------------------------- |
| `StackedHedges`        | error      | Two hedges on one claim: `could potentially`            |   20 |     2 |      3.9 |         4.8 |         2.0 | Candidate                                           |
| `StockPhrases`         | error      | Empty openers: `At its core,`                           |   24 |     0 |      4.7 |        10.2 |         1.3 | Candidate                                           |
| `PromotionalWords`     | warning    | Praise with no fact: `seamless`, `boasts a`             |   73 |    11 |     14.2 |        44.4 |         3.3 | Candidate. Mostly evidence about `seamless`         |
| `DecorativeEmoji`      | warning    | Emoji around headings and items, styled Unicode letters |   31 |     2 |      6.0 |        17.1 |         0.7 | Candidate                                           |
| `ChatResidue`          | error      | Chat replies: `Let me know if you'd like me to`         |    1 |     1 |      0.2 |         0.0 |         4.0 | Candidate for its low noise only. No real catch yet |
| `LeadIns`              | warning    | Announcements: `Let's dive`, `Here's why`               |   30 |    11 |      5.8 |         3.4 |         6.6 | Keep experimental. Too many false hits              |
| `EmptyEmphasis`        | warning    | Adverbs that insist: `genuinely`, `squarely`            |   11 |     8 |      2.1 |         0.7 |        44.2 | Keep as a warning, as a word choice                 |
| `TrailingSignificance` | warning    | Opinions in a trailing clause: `, fostering trust`      |    9 |     8 |      1.8 |         1.4 |         1.3 | Keep as a warning, as a style choice                |
| `FigurativeNouns`      | warning    | Metaphors for a mechanism: `load-bearing`, `flywheel`   |    0 |       |      0.0 |         0.0 |        26.4 | Keep experimental. No hits in human text to judge   |
| `StockClosers`         | warning    | Announced summaries and platitudes: `In summary,`       |   13 |       |      2.5 |         8.2 |         0.7 | Keep experimental. Some summaries introduce content |
| `RestatedLabel`        | suggestion | A bold label repeated by its sentence                   |   39 |       |      7.6 |         0.7 |         3.3 | Keep experimental. Glossaries need the repetition   |
| `DashSubstitutes`      | suggestion | A spaced hyphen or en dash used as an em dash           |  403 |       |     78.5 |       164.5 |         6.6 | Keep experimental. A common human habit             |
| `UnnamedSources`       | warning    | Claims credited to nobody: `experts believe`            |    6 |       |      1.2 |         0.7 |         1.3 | Keep experimental. Few hits                         |
| `StackedTransitions`   | warning    | Two or more formal transitions in one paragraph         |    2 |       |      0.4 |         0.0 |         0.0 | Keep experimental. Few hits                         |
| `RhetoricalQuestion`   | warning    | A short question answered at once: `The result?`        |    1 |       |      0.2 |         0.0 |         0.0 | Keep experimental. Few hits                         |

- **Four of these rules changed after the first run** on the new text, so expect slightly worse results elsewhere.
- **`EmptyEmphasis` and `TrailingSignificance` are style choices.** The counts show that the limits used for the 38 rules above would drop both. The style keeps them, because it doesn't want these adverbs or an opinion added after a comma. Six of the eight false `EmptyEmphasis` hits are one React sentence with small changes. The same limits would make `LeadIns` a suggestion.
- **`PromotionalWords` is mostly one word.** 53 of its 73 hits are `seamless` or `seamlessly`.
- **`ChatResidue` has not caught anything real.** Every hit in the AI-assisted text is a quoted example.

## Limits

- **One AI agent judged each set.** Nobody has checked its verdicts. [`ExperimentalInlinePizza-evidence.csv`](https://github.com/Promptless/promptless.ai/blob/main/vale/ExperimentalInlinePizza-evidence.csv) lists every hit that the agents read, with a verdict and a link to the source. The package doesn't include that file.
- **The samples are small.** Two false hits in 23 could mean a true rate from about 1% to 28%. Half of the hits come from one project, Gatsby.
- **All the human text is technical documentation** and project blogs. Marketing pages and customer case studies were not measured.
- **Vale reads quotations and image alt text as prose.** A rule can flag a customer's own words, so exclude quotations before you lint case studies.
- **The false counts say nothing about missed cases.** Most rules match a short list of words on purpose.

## What the rules ran on

| Set                  | Contents                                                                                                                                                            |                      Size |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------: |
| Final text, 38 rules | Documentation for etcd (six files), Gatsby, Podman, Prometheus, Storybook, and SvelteKit, at commits from November and December 2022                                | 1,947 files, 0.84 M words |
| New text, 15 rules   | Documentation for Angular, Docker, Electron, ESLint, Grafana, Istio, Jekyll, MDN (part), React, Terraform (part), and Vue, at commits from October to December 2022 | 6,429 files, 5.14 M words |
| Tuning text          | Kubernetes documentation and blog, tag `snapshot-initial-v1.25`, and English Helm documentation, 2022-10                                                            | 1,467 files, 1.46 M words |
| AI-assisted          | Our own engineering plans, agent instructions, docs, and blog. People and AI wrote these together, and nobody recorded which parts                                  | 1,834 files, 1.52 M words |
| AI-written           | Bug reports, status updates, pull request descriptions, and similar documents that AI models wrote for this work                                                    |   112 files, 0.06 M words |

Tuning for the 38 rules used the new text, the AI-written text, and pull requests. It also used documentation for Docusaurus, FastAPI, Next.js, Node.js, Prisma, and Vault. Tuning for the other 15 used the tuning text and the AI-assisted text.

## Change a rule

Each rule file says what it leaves out and why, and carries its own test cases. Run them with Vale 3.23.0 or later from the repository root:

```bash
vale sync
vale test vale/Promptless/styles/ExperimentalInlinePizza
```

## Credit

Some of the ideas come from the `unslop` skill in [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT license. Comments in the rule files link to other sources. The rules and their wording are original. Claude agents wrote the newer rules, and Codex reviewed and edited them.
