export type ReviewDirection = "translationToWord" | "wordToTranslation";
export type ReviewResult = "correct" | "incorrect";

export interface MeaningGroup {
  pos: string;
  translations: string[];
}

export interface WordEntry {
  id: string;
  word: string;
  phonetic: string;
  meanings: MeaningGroup[];
  example: string;
  exampleTranslation: string;
}

export interface ReviewState {
  stage: number;
  dueAt: string;
  lapses: number;
  correctStreak: number;
}

export interface WordProgress {
  wordId: string;
  learnedAt: string;
  lastLearnedAt: string;
  translationToWord: ReviewState;
  wordToTranslation: ReviewState;
}

export interface LearningCopy {
  word: string;
  meanings: string;
}

export interface MeaningCheckResult {
  correct: boolean;
  incorrectParts: string[];
}

export interface ReviewQueueItem {
  wordId: string;
  direction: ReviewDirection;
  dueAt: string;
  isDue: boolean;
  priority: number;
}

export interface AppData {
  version: 1;
  progress: Record<string, WordProgress>;
  lastMode: "home" | "learn" | "review";
}

