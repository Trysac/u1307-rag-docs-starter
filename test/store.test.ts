import { describe, expect, it } from "vitest";
import type { Chunk } from "../src/lib/chunker";
import { embed } from "../src/lib/embed";
import { RagDocsError } from "../src/lib/errors";
import { createStore, MAX_QUERY_K, MAX_STORE_ENTRIES, MemoryStore } from "../src/lib/store";

function makeChunk(id: string): Chunk {
  const docId = id.split("-")[0] ?? id;
  return {
    id,
    docId,
    title: `Doc ${docId}`,
    url: `docs/${docId}.html`,
    index: 0,
    text: `content for ${id}`,
  };
}

async function expectErrorCode(actions: () => unknown, code: string): Promise<void> {
  try {
    await actions();
    expect.unreachable();
  } catch (error) {
    expect(error).toBeInstanceOf(RagDocsError);
    expect((error as RagDocsError).code).toBe(code);
  }
}

describe("MemoryStore", () => {
  it("returns the most similar chunks first", async () => {
    const store = new MemoryStore();
    await store.add(makeChunk("chunking-0"), embed("the chunker splits a document into chunks"));
    await store.add(makeChunk("embeddings-0"), embed("embeddings turn text into vectors"));
    expect(await store.count()).toBe(2);
    const results = await store.query(embed("how does the chunker split a document"), 2);
    expect(results[0]?.chunk.id).toBe("chunking-0");
    expect(results[1]?.chunk.id).toBe("embeddings-0");
    expect(results[0]?.score).toBeGreaterThanOrEqual(results[1]?.score ?? 0);
  });

  it("honours k", async () => {
    const store = new MemoryStore();
    await store.add(makeChunk("a-0"), embed("alpha content"));
    await store.add(makeChunk("b-0"), embed("beta content"));
    expect((await store.query(embed("alpha"), 1)).length).toBe(1);
  });

  it("rejects invalid k values", async () => {
    const store = new MemoryStore();
    await store.add(makeChunk("a-0"), embed("alpha content"));
    await expectErrorCode(() => store.query(embed("alpha"), 0), "INVALID_K");
    await expectErrorCode(() => store.query(embed("alpha"), -1), "INVALID_K");
    await expectErrorCode(() => store.query(embed("alpha"), MAX_QUERY_K + 1), "INVALID_K");
    await expectErrorCode(() => store.query(embed("alpha"), 1.5), "INVALID_K");
  });

  it("rejects vectors of the wrong dimension", async () => {
    const store = new MemoryStore();
    await expectErrorCode(() => store.add(makeChunk("a-0"), [1, 2]), "DIMENSION_MISMATCH");
    await expectErrorCode(() => store.query([1], 1), "DIMENSION_MISMATCH");
  });

  it("evicts the oldest entry once full", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < MAX_STORE_ENTRIES + 2; i++) {
      await store.add(makeChunk(`evict-${i}`), embed(`content number ${i}`));
    }
    expect(await store.count()).toBe(MAX_STORE_ENTRIES);
    const results = await store.query(embed("content"), MAX_QUERY_K);
    expect(results.some((entry) => entry.chunk.id === "evict-0")).toBe(false);
  });
});

describe("createStore", () => {
  it("returns the in-memory store without a PostgreSQL URL", async () => {
    expect(await createStore()).toBeInstanceOf(MemoryStore);
    expect(await createStore({})).toBeInstanceOf(MemoryStore);
  });
});
