import type { DocSource } from "../lib/chunker";

/**
 * The docs corpus of the starter. Every text below was written for this
 * project and is dedicated to the public domain.
 */
export const corpus: DocSource[] = [
  {
    docId: "chunking",
    title: "Chunking documents",
    url: "docs/chunking.html",
    text:
      "The chunker splits a document into retrieval chunks. It first separates " +
      "the text into paragraphs. Each paragraph is then split into sentences. " +
      "Sentences are packed into chunks of at most 480 characters. A chunk " +
      "never mixes two documents. Every chunk keeps the title and URL of its " +
      "source document.",
  },
  {
    docId: "embeddings",
    title: "Embeddings without an API key",
    url: "docs/embeddings.html",
    text:
      "Embeddings turn text into fixed-size numeric vectors. This starter uses " +
      "a deterministic hashed bag-of-words embedding of 64 dimensions. No " +
      "network call and no API key are required to embed text. Similar texts " +
      "produce similar vectors because shared tokens land in the same " +
      "dimensions. Cosine similarity compares two embeddings.",
  },
  {
    docId: "pgvector",
    title: "Storing chunks in pgvector",
    url: "docs/pgvector.html",
    text:
      "pgvector is a PostgreSQL extension for vector similarity search. When " +
      "the POSTGRES_URL environment variable is set, chunks and embeddings are " +
      "stored in a PostgreSQL table with a vector column. Without POSTGRES_URL " +
      "the starter falls back to an in-memory store. The pgvector store orders " +
      "candidates by cosine distance using the <=> operator.",
  },
  {
    docId: "citations",
    title: "Cited answers",
    url: "docs/citations.html",
    text:
      "Every answer cites the chunks it was built from. A citation carries an " +
      "index, the chunk identifier, the document title and the document URL. " +
      "Citations are validated so each one points to a chunk that was actually " +
      "retrieved. An answer without valid citations fails the evaluation suite.",
  },
  {
    docId: "evaluation",
    title: "Accuracy evaluation",
    url: "docs/evaluation.html",
    text:
      "The evaluation suite runs retrieval over a fixed question set. It " +
      "reports recall at k and citation accuracy against recorded fixtures. A " +
      "run passes only when both metrics reach the configured threshold. The " +
      "default threshold is 0.75 and the default k is 4.",
  },
];
