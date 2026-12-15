import { splitSentences } from "./chunker";
import { tokenize } from "./embed";
import type { ScoredChunk } from "./store";

/** A citation of a chunk the answer was built from. */
export interface Citation {
  index: number;
  chunkId: string;
  title: string;
  url: string;
}

/** An answer with the citations backing it. */
export interface Answer {
  text: string;
  citations: Citation[];
}

function bestSentence(text: string, queryTokens: ReadonlySet<string>): string | null {
  let best: string | null = null;
  let bestScore = 0;
  for (const sentence of splitSentences(text)) {
    let score = 0;
    for (const token of tokenize(sentence)) {
      if (queryTokens.has(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = sentence;
    }
  }
  return best;
}

/**
 * Builds an extractive answer from the retrieved chunks: the best-matching
 * sentence of each of the top three chunks, each tagged with `[n]` and backed
 * by a citation.
 */
export function answerFromChunks(query: string, chunks: readonly ScoredChunk[]): Answer {
  if (chunks.length === 0) {
    return { text: "I could not find anything relevant in the docs corpus.", citations: [] };
  }
  const queryTokens = new Set(tokenize(query));
  const parts: string[] = [];
  const citations: Citation[] = [];
  for (const scored of chunks.slice(0, 3)) {
    const sentence =
      bestSentence(scored.chunk.text, queryTokens) ??
      splitSentences(scored.chunk.text)[0] ??
      scored.chunk.text;
    const index = citations.length + 1;
    citations.push({
      index,
      chunkId: scored.chunk.id,
      title: scored.chunk.title,
      url: scored.chunk.url,
    });
    parts.push(`${sentence} [${index}]`);
  }
  return { text: parts.join(" "), citations };
}

/**
 * True when every citation of the answer points to a chunk that was actually
 * retrieved, has a unique 1-based index, and the answer cites at least once.
 */
export function validateCitations(answer: Answer, retrievedChunkIds: readonly string[]): boolean {
  if (answer.citations.length === 0) return false;
  const retrieved = new Set(retrievedChunkIds);
  const seenIndexes = new Set<number>();
  for (const citation of answer.citations) {
    if (!retrieved.has(citation.chunkId)) return false;
    if (!Number.isInteger(citation.index) || citation.index < 1) return false;
    if (seenIndexes.has(citation.index)) return false;
    seenIndexes.add(citation.index);
  }
  return true;
}
