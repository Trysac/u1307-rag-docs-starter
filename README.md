# rag-docs-starter

RAG docs starter with cited answers, pgvector or in-memory retrieval, a keyless demo and retrieval evals. It quotes the docs; it does not call a language model.

Most RAG starters stop at a demo: no citations, no evaluation and they need paid keys to try. This starter answers from a public-domain docs corpus with citations, runs without a key, and ships evals for retrieval recall and citation correctness.

## Features

- Ingestion splits a public-domain docs corpus, stores chunks and embeddings; a pgvector store is used when `POSTGRES_URL` is set and an in-memory store otherwise.
- Answers cite chunk sources, and every citation is validated against the retrieved chunks.
- Answers are extracts: the best sentence of each retrieved chunk. The suggested questions of the demo have a recorded answer, and the page says so.
- An eval suite over a fixed question set reports retrieval recall and citation accuracy from recorded fixtures, with a threshold.
- A static demo page is published to GitHub Pages; Lighthouse scores of at least 90 for performance and accessibility are checked in CI with a local run.

## Limits

- No language model writes the answers. To add one, replace `answerFromChunks` and keep `validateCitations` as the check on what it returns; do it on a server, because this page is static and cannot hold a key.
- The embeddings are a hashed bag of words of 64 dimensions: they match words, not meaning. For real documents replace `embed` with a model and set `EMBEDDING_DIM` to its size.
- The evals measure this retrieval over the small bundled corpus. Their figures say nothing about another corpus.

## Usage

```ts
import { getPipeline } from "./src/lib/rag";

const pipeline = await getPipeline();
const answer = await pipeline.answer("How are citations validated?");
console.log(answer.text);
for (const citation of answer.citations) {
  console.log(`[${citation.index}] ${citation.title} (${citation.chunkId})`);
}
```

## How to verify

```bash
npm install
npx playwright install chromium
npm run check
```

`npm run check` runs lint, the type check, the unit and component tests with coverage (80 % minimum), the production build, the Playwright end-to-end and accessibility suites, Lighthouse CI and the documentation check. Everything runs offline: model answers come from recorded fixtures, and the pgvector tests run only when `POSTGRES_URL` points at a reachable PostgreSQL database with the pgvector extension; otherwise they skip with a visible warning.

To include the pgvector store tests:

```bash
POSTGRES_URL="postgres://localhost:5432/ragdocs" npm test
```

## Development

| Purpose | Command |
| --- | --- |
| Install dependencies | `npm install` |
| Install the test browser | `npx playwright install chromium` |
| Local server with hot reload | `npm run dev` |
| Every quality gate | `npm run check` |
| Unit and component tests | `npm test` |
| Production build | `npm run build` |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the module map and the design decisions.

## License

MIT
