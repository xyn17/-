import { createInitialReviewState } from "./scheduler";
import type { AppData, WordProgress } from "./types";

export function createEmptyAppData(): AppData {
  return { version: 1, progress: {}, lastMode: "home" };
}

export function completeLearning(
  data: AppData,
  wordId: string,
  now: Date,
  _isRepeat: boolean,
): AppData {
  const existing = data.progress[wordId];
  const timestamp = now.toISOString();

  if (existing) {
    return {
      ...data,
      progress: {
        ...data.progress,
        [wordId]: { ...existing, lastLearnedAt: timestamp },
      },
    };
  }

  const progress: WordProgress = {
    wordId,
    learnedAt: timestamp,
    lastLearnedAt: timestamp,
    translationToWord: createInitialReviewState(now),
    wordToTranslation: createInitialReviewState(now),
  };

  return {
    ...data,
    progress: { ...data.progress, [wordId]: progress },
  };
}

export function getTodayLearnedIds(data: AppData, now: Date): string[] {
  const today = toLocalDateKey(now);
  return Object.values(data.progress)
    .filter((progress) => toLocalDateKey(new Date(progress.lastLearnedAt)) === today)
    .sort(
      (left, right) =>
        new Date(left.lastLearnedAt).getTime() -
        new Date(right.lastLearnedAt).getTime(),
    )
    .map((progress) => progress.wordId);
}

function toLocalDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

