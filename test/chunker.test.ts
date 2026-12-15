import { describe, expect, it } from "vitest";
import {
  chunkCorpus,
  chunkDocument,
  type DocSource,
  MAX_CHUNK_CHARS,
  MAX_INPUT_CHARS,
  splitSentences,
} from "../src/lib/chunker";
import { RagDocsError } from "../src/lib/errors";

const doc: DocSource = {
  docId: "guide",
  title: "Guide",
  url: "docs/guide.html",
  text: "First sentence here. Second sentence follows!\n\nNew paragraph starts. It continues.",
};

async function expectErrorCode(action: () => unknown, code: string): Promise<void> {
  try {
    await action();
    expect.unreachable();
  } catch (error) {
    expect(error).toBeInstanceOf(RagDocsError);
    expect((error as RagDocsError).code).toBe(code);
  }
}

describe("chunker", () => {
  it("packs a short document into a single chunk", () => {
    const chunks = chunkDocument(doc);
    expect(chunks.length).toBe(1);
    const first = chunks[0];
    if (first === undefined) throw new Error("chunk missing");
    expect(first.id).toBe("guide-0");
    expect(first.index).toBe(0);
    expect(first.title).toBe("Guide");
    expect(first.url).toBe("docs/guide.html");
    expect(first.text).toContain("First sentence here.");
    expect(first.text).toContain("It continues.");
  });

  it("respects maxChars when packing sentences", () => {
    const chunks = chunkDocument(doc, 40);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(40);
    }
  });

  it("hard-splits a sentence longer than maxChars", () => {
    const long: DocSource = { ...doc, text: "x".repeat(100) };
    const chunks = chunkDocument(long, 30);
    expect(chunks.length).toBe(4);
    expect(chunks.map((chunk) => chunk.id)).toEqual(["guide-0", "guide-1", "guide-2", "guide-3"]);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(30);
    }
  });

  it("returns no chunks for blank text", () => {
    expect(chunkDocument({ ...doc, text: "   \n\n  " })).toEqual([]);
  });

  it("rejects documents above the ingestion limit", async () => {
    await expectErrorCode(
      () => chunkDocument({ ...doc, text: "x".repeat(MAX_INPUT_CHARS + 1) }),
      "INPUT_TOO_LARGE",
    );
  });

  it("rejects invalid chunk sizes", async () => {
    await expectErrorCode(() => chunkDocument(doc, 5), "INVALID_CHUNK_SIZE");
    await expectErrorCode(() => chunkDocument(doc, 20.5), "INVALID_CHUNK_SIZE");
  });

  it("chunkCorpus flattens every document", () => {
    const chunks = chunkCorpus([doc, { ...doc, docId: "other" }]);
    expect(chunks.length).toBe(2);
    expect(chunks[0]?.id).toBe("guide-0");
    expect(chunks[1]?.id).toBe("other-0");
  });

  it("splitSentences drops whitespace-only fragments", () => {
    expect(splitSentences("A.  \n\n B!")).toEqual(["A.", "B!"]);
  });

  it("keeps the default chunk size within the documented limit", () => {
    expect(MAX_CHUNK_CHARS).toBe(480);
  });
});
