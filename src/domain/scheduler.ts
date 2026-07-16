import type {
  ReviewDirection,
  ReviewQueueItem,
  ReviewResult,
  ReviewState,
  WordProgress,
} from "./types";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const REVIEW_INTERVALS_MS = [
  10 * MINUTE,
  DAY,
  3 * DAY,
  7 * DAY,
  14 * DAY,
  30 * DAY,
  60 * DAY,
  120 * DAY,
] as const;

export function createInitialReviewState(now: Date): ReviewState {
  return {
    stage: 0,
    dueAt: addMilliseconds(now, REVIEW_INTERVALS_MS[0]).toISOString(),
    lapses: 0,
    correctStreak: 0,
  };
}

export function scheduleReview(
  progress: WordProgress,
  direction: ReviewDirection,
  result: ReviewResult,
  now: Date,
): WordProgress {
  const current = progress[direction];
  const nextState =
    result === "correct"
      ? advanceReview(current, now)
      : lapseReview(current, now);

  return { ...progress, [direction]: nextState };
}

export function selectReviewQueue(
  progress: WordProgress[],
  now: Date,
): ReviewQueueItem[] {
  const nowTime = now.getTime();
  const items = progress.flatMap((item) =>
    (["translationToWord", "wordToTranslation"] as const).map((direction) => {
      const review = item[direction];
      const dueTime = new Date(review.dueAt).getTime();
      const isDue = dueTime <= nowTime;

      return {
        wordId: item.wordId,
        direction,
        dueAt: review.dueAt,
        isDue,
        priority: (isDue ? 10_000 : 0) + review.lapses * 100 - review.stage,
      } satisfies ReviewQueueItem;
    }),
  );

  return items.sort((left, right) => {
    if (left.isDue !== right.isDue) {
      return left.isDue ? -1 : 1;
    }
    if (left.priority !== right.priority) {
      return right.priority - left.priority;
    }
    return new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime();
  });
}

function advanceReview(state: ReviewState, now: Date): ReviewState {
  const stage = Math.min(state.stage + 1, REVIEW_INTERVALS_MS.length - 1);
  return {
    ...state,
    stage,
    dueAt: addMilliseconds(now, REVIEW_INTERVALS_MS[stage]).toISOString(),
    correctStreak: state.correctStreak + 1,
  };
}

function lapseReview(state: ReviewState, now: Date): ReviewState {
  return {
    stage: Math.max(0, state.stage - 2),
    dueAt: addMilliseconds(now, REVIEW_INTERVALS_MS[0]).toISOString(),
    lapses: state.lapses + 1,
    correctStreak: 0,
  };
}

function addMilliseconds(date: Date, milliseconds: number): Date {
  return new Date(date.getTime() + milliseconds);
}
