# `ExperimentalInlinePizza`

Vale rules for wording that is common in AI-generated text. They are style rules. They don't detect AI writing, because people use most of this wording too. This directory is their source. The package ships the style, and no default enables it. To use it, add the style to `BasedOnStyles` in your own `.vale.ini`.

These rules are candidates for a shared house style that would also lint customer documentation. The table is the evidence for that decision.

## Results

The main evidence is **new text**: 6,429 files and 5.14 million words of public documentation from late 2022. The rules were written without it, and four were then corrected, as noted below. **Hits** counts matches there, and **False** counts the ones where the wording was right or arguable. The last three columns are hits per million words.

| Rule                   | Level      | Catches                                                 | Hits | False | New text | Tuning text | AI-assisted | Recommendation                                      |
| ---------------------- | ---------- | ------------------------------------------------------- | ---: | ----: | -------: | ----------: | ----------: | --------------------------------------------------- |
| `StackedHedges`        | error      | Two hedges on one claim: `could potentially`            |   20 |     2 |      3.9 |         4.8 |         2.0 | Candidate                                           |
| `StockPhrases`         | error      | Empty openers: `At its core,`                           |   24 |     0 |      4.7 |        10.2 |         1.3 | Candidate                                           |
| `PromotionalWords`     | warning    | Praise with no fact: `seamless`, `boasts a`             |   73 |    11 |     14.2 |        44.4 |         3.3 | Candidate. Mostly evidence about `seamless`         |
| `DecorativeEmoji`      | warning    | Emoji around headings and items, styled Unicode letters |   31 |     2 |      6.0 |        17.1 |         0.7 | Candidate                                           |
| `ChatResidue`          | error      | Chat replies: `Let me know if you'd like me to`         |    1 |     1 |      0.2 |         0.0 |         4.0 | Candidate for its low noise only. No real catch yet |
| `LeadIns`              | warning    | Announcements: `Let's dive`, `Here's why`               |   30 |    11 |      5.8 |         3.4 |         6.6 | Keep experimental. Too many false hits              |
| `EmptyEmphasis`        | warning    | Adverbs that insist: `genuinely`, `squarely`            |   11 |     8 |      2.1 |         0.7 |        44.2 | Keep experimental. Often right in human text        |
| `TrailingSignificance` | warning    | Opinions in a trailing clause: `, fostering trust`      |    9 |     8 |      1.8 |         1.4 |         1.3 | Keep experimental. Mostly false hits                |
| `FigurativeNouns`      | warning    | Metaphors for a mechanism: `load-bearing`, `flywheel`   |    0 |       |      0.0 |         0.0 |        26.4 | Keep experimental. No hits in human text to judge   |
| `StockClosers`         | warning    | Announced summaries and platitudes: `In summary,`       |   13 |       |      2.5 |         8.2 |         0.7 | Keep experimental. Some summaries introduce content |
| `RestatedLabel`        | suggestion | A bold label repeated by its sentence                   |   39 |       |      7.6 |         0.7 |         3.3 | Keep experimental. Glossaries need the repetition   |
| `DashSubstitutes`      | suggestion | A spaced hyphen or en dash used as an em dash           |  403 |       |     78.5 |       164.5 |         6.6 | Keep experimental. A common human habit             |
| `UnnamedSources`       | warning    | Claims credited to nobody: `experts believe`            |    6 |       |      1.2 |         0.7 |         1.3 | Keep experimental. Few hits                         |
| `StackedTransitions`   | warning    | Two or more formal transitions in one paragraph         |    2 |       |      0.4 |         0.0 |         0.0 | Keep experimental. Few hits                         |
| `RhetoricalQuestion`   | warning    | A short question answered at once: `The result?`        |    1 |       |      0.2 |         0.0 |         0.0 | Keep experimental. Few hits                         |

An empty **False** cell means that nobody has read those hits. [`ExperimentalInlinePizza-evidence.csv`](https://github.com/Promptless/promptless.ai/blob/main/vale/ExperimentalInlinePizza-evidence.csv) lists all 199 hits behind the other cells, each with a verdict and a link to the source. The package doesn't include that file.

## How to read the numbers

- **Only two rules separate the sets.** `EmptyEmphasis` and `FigurativeNouns` are at least 20 times as frequent in the AI-assisted text as in either human set. Leaving out quoted examples, the other rules are about as frequent in human text, or more so.
- **One AI agent gave the verdicts.** Check some of them in the evidence file before you rely on the counts.
- **`PromotionalWords` is mostly one word.** 53 of its 73 hits are `seamless` or `seamlessly`. The other words have little evidence.
- **`ChatResidue` has not caught anything real.** Every hit in the AI-assisted text is a quoted example.
- **The rules changed after the first run on new text.** `LeadIns` was split from `StockPhrases`, math letters were removed from `DecorativeEmoji`, and three interjections were removed from `ChatResidue`, because of false hits there. Expect these rules to do slightly worse on other text.
- **All the human text is technical documentation** and project blogs. Marketing pages and customer case studies were not measured.
- **Vale reads quotations and image alt text as prose.** A rule can flag a customer's own words in a case study. Two of the false `PromotionalWords` hits are one customer quotation. Exclude quotations before you lint case studies.

## What the rules ran on

| Set         | Contents                                                                                                                                                            |                      Size |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------: |
| New text    | Documentation for Angular, Docker, Electron, ESLint, Grafana, Istio, Jekyll, MDN (part), React, Terraform (part), and Vue, at commits from October to December 2022 | 6,429 files, 5.14 M words |
| Tuning text | Kubernetes documentation and blog, tag `snapshot-initial-v1.25`, and English Helm documentation, 2022-10                                                            | 1,467 files, 1.46 M words |
| AI-assisted | Our own engineering plans, agent instructions, docs, and blog. People and AI wrote these together, and nobody recorded which parts                                  | 1,834 files, 1.52 M words |

The rules were tuned on the last two sets. They were also tuned on recent package documentation, product documentation, and open source repositories. The table leaves those out, because nobody has checked who or what wrote them. Counts drop repeated lines within a project.

## Left out

Each of these also appears often in the text from 2022. The counts are a plain search of both human sets, code included:

| Pattern                                    |  Hits | Reason                            |
| ------------------------------------------ | ----: | --------------------------------- |
| `crucial`                                  |    53 | An ordinary word                  |
| `enhance`                                  |   107 | An ordinary word                  |
| `additionally`                             |   377 | Only stacking is a tell           |
| `serves as`                                |    88 | Usually literal                   |
| `when it comes to`                         |    51 | A human idiom                     |
| `, ensuring`                               |    44 | Usually states a mechanism        |
| `primitive`, `vector`, `paradigm`          |   814 | Technical terms                   |
| Two hedges in a sentence, not side by side |   446 | Usually two separate conditions   |
| Curly quotes                               | 6,117 | Set by the editor, not the writer |

## Change a rule

Each rule file says what it leaves out and why. It also carries its own test cases. Run them with Vale 3.23.0 or later from the repository root:

```bash
vale sync
vale test vale/Promptless/styles/ExperimentalInlinePizza
```

## Credit

Some of the ideas come from the `unslop` skill in [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT license. The rules and their wording are original.
