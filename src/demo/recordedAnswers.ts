/** A citation recorded with a demo answer. */
export interface RecordedCitation {
  chunkId: string;
  title: string;
  url: string;
}

/** A recorded answer of the keyless demo mode. */
export interface RecordedAnswer {
  id: string;
  question: string;
  answer: string;
  citations: RecordedCitation[];
}

/**
 * Recorded answers for the keyless demo mode. Every citation references a
 * real chunk of the corpus, so the static demo needs no API key and no model.
 */
export const recordedAnswers: RecordedAnswer[] = [
  {
    id: "demo-chunking",
    question: "How does the chunker split a document?",
    answer:
      "The chunker splits a document into retrieval chunks: it separates the " +
      "text into paragraphs, splits each paragraph into sentences, and packs " +
      "sentences into chunks of at most 480 characters. Every chunk keeps the " +
      "title and URL of its source document.",
    citations: [{ chunkId: "chunking-0", title: "Chunking documents", url: "docs/chunking.html" }],
  },
  {
    id: "demo-pgvector",
    question: "Where are chunks and embeddings stored?",
    answer:
      "When the POSTGRES_URL environment variable is set, chunks and " +
      "embeddings are stored in a PostgreSQL table with a vector column via " +
      "pgvector. Without POSTGRES_URL the starter falls back to an in-memory " +
      "store.",
    citations: [
      { chunkId: "pgvector-0", title: "Storing chunks in pgvector", url: "docs/pgvector.html" },
    ],
  },
  {
    id: "demo-citations",
    question: "How are citations validated?",
    answer:
      "Every answer cites the chunks it was built from, and each citation " +
      "carries an index, the chunk identifier, the document title and the " +
      "document URL. Citations are validated so each one points to a chunk " +
      "that was actually retrieved.",
    citations: [{ chunkId: "citations-0", title: "Cited answers", url: "docs/citations.html" }],
  },
];

function normalize(question: string): string {
  return question
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[?!.]+$/, "");
}

/**
 * Finds the recorded answer for a question, ignoring case, spacing and
 * trailing punctuation; returns null for unknown questions.
 */
export function findDemoAnswer(question: string): RecordedAnswer | null {
  const normalized = normalize(question);
  return recordedAnswers.find((entry) => normalize(entry.question) === normalized) ?? null;
}
