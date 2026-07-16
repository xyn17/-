import { describe, expect, it } from "vitest";

import {
  createInitialReviewState,
  scheduleReview,
  selectReviewQueue,
} from "../src/domain/scheduler";
import type { WordProgress } from "../src/domain/types";

const now = new Date("2026-07-16T02:00:00.000Z");

describe("spaced repetition", () => {
  it("advances a correct direction without changing the opposite direction", () => {
    const progress: WordProgress = {
      wordId: "abandon",
      learnedAt: now.toISOString(),
      lastLearnedAt: now.toISOString(),
      translationToWord: createInitialReviewState(now),
      wordToTranslation: createInitialReviewState(now),
    };

    const next = scheduleReview(progress, "translationToWord", "correct", now);

    expect(next.translationToWord.stage).toBe(1);
    expect(next.translationToWord.dueAt).toBe(
      new Date("2026-07-17T02:00:00.000Z").toISOString(),
    );
    expect(next.wordToTranslation).toEqual(progress.wordToTranslation);
  });

  it("moves an incorrect answer back and schedules it ten minutes later", () => {
    const progress: WordProgress = {
      wordId: "abandon",
      learnedAt: now.toISOString(),
      lastLearnedAt: now.toISOString(),
      translationToWord: {
        stage: 4,
        dueAt: now.toISOString(),
        lapses: 1,
        correctStreak: 3,
      },
      wordToTranslation: createInitialReviewState(now),
    };

    const next = scheduleReview(progress, "translationToWord", "incorrect", now);

    expect(next.translationToWord.stage).toBe(2);
    expect(next.translationToWord.lapses).toBe(2);
    expect(next.translationToWord.correctStreak).toBe(0);
    expect(next.translationToWord.dueAt).toBe(
      new Date("2026-07-16T02:10:00.000Z").toISOString(),
    );
  });

  it("puts due reviews before voluntary early practice", () => {
    const due = createProgress("due", "2026-07-16T01:00:00.000Z");
    const future = createProgress("future", "2026-07-20T01:00:00.000Z");

    const queue = selectReviewQueue([future, due], now);

    expect(queue[0]).toMatchObject({ wordId: "due", isDue: true });
    expect(queue.some((item) => item.wordId === "future")).toBe(true);
  });
});

function createProgress(wordId: string, dueAt: string): WordProgress {
  return {
    wordId,
    learnedAt: now.toISOString(),
    lastLearnedAt: now.toISOString(),
    translationToWord: {
      stage: 1,
      dueAt,
      lapses: 0,
      correctStreak: 1,
    },
    wordToTranslation: {
      stage: 1,
      dueAt,
      lapses: 0,
      correctStreak: 1,
    },
  };
}
