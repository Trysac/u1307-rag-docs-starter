import { corpus } from "../data/corpus";
import { findDemoAnswer } from "../demo/recordedAnswers";
import { type Answer, answerFromChunks, type Citation, validateCitations } from "./answer";
import { chunkCorpus, type DocSource } from "./chunker";
import { RagDocsError } from "./errors";
import { Retriever } from "./retriever";
import { MemoryStore, type VectorStore } from "./store";

/** Maximum accepted question length, in characters. */
export const MAX_QUESTION_CHARS = 500;

/** An answer that also reports whether it came from the recorded demo set. */
export interface PipelineAnswer extends Answer {
  demo: boolean;
}

/** Ingestion, retrieval and answering tied together. */
export class RagPipeline {
  readonly #retriever: Retriever;
  readonly #docs: readonly DocSource[];

  constructor(store: VectorStore, docs: readonly DocSource[] = corpus, k = 4) {
    this.#docs = docs;
    this.#retriever = new Retriever(store, k);
  }

  /** Chunks and embeds the corpus into the store. */
  async init(): Promise<this> {
    await this.#retriever.ingest(chunkCorpus(this.#docs));
    return this;
  }

  /**
   * Answers a question. Recorded demo questions resolve keylessly to their
   * recorded answers; anything else is answered from the retrieved chunks with
   * validated citations.
   */
  async answer(question: string): Promise<PipelineAnswer> {
    const trimmed = question.trim();
    if (trimmed.length === 0) {
      throw new RagDocsError("EMPTY_QUESTION", "A question must contain at least one character");
    }
    if (trimmed.length > MAX_QUESTION_CHARS) {
      throw new RagDocsError(
        "INPUT_TOO_LARGE",
        `A question must not exceed ${MAX_QUESTION_CHARS} characters`,
      );
    }
    const recorded = findDemoAnswer(trimmed);
    if (recorded) {
      const citations: Citation[] = recorded.citations.map((citation, i) => ({
        index: i + 1,
        chunkId: citation.chunkId,
        title: citation.title,
        url: citation.url,
      }));
      return { text: recorded.answer, citations, demo: true };
    }
    const scored = await this.#retriever.retrieve(trimmed);
    const answer = answerFromChunks(trimmed, scored);
    if (
      !validateCitations(
        answer,
        scored.map((entry) => entry.chunk.id),
      )
    ) {
      throw new RagDocsError("CITATION_MISMATCH", "An answer cited a chunk that was not retrieved");
    }
    return { ...answer, demo: false };
  }
}

let pipelinePromise: Promise<RagPipeline> | null = null;

/** Returns the shared keyless pipeline over the built-in corpus. */
export function getPipeline(): Promise<RagPipeline> {
  if (!pipelinePromise) {
    pipelinePromise = new RagPipeline(new MemoryStore()).init();
  }
  return pipelinePromise;
}
