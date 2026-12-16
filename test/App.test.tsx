import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App";
import { recordedAnswers } from "../src/demo/recordedAnswers";

afterEach(cleanup);

function firstEntry() {
  const entry = recordedAnswers[0];
  if (entry === undefined) throw new Error("recorded demo fixture is missing");
  return entry;
}

describe("App", () => {
  it("renders the title and description", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "rag-docs-starter" })).toBeTruthy();
    expect(screen.getByText(/keyless demo mode and accuracy evals/)).toBeTruthy();
  });

  it("answers a demo question with the recorded answer and citations", async () => {
    const entry = firstEntry();
    render(<App />);
    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: entry.question },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByText(entry.answer);
    expect(screen.getByText("Recorded demo answer (no API key needed).")).toBeTruthy();
    const citation = entry.citations[0];
    if (citation === undefined) throw new Error("recorded citation is missing");
    expect(screen.getByText(citation.title)).toBeTruthy();
  });

  it("answers a custom question with citations", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "What is recall at k in the evaluation suite?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("heading", { name: "Sources" });
    expect(screen.getByText("Answer built from retrieved chunks.")).toBeTruthy();
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(0);
  });

  it("rejects an empty question", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(screen.getByRole("alert").textContent).toBe("Please enter a question.");
  });

  it("shows an error when the pipeline rejects the question", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "x".repeat(501) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("alert").textContent).toBe(
      "Answering that question failed. Please try again.",
    );
  });

  it("fills the input from a suggested question", () => {
    const entry = firstEntry();
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: entry.question }));
    const input = screen.getByLabelText("Your question") as HTMLInputElement;
    expect(input.value).toBe(entry.question);
  });
});
