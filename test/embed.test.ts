import { describe, expect, it } from "vitest";
import { cosine, EMBEDDING_DIM, embed, MAX_EMBED_CHARS, tokenize } from "../src/lib/embed";
import { RagDocsError } from "../src/lib/errors";

describe("embed", () => {
  it("is deterministic and normalized", () => {
    const vector = embed("chunker splits documents");
    expect(vector).toEqual(embed("chunker splits documents"));
    expect(vector.length).toBe(EMBEDDING_DIM);
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    expect(Math.abs(norm - 1)).toBeLessThan(1e-9);
  });

  it("maps the empty string to the zero vector", () => {
    expect(embed("")).toEqual(new Array<number>(EMBEDDING_DIM).fill(0));
  });

  it("gives similar texts a higher similarity than unrelated ones", () => {
    const a = embed("the chunker splits a document into chunks");
    const b = embed("how does the chunker split a document");
    const c = embed("evaluation reports recall and citation accuracy");
    expect(cosine(a, b)).toBeGreaterThan(cosine(a, c));
  });

  it("computes cosine similarity of exact vectors", () => {
    const a = new Array<number>(EMBEDDING_DIM).fill(0);
    const b = new Array<number>(EMBEDDING_DIM).fill(0);
    a[0] = 1;
    b[1] = 1;
    expect(cosine(a, a)).toBe(1);
    expect(cosine(a, b)).toBe(0);
    expect(cosine(a, new Array<number>(EMBEDDING_DIM).fill(0))).toBe(0);
  });

  it("rejects vectors of the wrong dimension", () => {
    const good = new Array<number>(EMBEDDING_DIM).fill(0);
    expect(() => cosine([1], good)).toThrowError(RagDocsError);
    expect(() => cosine(good, [1, 2])).toThrowError(RagDocsError);
  });

  it("rejects oversized text", () => {
    expect(() => embed("x".repeat(MAX_EMBED_CHARS + 1))).toThrowError(RagDocsError);
  });

  it("tokenizes lowercase alphanumeric runs", () => {
    expect(tokenize("Hello, World-21!")).toEqual(["hello", "world", "21"]);
    expect(tokenize("...")).toEqual([]);
  });
});
