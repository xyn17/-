import type {
  LearningCopy,
  MeaningCheckResult,
  WordEntry,
} from "./types";

const MEANING_SEPARATOR_PATTERN = /[\r\n\t,，、;；|]+/u;
const NORMALIZATION_PATTERN = /[\s,，、;；。.!！?？:：/|()（）\[\]【】]+/gu;

export function checkEnglishAnswer(answer: string, entry: WordEntry): boolean {
  return normalizeEnglish(answer) === normalizeEnglish(entry.word);
}

export function checkLearningCopy(
  copy: LearningCopy,
  entry: WordEntry,
): boolean {
  if (!checkEnglishAnswer(copy.word, entry)) {
    return false;
  }

  const submitted = new Set(splitChinese(copy.meanings));
  return entry.meanings
    .flatMap((group) => group.translations)
    .every((translation) => submitted.has(normalizeChinese(translation)));
}

export function checkMeaningAnswers(
  answers: Record<string, string>,
  entry: WordEntry,
): MeaningCheckResult {
  const incorrectParts = entry.meanings
    .filter((group) => {
      const submitted = splitChinese(answers[group.pos] ?? "");
      const accepted = group.translations.map(normalizeChinese);

      return !submitted.some((candidate) =>
        accepted.some((translation) => isMeaningMatch(candidate, translation)),
      );
    })
    .map((group) => group.pos);

  return { correct: incorrectParts.length === 0, incorrectParts };
}

export function normalizeChinese(value: string): string {
  return value.normalize("NFKC").trim().replace(NORMALIZATION_PATTERN, "");
}

function normalizeEnglish(value: string): string {
  return value.normalize("NFKC").trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
}

function splitChinese(value: string): string[] {
  return value
    .normalize("NFKC")
    .split(MEANING_SEPARATOR_PATTERN)
    .map(normalizeChinese)
    .filter(Boolean);
}

function isMeaningMatch(candidate: string, accepted: string): boolean {
  if (!candidate || !accepted) {
    return false;
  }

  return (
    candidate === accepted ||
    (candidate.length >= 2 && accepted.includes(candidate)) ||
    (accepted.length >= 2 && candidate.includes(accepted))
  );
}
