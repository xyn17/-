import { beforeEach, describe, expect, it } from "vitest";

import {
  completeLearning,
  createEmptyAppData,
  getTodayLearnedIds,
} from "../src/domain/progress";
import { loadAppData, saveAppData } from "../src/storage/app-storage";

const now = new Date("2026-07-16T02:00:00.000Z");

describe("learning progress", () => {
  beforeEach(() => localStorage.clear());

  it("creates two independent review directions after first learning", () => {
    const next = completeLearning(createEmptyAppData(), "abandon", now, false);
    const progress = next.progress.abandon;

    expect(progress.translationToWord).not.toBe(progress.wordToTranslation);
    expect(progress.translationToWord.dueAt).toBe(
      new Date("2026-07-16T02:10:00.000Z").toISOString(),
    );
    expect(progress.wordToTranslation.dueAt).toBe(
      progress.translationToWord.dueAt,
    );
  });

  it("repeats a word today without changing its formal review schedule", () => {
    const learned = completeLearning(createEmptyAppData(), "abandon", now, false);
    const repeatedAt = new Date("2026-07-16T06:00:00.000Z");
    const repeated = completeLearning(learned, "abandon", repeatedAt, true);

    expect(repeated.progress.abandon.lastLearnedAt).toBe(repeatedAt.toISOString());
    expect(repeated.progress.abandon.translationToWord).toEqual(
      learned.progress.abandon.translationToWord,
    );
  });

  it("lists only words learned on the requested local day", () => {
    const today = completeLearning(createEmptyAppData(), "abandon", now, false);
    const yesterday = completeLearning(
      today,
      "ability",
      new Date("2026-07-15T02:00:00.000Z"),
      false,
    );

    expect(getTodayLearnedIds(yesterday, now)).toEqual(["abandon"]);
  });
});

describe("local persistence", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips valid progress", () => {
    const data = completeLearning(createEmptyAppData(), "abandon", now, false);
    saveAppData(data);
    expect(loadAppData()).toEqual(data);
  });

  it("falls back safely when storage contains invalid data", () => {
    localStorage.setItem("ielts-workbench:data", "not-json");
    expect(loadAppData()).toEqual(createEmptyAppData());
  });
});
