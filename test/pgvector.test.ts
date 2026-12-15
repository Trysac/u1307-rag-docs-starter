import { describe, expect, it } from "vitest";
import type { Chunk } from "../src/lib/chunker";
import { EMBEDDING_DIM, embed } from "../src/lib/embed";
import { RagDocsError } from "../src/lib/errors";
import {
  connectPgVectorStore,
  loadPgClientFactory,
  type PgClientLike,
  PgVectorStore,
  toPgVector,
} from "../src/lib/pgvectorStore";

class FakeClient implements PgClientLike {
  readonly queries: Array<{ sql: string; values: unknown[] }> = [];
  rows: Record<string, unknown>[] = [];
  ended = false;

  async connect(): Promise<void> {}

  async end(): Promise<void> {
    this.ended = true;
  }

  async query(sql: string, values: unknown[] = []): Promise<{ rows: Record<string, unknown>[] }> {
    this.queries.push({ sql, values });
    return { rows: this.rows };
  }
}

const chunk: Chunk = {
  id: "chunking-0",
  docId: "chunking",
  title: "Chunking documents",
  url: "docs/chunking.html",
  index: 0,
  text: "The chunker splits a document into retrieval chunks.",
};

async function expectErrorCode(actions: () => unknown, code: string): Promise<void> {
  try {
    await actions();
    expect.unreachable();
  } catch (error) {
    expect(error).toBeInstanceOf(RagDocsError);
    expect((error as RagDocsError).code).toBe(code);
  }
}

describe("toPgVector", () => {
  it("formats a vector as a pgvector literal", () => {
    const literal = toPgVector(embed("chunker"));
    expect(literal.startsWith("[")).toBe(true);
    expect(literal.endsWith("]")).toBe(true);
    expect(literal.split(",").length).toBe(EMBEDDING_DIM);
  });

  it("rejects vectors of the wrong dimension", async () => {
    await expectErrorCode(() => toPgVector([1]), "DIMENSION_MISMATCH");
  });
});

describe("PgVectorStore", () => {
  it("creates the backing table on init", async () => {
    const client = new FakeClient();
    await new PgVectorStore(client).init();
    const first = client.queries[0];
    expect(first?.sql).toContain("CREATE TABLE IF NOT EXISTS");
    expect(first?.sql).toContain(`vector(${EMBEDDING_DIM})`);
  });

  it("inserts chunk metadata and the vector literal", async () => {
    const client = new FakeClient();
    const store = new PgVectorStore(client);
    const vector = embed(chunk.text);
    await store.add(chunk, vector);
    const call = client.queries[0];
    expect(call?.sql).toContain("INSERT INTO");
    expect(call?.values[0]).toBe("chunking-0");
    expect(call?.values[5]).toBe(0);
    expect(String(call?.values[6]).startsWith("[")).toBe(true);
  });

  it("maps query rows to scored chunks", async () => {
    const client = new FakeClient();
    client.rows = [
      {
        id: "chunking-0",
        doc_id: "chunking",
        title: "Chunking documents",
        url: "docs/chunking.html",
        text: chunk.text,
        chunk_index: 0,
        score: 0.5,
      },
    ];
    const store = new PgVectorStore(client);
    const results = await store.query(embed("chunker"), 4);
    const first = results[0];
    expect(first?.chunk.id).toBe("chunking-0");
    expect(first?.chunk.docId).toBe("chunking");
    expect(first?.score).toBe(0.5);
    expect(client.queries[0]?.sql).toContain("<=>");
  });

  it("rejects invalid queries", async () => {
    const store = new PgVectorStore(new FakeClient());
    await expectErrorCode(() => store.query([1], 4), "DIMENSION_MISMATCH");
    await expectErrorCode(() => store.query(embed("chunker"), 0), "INVALID_K");
  });

  it("counts rows", async () => {
    const client = new FakeClient();
    client.rows = [{ n: 3 }];
    expect(await new PgVectorStore(client).count()).toBe(3);
    client.rows = [];
    expect(await new PgVectorStore(client).count()).toBe(0);
  });

  it("closes the client connection", async () => {
    const client = new FakeClient();
    await new PgVectorStore(client).close();
    expect(client.ended).toBe(true);
  });
});

describe("pg client loading", () => {
  it("reports PG_CLIENT_MISSING when pg is not installed", async () => {
    await expectErrorCode(() => loadPgClientFactory(), "PG_CLIENT_MISSING");
  });

  it("rejects an empty connection string", async () => {
    await expectErrorCode(() => connectPgVectorStore(""), "INVALID_CONNECTION_STRING");
    await expectErrorCode(() => connectPgVectorStore("  "), "INVALID_CONNECTION_STRING");
  });

  it("reports PG_CLIENT_MISSING when connecting without pg", async () => {
    await expectErrorCode(
      () => connectPgVectorStore("postgres://localhost/ragdocs"),
      "PG_CLIENT_MISSING",
    );
  });
});
