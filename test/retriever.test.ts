import { describe, expect, it } from "vitest";
import { corpus } from "../src/data/corpus";
import { chunkCorpus } from "../src/lib/chunker";
import { RagDocsError } from "../src/lib/errors";
import { Retriever } from "../src/lib/retriever";
import { MemoryStore } from "../src/lib/store";

describe("Retriever", () => {
  it("rejects invalid k", () => {
    expect(() => new Retriever(new MemoryStore(), 0)).toThrowError(RagDocsError);
    expect(() => new Retriever(new MemoryStore(), 51)).toThrowError(RagDocsError);
  });

  it("retrieves the most relevant chunk first", async () => {
    const retriever = new Retriever(new MemoryStore(), 4);
    await retriever.ingest(chunkCorpus(corpus));
    const results = await retriever.retrieve("How does the chunker split a document into chunks?");
    expect(results.length).toBe(4);
    expect(results[0]?.chunk.id).toBe("chunking-0");
  });

  it("returns no chunks from an empty store", async () => {
    const retriever = new Retriever(new MemoryStore(), 4);
    expect(await retriever.retrieve("anything")).toEqual([]);
  });
});
