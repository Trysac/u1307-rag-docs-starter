import { describe, expect, it } from "vitest";

const postgresUrl = process.env.POSTGRES_URL;
if (!postgresUrl) {
  console.warn("POSTGRES_URL is not set: pgvector live tests are skipped.");
}

describe.skipIf(!postgresUrl)("pgvector live store", () => {
  it("stores a chunk and retrieves it as a nearest neighbour", async () => {
    const url = process.env.POSTGRES_URL;
    if (url === undefined) return;
    const { embed } = await import("../src/lib/embed");
    const { connectPgVectorStore } = await import("../src/lib/pgvectorStore");
    const store = await connectPgVectorStore(url);
    try {
      const chunk = {
        id: "live-chunking-0",
        docId: "live-chunking",
        title: "Live chunk",
        url: "docs/chunking.html",
        index: 0,
        text: "The chunker splits a document into retrieval chunks.",
      };
      await store.add(chunk, embed(chunk.text));
      const results = await store.query(embed("How does the chunker split a document?"), 4);
      expect(results.some((entry) => entry.chunk.id === chunk.id)).toBe(true);
    } finally {
      await store.close();
    }
  });
});
