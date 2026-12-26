import { type FormEvent, useId, useState } from "react";
import { recordedAnswers } from "./demo/recordedAnswers";
import { getPipeline, type PipelineAnswer } from "./lib/rag";

const DESCRIPTION =
  "RAG docs starter with cited answers, pgvector or in-memory retrieval, a " +
  "keyless demo and retrieval evals. It quotes the docs; it does not call a " +
  "language model";

/** The app shell: a question form, suggested demo questions and a cited answer. */
export function App() {
  const inputId = useId();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<PipelineAnswer | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length === 0) {
      setAnswer(null);
      setError("Please enter a question.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const pipeline = await getPipeline();
      setAnswer(await pipeline.answer(trimmed));
    } catch {
      setAnswer(null);
      setError("Answering that question failed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="app">
      <h1>rag-docs-starter</h1>
      <p>{DESCRIPTION}</p>
      <form onSubmit={onSubmit} aria-label="Ask a question">
        <label htmlFor={inputId}>Your question</label>
        <input
          id={inputId}
          name="question"
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Asking..." : "Ask"}
        </button>
      </form>
      <p>Suggested questions:</p>
      <ul>
        {recordedAnswers.map((entry) => (
          <li key={entry.id}>
            <button type="button" onClick={() => setQuestion(entry.question)}>
              {entry.question}
            </button>
          </li>
        ))}
      </ul>
      {error ? <p role="alert">{error}</p> : null}
      {pending ? <p role="status">Looking up the docs corpus...</p> : null}
      {answer ? (
        <section aria-label="Answer">
          <p>
            {answer.demo
              ? "Recorded demo answer (no API key needed)."
              : "Answer built from retrieved chunks."}
          </p>
          <p>{answer.text}</p>
          <h2>Sources</h2>
          {answer.citations.length > 0 ? (
            <ol>
              {answer.citations.map((citation) => (
                <li key={citation.chunkId}>
                  <a href={citation.url}>{citation.title}</a> ({citation.chunkId})
                </li>
              ))}
            </ol>
          ) : (
            <p>No citations.</p>
          )}
        </section>
      ) : null}
    </main>
  );
}
