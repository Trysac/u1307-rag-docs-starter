import type { EvalQuestion } from "../../src/lib/eval";

/**
 * The fixed eval question set with the chunk ids each question must retrieve.
 * Used as a recorded fixture by the eval suite.
 */
export const evalQuestions: EvalQuestion[] = [
  {
    id: "q-chunking",
    question: "How does the chunker split a document into chunks?",
    expectedChunkIds: ["chunking-0"],
  },
  {
    id: "q-pgvector",
    question: "Where are chunks and embeddings stored when POSTGRES_URL is set?",
    expectedChunkIds: ["pgvector-0"],
  },
  {
    id: "q-citations",
    question: "How are citations validated?",
    expectedChunkIds: ["citations-0"],
  },
  {
    id: "q-evaluation",
    question: "What does the evaluation suite report?",
    expectedChunkIds: ["evaluation-0"],
  },
  {
    id: "q-embeddings",
    question: "How do embeddings turn text into vectors without an API key?",
    expectedChunkIds: ["embeddings-0"],
  },
];
