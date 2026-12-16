import { describe, expect, it } from "vitest";
import { type Answer, answerFromChunks, type Citation, validateCitations } from "../src/lib/answer";
import type { Chunk } from "../src/lib/chunker";
import type { ScoredChunk } from "../src/lib/store";

function makeChunk(id: string, text: string): Chunk {
  return {
    id,
    docId: id.split("-")[0] ?? id,
    title: `Doc ${id}`,
    url: `docs/${id}.html`,
    index: 0,
    text,
  };
}

function scored(chunk: Chunk, score = 1): ScoredChunk {
  return { chunk, score };
}

const chunking = makeChunk(
  "chunking-0",
  "The chunker splits a document into retrieval chunks. Every chunk keeps the title.",
);
const pgvector = makeChunk(
  "pgvector-0",
  "pgvector is a PostgreSQL extension for vector similarity search. It uses the <=> operator.",
);

describe("answerFromChunks", () => {
  it("returns an uncited fallback for no chunks", () => {
    const answer = answerFromChunks("anything", []);
    expect(answer.text).toBe("I could not find anything relevant in the docs corpus.");
    expect(answer.citations).toEqual([]);
  });

  it("cites the best sentence of each chunk", () => {
    const answer = answerFromChunks("How does the chunker split a document?", [
      scored(chunking),
      scored(pgvector),
    ]);
    expect(answer.text).toContain("[1]");
    expect(answer.text).toContain("[2]");
    expect(answer.text).toContain("The chunker splits a document into retrieval chunks.");
    expect(answer.citations.length).toBe(2);
    expect(answer.citations[0]?.chunkId).toBe("chunking-0");
    expect(answer.citations[0]?.index).toBe(1);
    expect(answer.citations[1]?.chunkId).toBe("pgvector-0");
    expect(answer.citations[1]?.index).toBe(2);
  });

  it("falls back to the first sentence when nothing overlaps", () => {
    const answer = answerFromChunks("zzz qqq", [scored(chunking)]);
    expect(answer.text).toContain("The chunker splits a document into retrieval chunks.");
    expect(answer.text).toContain("[1]");
    expect(answer.citations[0]?.chunkId).toBe("chunking-0");
  });
});

describe("validateCitations", () => {
  const valid: Answer = {
    text: "sentence [1]",
    citations: [
      { index: 1, chunkId: "chunking-0", title: "Chunking documents", url: "docs/chunking.html" },
    ],
  };

  it("accepts citations that point to retrieved chunks", () => {
    expect(validateCitations(valid, ["chunking-0", "pgvector-0"])).toBe(true);
  });

  it("rejects citations of unretrieved chunks", () => {
    expect(validateCitations(valid, ["pgvector-0"])).toBe(false);
  });

  it("rejects duplicate or invalid indexes", () => {
    const duplicate: Citation[] = [
      { index: 1, chunkId: "chunking-0", title: "T", url: "u" },
      { index: 1, chunkId: "chunking-0", title: "T", url: "u" },
    ];
    expect(validateCitations({ text: "a [1] [1]", citations: duplicate }, ["chunking-0"])).toBe(
      false,
    );
    const zero: Citation[] = [{ index: 0, chunkId: "chunking-0", title: "T", url: "u" }];
    expect(validateCitations({ text: "a [0]", citations: zero }, ["chunking-0"])).toBe(false);
  });

  it("rejects answers without citations", () => {
    expect(validateCitations({ text: "no citations", citations: [] }, ["chunking-0"])).toBe(false);
  });
});
