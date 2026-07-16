import { describe, expect, it } from "vitest";

import wordBank from "../src/data/ielts-words.json";
import type { WordEntry } from "../src/domain/types";

describe("offline IELTS word bank", () => {
  const words = wordBank as WordEntry[];

  it("contains the complete ECDICT IELTS-tagged vocabulary set", () => {
    expect(words.length).toBeGreaterThanOrEqual(5_000);
    expect(new Set(words.map((entry) => entry.id)).size).toBe(words.length);
  });

  it("provides meanings and bilingual examples for every entry", () => {
    for (const entry of words) {
      expect(entry.word).not.toBe("");
      expect(entry.meanings.length).toBeGreaterThan(0);
      expect(entry.meanings.every((group) => group.translations.length > 0)).toBe(
        true,
      );
      expect(
        entry.meanings.every((group) =>
          group.translations.every((translation) => !translation.includes("\\n")),
        ),
      ).toBe(true);
      expect(entry.example).not.toBe("");
      expect(entry.exampleTranslation).not.toBe("");
    }
  });
});
