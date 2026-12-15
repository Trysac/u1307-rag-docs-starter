import { describe, expect, it } from "vitest";
import { corpus } from "../src/data/corpus";
import { recordedAnswers } from "../src/demo/recordedAnswers";
import { chunkCorpus } from "../src/lib/chunker";
import { RagDocsError } from "../src/lib/errors";
import { getPipeline, MAX_QUESTION_CHARS, RagPipeline } from "../src/lib/rag";
import { MemoryStore } from "../src/lib/store";

const corpusChunkIds = new Set(chunkCorpus(corpus).map((chunk) => chunk.id));

async function expectErrorCode(actions: () => unknown, code: string): Promise<void> {
  try {
    await actions();
    expect.unreachable();
  } catch (error) {
    expect(error).toBeInstanceOf(RagDocsError);
    expect((error as RagDocsError).code).toBe(code);
  }
}

describe("RagPipeline", () => {
  it("answers demo questions with the recorded answer", async () => {
    const pipeline = await new RagPipeline(new MemoryStore()).init();
    const entry = recordedAnswers[0];
    if (entry === undefined) throw new Error("recorded fixture missing");
    const answer = await pipeline.answer(entry.question);
    expect(answer.demo).toBe(true);
    expect(answer.text).toBe(entry.answer);
    const citation = entry.citations[0];
    if (citation === undefined) throw new Error("recorded citation missing");
    expect(answer.citations[0]?.chunkId).toBe(citation.chunkId);
    for (const answerCitation of answer.citations) {
      expect(corpusChunkIds.has(answerCitation.chunkId)).toBe(true);
    }
  });

  it("answers custom questions with validated citations", async () => {
    const pipeline = await new RagPipeline(new MemoryStore()).init();
    const answer = await pipeline.answer("What is recall at k in the evaluation suite?");
    expect(answer.demo).toBe(false);
    expect(answer.citations.length).toBeGreaterThan(0);
    for (const citation of answer.citations) {
      expect(corpusChunkIds.has(citation.chunkId)).toBe(true);
    }
  });

  it("rejects empty and oversized questions", async () => {
    const pipeline = await new RagPipeline(new MemoryStore()).init();
    await expectErrorCode(() => pipeline.answer(""), "EMPTY_QUESTION");
    await expectErrorCode(() => pipeline.answer("   "), "EMPTY_QUESTION");
    await expectErrorCode(
      () => pipeline.answer("x".repeat(MAX_QUESTION_CHARS + 1)),
      "INPUT_TOO_LARGE",
    );
  });
});

describe("getPipeline", () => {
  it("returns the same shared pipeline", () => {
    expect(getPipeline()).toBe(getPipeline());
  });
});
