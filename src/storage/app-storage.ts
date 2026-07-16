import { createEmptyAppData } from "../domain/progress";
import type { AppData, ReviewState, WordProgress } from "../domain/types";

const STORAGE_KEY = "ielts-workbench:data";

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyAppData();

    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? parsed : createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  const candidate = value as Partial<AppData>;
  return (
    candidate.version === 1 &&
    isRecord(candidate.progress) &&
    Object.values(candidate.progress).every(isWordProgress) &&
    ["home", "learn", "review"].includes(candidate.lastMode ?? "")
  );
}

function isWordProgress(value: unknown): value is WordProgress {
  if (!isRecord(value)) return false;
  return (
    typeof value.wordId === "string" &&
    isDateString(value.learnedAt) &&
    isDateString(value.lastLearnedAt) &&
    isReviewState(value.translationToWord) &&
    isReviewState(value.wordToTranslation)
  );
}

function isReviewState(value: unknown): value is ReviewState {
  if (!isRecord(value)) return false;
  return (
    Number.isInteger(value.stage) &&
    Number(value.stage) >= 0 &&
    Number.isInteger(value.lapses) &&
    Number(value.lapses) >= 0 &&
    Number.isInteger(value.correctStreak) &&
    Number(value.correctStreak) >= 0 &&
    isDateString(value.dueAt)
  );
}

function isDateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
