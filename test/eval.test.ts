import { describe, expect, it } from "vitest";
import { corpus } from "../src/data/corpus";
import { answerFromChunks, validateCitations } from "../src/lib/answer";
import { chunkCorpus } from "../src/lib/chunker";
import { RagDocsError } from "../src/lib/errors";
import { runEval } from "../src/lib/eval";
import { Retriever } from "../src/lib/retriever";
import { MemoryStore } from "../src/lib/store";
import { evalQuestions } from "./fixtures/evalQuestions";

async function makeRetriever(): Promise<Retriever> {
  const retriever = new Retriever(new MemoryStore(), 4);
  await retriever.ingest(chunkCorpus(corpus));
  return retriever;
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

describe("runEval", () => {
  it("reports recall and citation accuracy above the threshold", async () => {
    const report = await runEval(await makeRetriever(), evalQuestions);
    expect(report.questions).toBe(evalQuestions.length);
    expect(report.recallAtK).toBeGreaterThanOrEqual(report.threshold);
    expect(report.citationAccuracy).toBeGreaterThanOrEqual(report.threshold);
    expect(report.passed).toBe(true);
    expect(report.details.length).toBe(evalQuestions.length);
  });

  it("checks that every citation points to a retrieved chunk", async () => {
    const retriever = await makeRetriever();
    for (const question of evalQuestions) {
      const scored = await retriever.retrieve(question.question);
      const answer = answerFromChunks(question.question, scored);
      expect(
        validateCitations(
          answer,
          scored.map((entry) => entry.chunk.id),
        ),
      ).toBe(true);
    }
  });

  it("fails below the threshold", async () => {
    const report = await runEval(
      await makeRetriever(),
      [
        {
          id: "q-impossible",
          question: "How does the chunker split a document into chunks?",
          expectedChunkIds: ["missing-0"],
        },
      ],
      { threshold: 0.5 },
    );
    expect(report.recallAtK).toBe(0);
    expect(report.passed).toBe(false);
  });

  it("passes with a zero threshold", async () => {
    const report = await runEval(await makeRetriever(), evalQuestions, { threshold: 0 });
    expect(report.passed).toBe(true);
  });

  it("rejects an empty question set", async () => {
    const retriever = await makeRetriever();
    await expectErrorCode(() => runEval(retriever, []), "EMPTY_EVAL");
  });
});
