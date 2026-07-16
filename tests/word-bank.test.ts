import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import wordBankJson from "../src/data/ielts-words.json";
import type { WordEntry } from "../src/domain/types";

const words = wordBankJson as WordEntry[];
const oldTemplates = [
  "in a wider social context",
  "in changing circumstances",
  "The researchers described the result as",
  "The situation changed",
  "appears in an IELTS-style passage",
];

describe("offline IELTS word bank", () => {
  it("contains the complete ECDICT IELTS-tagged vocabulary set", () => {
    expect(words.length).toBeGreaterThanOrEqual(5_000);
    expect(new Set(words.map((entry) => entry.id)).size).toBe(words.length);
  });

  it("provides normalized meanings for every entry", () => {
    for (const entry of words) {
      expect(entry.word).not.toBe("");
      expect(entry.meanings.length).toBeGreaterThan(0);
      expect(entry.meanings.every((group) => group.translations.length > 0)).toBe(
        true,
      );
      expect(
        entry.meanings.every((group) =>
          group.translations.every((translation) => !translation.includes("\n")),
        ),
      ).toBe(true);
      expect(Boolean(entry.example)).toBe(Boolean(entry.exampleTranslation));
    }
  });
});

describe("bundled example sentences", () => {
  it("uses thousands of directly linked Tatoeba bilingual examples", () => {
    const sourced = words.filter((entry) => entry.exampleSource);

    expect(sourced.length).toBeGreaterThanOrEqual(3_500);
    expect(new Set(sourced.map((entry) => entry.example)).size).toBe(sourced.length);
  });

  it("keeps complete source and license metadata for every example", () => {
    for (const entry of words) {
      if (!entry.exampleSource) {
        expect(entry.example).toBeUndefined();
        expect(entry.exampleTranslation).toBeUndefined();
        continue;
      }

      expect(entry.example).toBeTruthy();
      expect(entry.exampleTranslation).toBeTruthy();
      expect(entry.exampleSource.provider).toBe("Tatoeba");
      expect(entry.exampleSource.englishSentenceId).toBeGreaterThan(0);
      expect(entry.exampleSource.translationSentenceId).toBeGreaterThan(0);
      expect(entry.exampleSource.englishAuthor).not.toBe("\\N");
      expect(entry.exampleSource.translationAuthor).not.toBe("\\N");
      expect(["CC0 1.0", "CC BY 2.0 FR"]).toContain(
        entry.exampleSource.englishLicense,
      );
      expect(["CC0 1.0", "CC BY 2.0 FR"]).toContain(
        entry.exampleSource.translationLicense,
      );
      expect(entry.example?.toLocaleLowerCase()).toMatch(
        new RegExp(`\\b${escapeRegExp(entry.exampleSource.matchedForm)}\\b`, "i"),
      );
    }
  });

  it("contains none of the generated sentence templates", () => {
    for (const entry of words) {
      for (const template of oldTemplates) {
        expect(entry.example ?? "").not.toContain(template);
      }
    }
  });

  it("ships an attribution entry for every selected sentence pair", () => {
    const attribution = readFileSync(
      resolve(process.cwd(), "TATOEBA_ATTRIBUTIONS.md"),
      "utf8",
    );
    const englishIds = new Set(
      [...attribution.matchAll(/English \[#(\d+)\]/g)].map((match) => Number(match[1])),
    );
    const translationIds = new Set(
      [...attribution.matchAll(/Mandarin \[#(\d+)\]/g)].map((match) => Number(match[1])),
    );

    for (const entry of words) {
      if (!entry.exampleSource) continue;
      expect(englishIds).toContain(entry.exampleSource.englishSentenceId);
      expect(translationIds).toContain(entry.exampleSource.translationSentenceId);
    }
  });
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
