import { answerFromChunks, validateCitations } from "./answer";
import { RagDocsError } from "./errors";
import type { Retriever } from "./retriever";

/** One question of the fixed eval set with the chunk ids it must retrieve. */
export interface EvalQuestion {
  id: string;
  question: string;
  expectedChunkIds: string[];
}

/** Options for a run of the eval suite. */
export interface EvalOptions {
  threshold?: number;
}

/** Per-question result of an eval run. */
export interface EvalDetail {
  id: string;
  recall: number;
  citationsValid: boolean;
}

/** Aggregate metrics of an eval run. */
export interface EvalReport {
  questions: number;
  recallAtK: number;
  citationAccuracy: number;
  threshold: number;
  passed: boolean;
  details: EvalDetail[];
}

/** Default number of neighbours the retriever considers. */
export const DEFAULT_EVAL_K = 4;
/** Default passing threshold for both metrics. */
export const DEFAULT_EVAL_THRESHOLD = 0.75;

/**
 * Runs the eval suite: for every question it retrieves the top-k chunks,
 * measures recall against the expected chunk ids and checks that every
 * citation of the generated answer points to a retrieved chunk.
 */
export async function runEval(
  retriever: Retriever,
  questions: readonly EvalQuestion[],
  options: EvalOptions = {},
): Promise<EvalReport> {
  if (questions.length === 0) {
    throw new RagDocsError("EMPTY_EVAL", "The evaluation suite needs at least one question");
  }
  const threshold = options.threshold ?? DEFAULT_EVAL_THRESHOLD;
  const details: EvalDetail[] = [];
  for (const question of questions) {
    const scored = await retriever.retrieve(question.question);
    const retrievedIds = scored.map((entry) => entry.chunk.id);
    const retrieved = new Set(retrievedIds);
    const hits = question.expectedChunkIds.filter((id) => retrieved.has(id)).length;
    const recall =
      question.expectedChunkIds.length === 0 ? 0 : hits / question.expectedChunkIds.length;
    const answer = answerFromChunks(question.question, scored);
    details.push({
      id: question.id,
      recall,
      citationsValid: validateCitations(answer, retrievedIds),
    });
  }
  const recallAtK = details.reduce((sum, detail) => sum + detail.recall, 0) / details.length;
  const citationAccuracy =
    details.filter((detail) => detail.citationsValid).length / details.length;
  return {
    questions: details.length,
    recallAtK,
    citationAccuracy,
    threshold,
    passed: recallAtK >= threshold && citationAccuracy >= threshold,
    details,
  };
}
