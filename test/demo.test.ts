import { describe, expect, it } from "vitest";
import { corpus } from "../src/data/corpus";
import { findDemoAnswer, recordedAnswers } from "../src/demo/recordedAnswers";
import { chunkCorpus } from "../src/lib/chunker";

const corpusChunkIds = new Set(chunkCorpus(corpus).map((chunk) => chunk.id));

describe("keyless demo mode", () => {
  it("finds recorded answers for their questions", () => {
    const entry = recordedAnswers[0];
    if (entry === undefined) throw new Error("recorded fixture missing");
    expect(findDemoAnswer(entry.question)?.id).toBe(entry.id);
  });

  it("matches questions ignoring case, spacing and trailing punctuation", () => {
    const entry = recordedAnswers[1];
    if (entry === undefined) throw new Error("recorded fixture missing");
    const variant = `${entry.question.toLowerCase()}?`;
    expect(findDemoAnswer(variant)?.id).toBe(entry.id);
  });

  it("returns null for unknown questions", () => {
    expect(findDemoAnswer("What is the meaning of life?")).toBe(null);
  });

  it("keeps every recorded citation attached to a real corpus chunk", () => {
    const questions = new Set<string>();
    for (const entry of recordedAnswers) {
      expect(entry.question.length).toBeGreaterThan(0);
      expect(entry.answer.length).toBeGreaterThan(0);
      expect(entry.citations.length).toBeGreaterThan(0);
      expect(questions.has(entry.question)).toBe(false);
      questions.add(entry.question);
      for (const citation of entry.citations) {
        expect(corpusChunkIds.has(citation.chunkId)).toBe(true);
      }
    }
  });
});
