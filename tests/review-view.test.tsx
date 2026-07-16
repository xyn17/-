import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ReviewView } from "../src/components/ReviewView";
import type { AppData, ReviewState, WordEntry, WordProgress } from "../src/domain/types";

const wordBank: WordEntry[] = [
  {
    id: "alpha",
    word: "alpha",
    phonetic: "alpha",
    meanings: [
      { pos: "n.", translations: ["第一个字母", "开端"] },
      { pos: "adj.", translations: ["首要的", "第一的"] },
    ],
  },
  {
    id: "beta",
    word: "beta",
    phonetic: "beta",
    meanings: [{ pos: "n.", translations: ["第二个字母"] }],
  },
];

describe("review navigation and self-assessment", () => {
  afterEach(() => cleanup());

  it("records an unknown answer immediately and shows only previous and next", () => {
    render(<ReviewHarness />);

    expect(screen.getByRole("button", { name: "上一个" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "不会" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下一个" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "检查答案" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "不会" }));

    expect(screen.getByText("已记为没答对")).toBeInTheDocument();
    expect(screen.getByText("alpha · n. 第一个字母；开端 / adj. 首要的；第一的")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "算我答对" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "我没答对" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上一个" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下一个" })).toBeInTheDocument();
    expect(screen.getByTestId("alpha-lapses")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "下一个" }));
    expect(screen.getByText("beta", { selector: "strong" })).toBeInTheDocument();
  });

  it("keeps automatic checking on the renamed next button", () => {
    render(<ReviewHarness />);

    fireEvent.change(screen.getByLabelText("n. 中文释义"), {
      target: { value: "第一个字母" },
    });
    fireEvent.change(screen.getByLabelText("adj. 中文释义"), {
      target: { value: "首要的" },
    });
    fireEvent.click(screen.getByRole("button", { name: "下一个" }));

    expect(screen.getByText("回答正确")).toBeInTheDocument();
    expect(screen.getByText("alpha · n. 第一个字母；开端 / adj. 首要的；第一的")).toBeInTheDocument();
  });

  it("undoes an unknown result when returning to the question", () => {
    render(<ReviewHarness />);
    fireEvent.click(screen.getByRole("button", { name: "不会" }));

    fireEvent.click(screen.getByRole("button", { name: "上一个" }));

    expect(screen.getByText("alpha", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByLabelText("n. 中文释义")).toBeEnabled();
    expect(screen.getByTestId("alpha-lapses")).toHaveTextContent("0");
  });

  it("records a self-reported correct answer, advances, and can undo it with previous", () => {
    render(<ReviewHarness />);
    fireEvent.click(screen.getByRole("button", { name: "下一个" }));
    fireEvent.click(screen.getByRole("button", { name: "算我答对" }));

    expect(screen.getByText("beta", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByTestId("alpha-stage")).toHaveTextContent("1");
    expect(screen.getByTestId("alpha-correct-streak")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "上一个" }));

    expect(screen.getByText("alpha", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByTestId("alpha-stage")).toHaveTextContent("0");
    expect(screen.getByTestId("alpha-correct-streak")).toHaveTextContent("0");
  });

  it("records a self-reported incorrect answer and advances to the next word", () => {
    render(<ReviewHarness />);
    fireEvent.click(screen.getByRole("button", { name: "下一个" }));
    fireEvent.click(screen.getByRole("button", { name: "我没答对" }));

    expect(screen.getByText("beta", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByTestId("alpha-lapses")).toHaveTextContent("1");
    expect(screen.getByTestId("alpha-correct-streak")).toHaveTextContent("0");
  });
});

function ReviewHarness() {
  const [data, setData] = useState<AppData>(() => createReviewData());
  const alphaReview = data.progress.alpha.wordToTranslation;

  return (
    <>
      <ReviewView
        data={data}
        wordBank={wordBank}
        onDataChange={setData}
        onOpenLearning={() => undefined}
      />
      <output data-testid="alpha-stage">{alphaReview.stage}</output>
      <output data-testid="alpha-lapses">{alphaReview.lapses}</output>
      <output data-testid="alpha-correct-streak">{alphaReview.correctStreak}</output>
    </>
  );
}

function createReviewData(): AppData {
  const now = Date.now();
  return {
    version: 1,
    lastMode: "review",
    progress: {
      alpha: createProgress("alpha", now - 20_000, now - 15_000),
      beta: createProgress("beta", now - 10_000, now + 86_400_000),
    },
  };
}

function createProgress(wordId: string, meaningDueAt: number, wordDueAt: number): WordProgress {
  const learnedAt = new Date(Date.now() - 86_400_000).toISOString();
  return {
    wordId,
    learnedAt,
    lastLearnedAt: learnedAt,
    translationToWord: createReviewState(wordDueAt),
    wordToTranslation: createReviewState(meaningDueAt),
  };
}

function createReviewState(dueAt: number): ReviewState {
  return {
    stage: 0,
    dueAt: new Date(dueAt).toISOString(),
    lapses: 0,
    correctStreak: 0,
  };
}
