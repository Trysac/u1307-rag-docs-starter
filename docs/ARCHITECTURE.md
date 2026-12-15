# Architecture

`rag-docs-starter` is a Vite + React app that answers questions over a small public-domain docs corpus with citations, entirely keyless.

## Module map

| Path | Responsibility |
| --- | --- |
| `src/lib/errors.ts` | `RagDocsError`, the single base error with a stable machine-readable `code`. |
| `src/lib/chunker.ts` | Splits documents into sentence-packed chunks with size limits; chunk ids are `docId-index`. |
| `src/lib/embed.ts` | Deterministic hashed bag-of-words embeddings (64 dimensions) and cosine similarity. No network, no key. |
| `src/lib/store.ts` | The `VectorStore` interface, the bounded in-memory store and `createStore`. |
| `src/lib/pgvectorStore.ts` | pgvector adapter: loads `pg` lazily, only when `POSTGRES_URL` is set. |
| `src/lib/retriever.ts` | Ingests chunks and retrieves the top-k neighbours for a query. |
| `src/lib/answer.ts` | Builds extractive answers with citations and validates them against the retrieved chunks. |
| `src/lib/eval.ts` | Eval suite: recall at k and citation accuracy over a fixed question set, with a threshold. |
| `src/lib/rag.ts` | `RagPipeline` ties ingestion, retrieval and answering together; demo questions short-circuit to recorded answers. |
| `src/data/corpus.ts` | The public-domain docs corpus. |
| `src/demo/recordedAnswers.ts` | Recorded answers for the keyless demo mode. |
| `src/App.tsx` | The chat page: question form, suggested demo questions, answer and source list. |

## Data flow

1. `chunkDocument` splits each corpus document into chunks of at most 480 characters (100 000 characters per document at most).
2. `embed` turns each chunk into a 64-dimension vector; the store keeps chunk plus vector.
3. A question is embedded and the store returns the top-k chunks by cosine similarity.
4. `answerFromChunks` picks the best sentence of each of the top chunks, tags it `[n]` and records a citation per tag.
5. `validateCitations` rejects any answer whose citations do not all point to retrieved chunks.

## Decisions

- **Deterministic hashed embeddings.** The demo and the eval suite must run keyless and offline, so embeddings are a hashed bag-of-words projection instead of a model call. This trades semantic quality for reproducibility; the eval suite guards the retrieval quality that matters for the starter.
- **pgvector behind an adapter.** The core has no runtime dependency. `src/lib/pgvectorStore.ts` dynamically imports `pg` only when `POSTGRES_URL` is set and reports `PG_CLIENT_MISSING` with install instructions when the package is absent. Live pgvector tests skip with a visible warning when `POSTGRES_URL` is unset.
- **Keyless demo mode.** Demo questions resolve to recorded answers whose citations reference real chunk ids of the corpus, so the static GitHub Pages build needs no API key and no backend.
- **Eval as a gate.** `runEval` reports recall at k and citation accuracy with a 0.75 default threshold; the unit suite asserts the corpus passes it.
- **Bounded inputs and stores.** Documents, questions, embedding inputs and query sizes all have named limits enforced with typed errors; the in-memory store evicts the oldest entry at 2048 entries.
