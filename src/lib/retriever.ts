import type { Chunk } from "./chunker";
import { embed } from "./embed";
import { RagDocsError } from "./errors";
import { MAX_QUERY_K, type ScoredChunk, type VectorStore } from "./store";

/** Embeds chunks into a store and retrieves the top-k neighbours for a query. */
export class Retriever {
  readonly #store: VectorStore;
  readonly #k: number;

  constructor(store: VectorStore, k = 4) {
    if (!Number.isInteger(k) || k < 1 || k > MAX_QUERY_K) {
      throw new RagDocsError("INVALID_K", `k must be an integer between 1 and ${MAX_QUERY_K}`);
    }
    this.#store = store;
    this.#k = k;
  }

  /** Embeds and stores every chunk. */
  async ingest(chunks: readonly Chunk[]): Promise<void> {
    for (const chunk of chunks) {
      await this.#store.add(chunk, embed(chunk.text));
    }
  }

  /** Returns the top-k chunks for a query, best match first. */
  async retrieve(query: string): Promise<ScoredChunk[]> {
    return this.#store.query(embed(query), this.#k);
  }
}
