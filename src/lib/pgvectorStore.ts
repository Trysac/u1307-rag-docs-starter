import type { Chunk } from "./chunker";
import { EMBEDDING_DIM } from "./embed";
import { RagDocsError } from "./errors";
import { MAX_QUERY_K, type ScoredChunk, type VectorStore } from "./store";

/** Minimal PostgreSQL client surface the store needs. */
export interface PgClientLike {
  connect(): Promise<void>;
  end(): Promise<void>;
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

/** Creates a connected client from a connection configuration. */
export type PgClientFactory = (config: { connectionString: string }) => PgClientLike;

/** Formats a vector as a pgvector literal, e.g. `[0.5,-0.25]`. */
export function toPgVector(vector: number[]): string {
  if (vector.length !== EMBEDDING_DIM) {
    throw new RagDocsError(
      "DIMENSION_MISMATCH",
      `Embeddings must have exactly ${EMBEDDING_DIM} dimensions`,
    );
  }
  return `[${vector.join(",")}]`;
}

/** VectorStore backed by a PostgreSQL table with a pgvector column. */
export class PgVectorStore implements VectorStore {
  readonly #client: PgClientLike;
  readonly #table: string;

  constructor(client: PgClientLike, table = "rag_chunks") {
    this.#client = client;
    this.#table = table;
  }

  /** Creates the backing table if it does not exist yet. */
  async init(): Promise<void> {
    await this.#client.query(
      `CREATE TABLE IF NOT EXISTS ${this.#table} (` +
        "id text PRIMARY KEY, doc_id text NOT NULL, title text NOT NULL, " +
        "url text NOT NULL, text text NOT NULL, chunk_index integer NOT NULL, " +
        `embedding vector(${EMBEDDING_DIM}))`,
    );
  }

  async add(chunk: Chunk, vector: number[]): Promise<void> {
    await this.#client.query(
      `INSERT INTO ${this.#table} ` +
        "(id, doc_id, title, url, text, chunk_index, embedding) " +
        "VALUES ($1, $2, $3, $4, $5, $6, $7) " +
        "ON CONFLICT (id) DO UPDATE SET embedding = EXCLUDED.embedding",
      [chunk.id, chunk.docId, chunk.title, chunk.url, chunk.text, chunk.index, toPgVector(vector)],
    );
  }

  async query(vector: number[], k: number): Promise<ScoredChunk[]> {
    if (vector.length !== EMBEDDING_DIM) {
      throw new RagDocsError(
        "DIMENSION_MISMATCH",
        `Embeddings must have exactly ${EMBEDDING_DIM} dimensions`,
      );
    }
    if (!Number.isInteger(k) || k < 1 || k > MAX_QUERY_K) {
      throw new RagDocsError("INVALID_K", `k must be an integer between 1 and ${MAX_QUERY_K}`);
    }
    const literal = toPgVector(vector);
    const result = await this.#client.query(
      `SELECT id, doc_id, title, url, text, chunk_index, ` +
        `1 - (embedding <=> $1) AS score ` +
        `FROM ${this.#table} ORDER BY embedding <=> $1 LIMIT $2`,
      [literal, k],
    );
    return result.rows.map((row) => ({
      chunk: {
        id: String(row.id),
        docId: String(row.doc_id),
        title: String(row.title),
        url: String(row.url),
        text: String(row.text),
        index: Number(row.chunk_index),
      },
      score: Number(row.score),
    }));
  }

  async count(): Promise<number> {
    const result = await this.#client.query(`SELECT COUNT(*)::integer AS n FROM ${this.#table}`);
    const row = result.rows[0];
    return row ? Number(row.n) : 0;
  }

  /** Closes the underlying client connection. */
  async close(): Promise<void> {
    await this.#client.end();
  }
}

/**
 * Loads the pg client factory. The pg package is an optional peer: when it is
 * not installed this throws `PG_CLIENT_MISSING` naming the package to install.
 */
export async function loadPgClientFactory(): Promise<PgClientFactory> {
  try {
    const specifier = "pg";
    const mod = (await import(/* @vite-ignore */ specifier)) as {
      default?: new (config: { connectionString: string }) => PgClientLike;
    };
    const Client = mod.default;
    if (typeof Client !== "function") {
      throw new Error("pg.Client not found");
    }
    return (config) => new Client(config);
  } catch {
    throw new RagDocsError(
      "PG_CLIENT_MISSING",
      'The pgvector store needs the "pg" package. Install it (for example ' +
        "npm install pg) or unset POSTGRES_URL to use the in-memory store.",
    );
  }
}

/** Connects to PostgreSQL and returns an initialised pgvector store. */
export async function connectPgVectorStore(connectionString: string): Promise<PgVectorStore> {
  if (connectionString.trim().length === 0) {
    throw new RagDocsError(
      "INVALID_CONNECTION_STRING",
      "The PostgreSQL connection string is empty",
    );
  }
  const factory = await loadPgClientFactory();
  const client = factory({ connectionString });
  await client.connect();
  const store = new PgVectorStore(client);
  await store.init();
  return store;
}
