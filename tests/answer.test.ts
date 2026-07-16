import { describe, expect, it } from "vitest";

import {
  checkEnglishAnswer,
  checkLearningCopy,
  checkMeaningAnswers,
} from "../src/domain/answer";
import type { WordEntry } from "../src/domain/types";

const word: WordEntry = {
  id: "abandon",
  word: "abandon",
  phonetic: "əˈbændən",
  meanings: [
    { pos: "v.", translations: ["放弃", "抛弃", "离弃"] },
    { pos: "n.", translations: ["放任", "放纵"] },
  ],
  example: "The plan was abandoned after the review.",
  exampleTranslation: "审查后，这项计划被放弃了。",
};

describe("answer checking", () => {
  it("requires the exact English spelling while ignoring case and outer spaces", () => {
    expect(checkEnglishAnswer("  Abandon ", word)).toBe(true);
    expect(checkEnglishAnswer("abandone", word)).toBe(false);
  });

  it("requires the word and every displayed meaning in learning mode", () => {
    expect(
      checkLearningCopy(
        { word: "abandon", meanings: "放弃；抛弃；离弃\n放任，放纵" },
        word,
      ),
    ).toBe(true);
    expect(
      checkLearningCopy({ word: "abandon", meanings: "放弃；放任" }, word),
    ).toBe(false);
  });

  it("keeps punctuation inside a copied meaning from splitting the answer", () => {
    const entry: WordEntry = {
      ...word,
      id: "in",
      word: "in",
      meanings: [{ pos: "prep.", translations: ["在...期间", "在...之内"] }],
    };

    expect(
      checkLearningCopy(
        { word: "in", meanings: "在...期间；在...之内" },
        entry,
      ),
    ).toBe(true);
  });

  it("accepts one known Chinese translation for every part of speech", () => {
    expect(
      checkMeaningAnswers({ "v.": "抛弃", "n.": "放纵" }, word),
    ).toEqual({ correct: true, incorrectParts: [] });

    expect(checkMeaningAnswers({ "v.": "抛弃", "n.": "" }, word)).toEqual({
      correct: false,
      incorrectParts: ["n."],
    });
  });
});
