import { RagDocsError } from "./errors";

/** Dimension of every embedding produced by this module. */
export const EMBEDDING_DIM = 64;
/** Maximum accepted text size, in characters. */
export const MAX_EMBED_CHARS = 20_000;

/** Lowercases and extracts alphanumeric tokens of two or more characters. */
export function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];
}

function hash(token: string, seed: number): number {
  let value = seed;
  for (let i = 0; i < token.length; i++) {
    value = (value * 31 + token.charCodeAt(i)) >>> 0;
  }
  return value >>> 0;
}

/**
 * Deterministic hashed bag-of-words embedding: no network, no API key.
 * The result is L2-normalized; the empty string maps to the zero vector.
 * Throws `INPUT_TOO_LARGE` for oversized text.
 */
export function embed(text: string): number[] {
  if (text.length > MAX_EMBED_CHARS) {
    throw new RagDocsError(
      "INPUT_TOO_LARGE",
      `Text exceeds the ${MAX_EMBED_CHARS}-character embedding limit`,
    );
  }
  const vector = new Array<number>(EMBEDDING_DIM).fill(0);
  for (const token of tokenize(text)) {
    const slot = hash(token, 2166136261) % EMBEDDING_DIM;
    vector[slot] = (vector[slot] ?? 0) + (hash(token, 16777619) % 2 === 0 ? 1 : -1);
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (norm === 0) return vector;
  return vector.map((value) => value / norm);
}

/**
 * Cosine similarity of two vectors of exactly `EMBEDDING_DIM` dimensions.
 * Throws `DIMENSION_MISMATCH` otherwise.
 */
export function cosine(a: readonly number[], b: readonly number[]): number {
  if (a.length !== EMBEDDING_DIM || b.length !== EMBEDDING_DIM) {
    throw new RagDocsError(
      "DIMENSION_MISMATCH",
      `Embeddings must have exactly ${EMBEDDING_DIM} dimensions`,
    );
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
