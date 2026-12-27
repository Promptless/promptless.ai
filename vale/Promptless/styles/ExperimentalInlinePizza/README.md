# `ExperimentalInlinePizza`

Vale rules for patterns that mark text as AI-generated. This directory is their source. The package ships the style, and no default enables it. To use it, add the style to `BasedOnStyles` in your own `.vale.ini`.

These rules are candidates for a shared house style. The table is the evidence for that decision.

## Rules and results

| Rule                   | Level      | Catches                                                          | Before 2023 | Packages | Commercial | AI-assisted | Read | False | Recommendation                                            |
| ---------------------- | ---------- | ---------------------------------------------------------------- | ----------: | -------: | ---------: | ----------: | ---: | ----: | --------------------------------------------------------- |
| `ChatResidue`          | error      | Chat replies left in the text: `Let me know if you'd like me to` |           1 |        0 |          0 |           9 |    1 |     1 | House, always on                                          |
| `StackedHedges`        | error      | Two hedges on one claim: `could potentially`                     |           7 |        5 |          0 |           4 |   12 |     1 | House, unless a guide sets a position on hedging          |
| `StockPhrases`         | error      | Empty openers: `At its core,`, `Let's dive`                      |          20 |        2 |          3 |          12 |   25 |     2 | House, unless a guide sets a position on lead-in phrasing |
| `TrailingSignificance` | warning    | Opinions in a trailing clause: `, fostering trust`               |           2 |        0 |          8 |           7 |   10 |     1 | House, always on                                          |
| `EmptyEmphasis`        | warning    | Adverbs that insist: `genuinely`, `squarely`                     |           1 |        9 |          0 |         118 |   10 |     0 | House, unless a guide sets a position on intensifiers     |
| `PromotionalWords`     | warning    | Praise with no fact: `seamless`, `boasts a`                      |          69 |       15 |         44 |          25 |  128 |     5 | House, unless a guide sets a position on promotional tone |
| `DecorativeEmoji`      | warning    | Emoji around headings and items, styled Unicode letters          |          25 |       95 |         11 |           9 |  128 |     9 | House, unless a guide sets a position on emoji            |
| `FigurativeNouns`      | warning    | Metaphors for a mechanism: `load-bearing`, `flywheel`            |           0 |        7 |          0 |          58 |    7 |     0 | Keep experimental. No hits in commercial documentation    |
| `StockClosers`         | warning    | Announced summaries and platitudes: `In summary,`                |          12 |       11 |          0 |           1 |   23 |     4 | Keep experimental. Some summaries introduce content       |
| `DashSubstitutes`      | suggestion | A spaced hyphen or en dash used as an em dash                    |         284 |       36 |         84 |          41 |  129 |    19 | Keep experimental. A common human habit                   |
| `RestatedLabel`        | suggestion | A bold label repeated by its sentence                            |           1 |        7 |         32 |           8 |   40 |    22 | Keep experimental. Glossaries need the repetition         |
| `RhetoricalQuestion`   | warning    | A short question answered at once: `The result?`                 |           0 |        0 |          0 |           0 |    0 |     0 | Keep experimental. No evidence yet                        |
| `StackedTransitions`   | warning    | Two or more formal transitions in one paragraph                  |           0 |        0 |          0 |           0 |    0 |     0 | Keep experimental. No evidence yet                        |
| `UnnamedSources`       | warning    | Claims credited to nobody: `experts believe`                     |           1 |        0 |          0 |           3 |    1 |     1 | Keep experimental. No evidence yet                        |

The hit counts drop repeated lines within a set. **Read** counts the hits read in the first three sets. **False** counts those where the sentence needed no edit. An AI agent read the hits and made those calls, so check a sample before you rely on them. The rules were also tuned on these sets, so expect more false hits on new text. In the AI-assisted set, every `ChatResidue` hit is a quoted example.

No rule belongs in the `Promptless` style. Each one is as right for other products as it is for this one.

## What the rules ran on

| Set         | Contents                                                                                                 |                      Size |
| ----------- | -------------------------------------------------------------------------------------------------------- | ------------------------: |
| Before 2023 | Kubernetes documentation and blog, tag `snapshot-initial-v1.25`, and English Helm documentation, 2022-10 | 1,467 files, 1.46 M words |
| Packages    | READMEs and documentation from Go and Rust packages, with mixed dates                                    |  1,445 files, 0.8 M words |
| Commercial  | A sample of product documentation from several companies, some of it translated                          | 1,299 files, 1.15 M words |
| AI-assisted | Engineering plans, agent instructions, and this site's docs and blog                                     | 3,668 files, 2.99 M words |

The Kubernetes set includes the project's blog. That is where most of its `PromotionalWords` and `DecorativeEmoji` hits come from.

## Left out

Each of these also appears often in the sets written before 2023:

| Pattern                           | Hits before 2023 | Reason                            |
| --------------------------------- | ---------------: | --------------------------------- |
| `crucial`                         |               23 | An ordinary word                  |
| `enhance`                         |               65 | An ordinary word                  |
| `additionally`                    |              103 | Only stacking is a tell           |
| `serves as`                       |               71 | Usually literal                   |
| `when it comes to`                |               27 | A human idiom                     |
| `, ensuring`                      |               21 | Usually states a mechanism        |
| `primitive`, `vector`, `paradigm` |               85 | Technical terms                   |
| Two hedges anywhere in a sentence |              195 | Usually two separate conditions   |
| Curly quotes                      |            3,510 | Set by the editor, not the writer |
| An arrow between words            |               42 | Menu paths and mappings           |

## Change a rule

Each rule file says what it leaves out and why. It also carries its own test cases. Run them with Vale 3.23.0 or later from the repository root:

```bash
vale sync
vale test vale/Promptless/styles/ExperimentalInlinePizza
```

## Credit

Some of the ideas come from the `unslop` skill in [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT license. The rules and their wording are original.
