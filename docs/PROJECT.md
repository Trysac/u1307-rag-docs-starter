# Project record: rag-docs-starter

## Objective

RAG docs starter with cited answers, pgvector or in-memory retrieval, a keyless demo and retrieval evals. It quotes the docs; it does not call a language model

State the measurable outcome this app must deliver and who it is for.

## Scope

In scope:

- The pages and flows described in the README.

Out of scope:

- List what this app deliberately does not do.

## Timeline

| Date | Milestone |
|---|---|
| 2026 | Repository created from the factory web-app template. |

## Effort metrics

Measured values only. Leave "pending measurement" until a real figure is recorded; never estimate here.

| Metric | Value | Source |
|---|---|---|
| Tokens (input / output) | 1971444 / 215818 | factory ledger |
| Hours (human) | pending measurement | time log |
| Cost (USD) | 1.1284 | factory ledger |

## Factory run u1307 (measured from API usage)

| Date (UTC) | Phase | Model | Batch | Input | Output | Cache write | Cache read | Cost (USD) |
|---|---|---|---|---|---|---|---|---|
| 2026-12-15 | generation | glm-5.3 | yes | 4778 | 0 | 0 | 0 | 0.0067 |
| 2026-12-15 | generation | glm-5.3 | yes | 18 | 128000 | 0 | 4864 | 0.5645 |
| 2026-12-15 | generation | glm-5.3 | yes | 4882 | 47421 | 0 | 0 | 0.2155 |
| 2026-12-15 | fix-1 | glm-5.3 | no | 60631 | 1832 | 0 | 170368 | 0.1372 |
| 2026-12-15 | fix-2 | glm-5.3 | no | 33937 | 440 | 0 | 37824 | 0.0593 |
| 2026-12-15 | audit | deepseek-v4.1-flash-1017 | no | 280910 | 22125 | 0 | 1349504 | 0.1189 |
| 2026-12-15 | docs | deepseek-v4.1-flash-1017 | no | 23728 | 16000 | 0 | 0 | 0.0263 |

Total: $1.1284. Prices: huawei line, as measured by its adapter. Providers serve the current version of each model id, so the date tells which version answered; versions, launch stages and price sources per line are in the factory's model register (docs/MODELS.md).

### Run summary

| Field | Value |
|---|---|
| Configuration | config-1 |
| Generation model | glm-5.3 |
| Generation effort | low |
| Fix rounds | 2 |
| Elapsed (queue to ready) | 356.8 min |

| Round | Gate results |
|---|---|
| 0 | lint+format failed |
| 1 | lint+format ok, types ok, tests ok, build ok, e2e failed |
| 2 | lint+format ok, types ok, tests ok, build ok, e2e ok, accessibility ok, lighthouse ok, docs ok, secrets ok, audit ok |
