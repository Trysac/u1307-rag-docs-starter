import type { Chunk } from "./chunker";
import { cosine, EMBEDDING_DIM } from "./embed";
import { RagDocsError } from "./errors";
import { connectPgVectorStore } from "./pgvectorStore";

/** A chunk with its similarity score for a query. */
export interface ScoredChunk {
  chunk: Chunk;
  score: number;
}

/** Storage backend for chunks and their embeddings. */
export interface VectorStore {
  add(chunk: Chunk, vector: number[]): Promise<void>;
  query(vector: number[], k: number): Promise<ScoredChunk[]>;
  count(): Promise<number>;
}

/** Maximum entries kept by the in-memory store (FIFO eviction). */
export const MAX_STORE_ENTRIES = 2048;
/** Maximum neighbours a query may return. */
export const MAX_QUERY_K = 50;

function assertVector(vector: readonly number[]): void {
  if (vector.length !== EMBEDDING_DIM) {
    throw new RagDocsError(
      "DIMENSION_MISMATCH",
      `Embeddings must have exactly ${EMBEDDING_DIM} dimensions`,
    );
  }
}

function assertK(k: number): void {
  if (!Number.isInteger(k) || k < 1 || k > MAX_QUERY_K) {
    throw new RagDocsError("INVALID_K", `k must be an integer between 1 and ${MAX_QUERY_K}`);
  }
}

/** Bounded in-memory store; evicts the oldest entry once full. */
export class MemoryStore implements VectorStore {
  readonly #entries: Array<{ chunk: Chunk; vector: number[] }> = [];

  async add(chunk: Chunk, vector: number[]): Promise<void> {
    assertVector(vector);
    if (this.#entries.length >= MAX_STORE_ENTRIES) this.#entries.shift();
    this.#entries.push({ chunk, vector });
  }

  async query(vector: number[], k: number): Promise<ScoredChunk[]> {
    assertVector(vector);
    assertK(k);
    return this.#entries
      .map((entry) => ({ chunk: entry.chunk, score: cosine(vector, entry.vector) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }

  async count(): Promise<number> {
    return this.#entries.length;
  }
}

/**
 * Creates the store for the environment: pgvector when `postgresUrl` is set,
 * the in-memory store otherwise.
 */
export async function createStore(options: { postgresUrl?: string } = {}): Promise<VectorStore> {
  if (options.postgresUrl) return connectPgVectorStore(options.postgresUrl);
  return new MemoryStore();
}
