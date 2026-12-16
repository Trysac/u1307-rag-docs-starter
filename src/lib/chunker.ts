import { RagDocsError } from "./errors";

/** A source document of the docs corpus. */
export interface DocSource {
  docId: string;
  title: string;
  url: string;
  text: string;
}

/** A retrieval chunk with its source metadata. */
export interface Chunk {
  id: string;
  docId: string;
  title: string;
  url: string;
  index: number;
  text: string;
}

/** Maximum accepted document size, in characters. */
export const MAX_INPUT_CHARS = 100_000;
/** Maximum characters packed into one chunk. */
export const MAX_CHUNK_CHARS = 480;

/** Splits text into paragraphs, then into sentences, dropping whitespace. */
export function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    for (const sentence of paragraph.split(/(?<=[.!?])\s+/)) {
      const trimmed = sentence.trim();
      if (trimmed.length > 0) sentences.push(trimmed);
    }
  }
  return sentences;
}

/**
 * Splits one document into sentence-packed chunks of at most `maxChars`
 * characters. Chunk ids are `docId-index`. Throws `INPUT_TOO_LARGE` for
 * oversized documents and `INVALID_CHUNK_SIZE` for unusable limits.
 */
export function chunkDocument(doc: DocSource, maxChars: number = MAX_CHUNK_CHARS): Chunk[] {
  if (!Number.isInteger(maxChars) || maxChars < 20) {
    throw new RagDocsError("INVALID_CHUNK_SIZE", "maxChars must be an integer of at least 20");
  }
  if (doc.text.length > MAX_INPUT_CHARS) {
    throw new RagDocsError(
      "INPUT_TOO_LARGE",
      `Document exceeds the ${MAX_INPUT_CHARS}-character ingestion limit`,
    );
  }
  const sentences = splitSentences(doc.text);
  const chunks: Chunk[] = [];
  let current: string[] = [];
  let length = 0;
  const flush = () => {
    if (current.length === 0) return;
    const index = chunks.length;
    chunks.push({
      id: `${doc.docId}-${index}`,
      docId: doc.docId,
      title: doc.title,
      url: doc.url,
      index,
      text: current.join(" "),
    });
    current = [];
    length = 0;
  };
  for (const sentence of sentences) {
    let rest = sentence;
    while (rest.length > maxChars) {
      flush();
      current.push(rest.slice(0, maxChars));
      flush();
      rest = rest.slice(maxChars);
    }
    if (rest.length === 0) continue;
    const extra = current.length === 0 ? rest.length : rest.length + 1;
    if (length + extra > maxChars) flush();
    current.push(rest);
    length += extra;
  }
  flush();
  return chunks;
}

/** Chunks a whole corpus, preserving document order. */
export function chunkCorpus(docs: readonly DocSource[]): Chunk[] {
  return docs.flatMap((doc) => chunkDocument(doc));
}
