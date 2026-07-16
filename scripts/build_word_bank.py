"""Generate the offline IELTS word bank from ECDICT and Tatoeba exports."""

from __future__ import annotations

import argparse
import bz2
import csv
import json
import re
from collections import defaultdict
from collections.abc import Iterator
from pathlib import Path
from typing import Any


csv.field_size_limit(10_000_000)


SOURCE_COMMIT = "bc015ed2e24a7abef49fc6dbbb7fe32c1dadaf8b"
POS_PATTERN = re.compile(r"^([A-Za-z]+)\.\s*(.*)$")
DOMAIN_PATTERN = re.compile(r"^\[[^\]]+\]\s*")
SPLIT_PATTERN = re.compile(r"[,，;；]")
WORD_PATTERN = re.compile(r"[A-Za-z]+(?:[-'][A-Za-z]+)*")
HAN_PATTERN = re.compile(r"[\u3400-\u9fff]")
TATOEBA_EXPORT_DATE = "2026-07-11"
TATOEBA_FILES = {
    "english": "eng_sentences_detailed.tsv.bz2",
    "mandarin": "cmn_sentences_detailed.tsv.bz2",
    "links": "eng-cmn_links.tsv.bz2",
    "english_cc0": "eng_sentences_CC0.tsv.bz2",
    "mandarin_cc0": "cmn_sentences_CC0.tsv.bz2",
    "english_skills": "eng_user_languages.tsv.bz2",
    "mandarin_skills": "cmn_user_languages.tsv.bz2",
}
SIMPLIFIED_MARKERS = set("这来时会说为与对从还个们里后发国学体实门见长东车书马风")
TRADITIONAL_MARKERS = set("這來時會說為與對從還個們裡後發國學體實門見長東車書馬風")
SENSITIVE_TERMS = {
    "bomb",
    "bombing",
    "dead",
    "death",
    "fascist",
    "gun",
    "kill",
    "killed",
    "massacre",
    "massacred",
    "murder",
    "nazi",
    "porn",
    "rape",
    "sex",
    "suicide",
    "terrorist",
    "fascists",
}
POS_NAMES = {
    "n": "n.",
    "v": "v.",
    "vt": "v.",
    "vi": "v.",
    "a": "adj.",
    "adj": "adj.",
    "ad": "adv.",
    "adv": "adv.",
    "prep": "prep.",
    "conj": "conj.",
    "pron": "pron.",
    "num": "num.",
    "art": "art.",
    "aux": "aux.",
    "int": "interj.",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--source",
        type=Path,
        default=Path("tmp/ECDICT/ecdict.csv"),
        help="Path to the ECDICT CSV file",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("src/data/ielts-words.json"),
        help="Generated JSON output path",
    )
    parser.add_argument(
        "--tatoeba-dir",
        type=Path,
        default=Path("tmp/Tatoeba"),
        help="Directory containing the pinned Tatoeba exports",
    )
    parser.add_argument(
        "--attribution-output",
        type=Path,
        default=Path("TATOEBA_ATTRIBUTIONS.md"),
        help="Generated per-sentence attribution file",
    )
    return parser.parse_args()


def parse_meanings(translation: str) -> list[dict[str, Any]]:
    groups: dict[str, list[str]] = {}
    current_pos = "meaning."
    translation = translation.replace("\\r\\n", "\n").replace("\\n", "\n")

    for raw_line in translation.splitlines():
        line = DOMAIN_PATTERN.sub("", raw_line.strip())
        if not line:
            continue

        match = POS_PATTERN.match(line)
        if match:
            current_pos = POS_NAMES.get(match.group(1).lower(), f"{match.group(1).lower()}.")
            line = match.group(2)

        meanings = groups.setdefault(current_pos, [])
        for item in SPLIT_PATTERN.split(line):
            cleaned = DOMAIN_PATTERN.sub("", item).strip(" .")
            if cleaned and cleaned not in meanings:
                meanings.append(cleaned)

    return [
        {"pos": pos, "translations": translations[:6]}
        for pos, translations in groups.items()
        if translations
    ]


def frequency_score(row: dict[str, str]) -> int:
    frequencies = []
    for field in ("frq", "bnc"):
        value = row.get(field, "")
        if value.isdigit() and int(value) > 0:
            frequencies.append(int(value))
    return min(frequencies, default=999_999)


def exchange_forms(word: str, exchange: str) -> list[str]:
    forms = {word.casefold()}
    for item in exchange.split("/"):
        _, separator, value = item.partition(":")
        value = value.strip().casefold()
        if separator and len(value) > 1 and WORD_PATTERN.fullmatch(value):
            forms.add(value)
    return sorted(forms)


def read_entries(source: Path) -> list[dict[str, Any]]:
    entries: list[tuple[int, dict[str, Any]]] = []
    seen: set[str] = set()

    with source.open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            tags = (row.get("tag") or "").lower().split()
            word = (row.get("word") or "").strip()
            translation = (row.get("translation") or "").strip()
            word_id = word.casefold()
            if "ielts" not in tags or not word or not translation or word_id in seen:
                continue

            meanings = parse_meanings(translation)
            if not meanings:
                continue

            entries.append(
                (
                    frequency_score(row),
                    {
                        "id": word_id,
                        "word": word,
                        "phonetic": (row.get("phonetic") or "").strip(),
                        "meanings": meanings,
                        "_forms": exchange_forms(word, row.get("exchange") or ""),
                    },
                )
            )
            seen.add(word_id)

    entries.sort(key=lambda item: (item[0], item[1]["word"].casefold()))
    return [entry for _, entry in entries]


def read_tsv_bz2(path: Path) -> Iterator[list[str]]:
    with bz2.open(path, "rt", encoding="utf-8", newline="") as handle:
        yield from csv.reader(handle, delimiter="\t")


def read_links(path: Path) -> tuple[list[tuple[int, int]], set[int], set[int]]:
    links: list[tuple[int, int]] = []
    english_ids: set[int] = set()
    mandarin_ids: set[int] = set()
    for row in read_tsv_bz2(path):
        if len(row) < 2:
            continue
        english_id, mandarin_id = int(row[0]), int(row[1])
        links.append((english_id, mandarin_id))
        english_ids.add(english_id)
        mandarin_ids.add(mandarin_id)
    return links, english_ids, mandarin_ids


def read_sentences(path: Path, wanted_ids: set[int]) -> dict[int, dict[str, str]]:
    sentences: dict[int, dict[str, str]] = {}
    for row in read_tsv_bz2(path):
        if len(row) < 4:
            continue
        sentence_id = int(row[0])
        if sentence_id in wanted_ids:
            sentences[sentence_id] = {"text": row[2].strip(), "author": row[3].strip()}
    return sentences


def read_cc0_ids(path: Path) -> set[int]:
    return {int(row[0]) for row in read_tsv_bz2(path) if row and row[0].isdigit()}


def read_language_skills(path: Path) -> dict[str, int]:
    skills: dict[str, int] = {}
    for row in read_tsv_bz2(path):
        if len(row) < 3 or not row[1].isdigit() or row[2] == r"\N":
            continue
        skills[row[2]] = max(skills.get(row[2], 0), int(row[1]))
    return skills


def chinese_style_score(text: str) -> int:
    return sum(character in SIMPLIFIED_MARKERS for character in text) - 2 * sum(
        character in TRADITIONAL_MARKERS for character in text
    )


def usable_pair(english: dict[str, str], mandarin: dict[str, str]) -> bool:
    english_words = WORD_PATTERN.findall(english["text"])
    return (
        english["author"] != r"\N"
        and mandarin["author"] != r"\N"
        and 4 <= len(english_words) <= 28
        and len(english["text"]) <= 180
        and 2 <= len(mandarin["text"]) <= 120
        and HAN_PATTERN.search(mandarin["text"]) is not None
        and "http://" not in english["text"]
        and "https://" not in english["text"]
        and "<" not in english["text"]
        and ">" not in english["text"]
    )


def candidate_score(
    word: str,
    matched_form: str,
    english: dict[str, str],
    mandarin: dict[str, str],
    english_skills: dict[str, int],
    mandarin_skills: dict[str, int],
) -> tuple[int, ...]:
    words = WORD_PATTERN.findall(english["text"])
    word_count = len(words)
    normalized_words = {item.casefold() for item in words}
    sensitive_count = len((normalized_words - {matched_form}) & SENSITIVE_TERMS)
    proper_nouns = sum(item[0].isupper() for item in words[1:] if item)
    return (
        int(matched_form == word.casefold()),
        -sensitive_count,
        english_skills.get(english["author"], 0)
        + mandarin_skills.get(mandarin["author"], 0),
        chinese_style_score(mandarin["text"]),
        -sum(character.isdigit() for character in english["text"]),
        -proper_nouns,
        -abs(word_count - 12),
        -len(english["text"]),
    )


def attach_tatoeba_examples(entries: list[dict[str, Any]], source_dir: Path) -> int:
    paths = {name: source_dir / filename for name, filename in TATOEBA_FILES.items()}
    missing = [str(path) for path in paths.values() if not path.exists()]
    if missing:
        raise SystemExit("Missing Tatoeba exports:\n" + "\n".join(missing))

    links, english_ids, mandarin_ids = read_links(paths["links"])
    english = read_sentences(paths["english"], english_ids)
    mandarin = read_sentences(paths["mandarin"], mandarin_ids)
    english_cc0 = read_cc0_ids(paths["english_cc0"])
    mandarin_cc0 = read_cc0_ids(paths["mandarin_cc0"])
    english_skills = read_language_skills(paths["english_skills"])
    mandarin_skills = read_language_skills(paths["mandarin_skills"])

    translations: dict[int, list[int]] = defaultdict(list)
    for english_id, mandarin_id in links:
        if english_id in english and mandarin_id in mandarin:
            translations[english_id].append(mandarin_id)

    forms_to_words: dict[str, set[str]] = defaultdict(set)
    entries_by_id = {entry["id"]: entry for entry in entries}
    for entry in entries:
        for form in entry["_forms"]:
            forms_to_words[form].add(entry["id"])

    candidates: dict[str, list[tuple[tuple[int, ...], dict[str, Any]]]] = defaultdict(list)
    for english_id, translation_ids in translations.items():
        english_sentence = english[english_id]
        tokens = {token.casefold() for token in WORD_PATTERN.findall(english_sentence["text"])}
        matched_forms = tokens.intersection(forms_to_words)
        if not matched_forms:
            continue

        usable_translations = [
            mandarin_id
            for mandarin_id in translation_ids
            if usable_pair(english_sentence, mandarin[mandarin_id])
        ]
        if not usable_translations:
            continue
        mandarin_id = max(
            usable_translations,
            key=lambda sentence_id: (
                chinese_style_score(mandarin[sentence_id]["text"]),
                mandarin_skills.get(mandarin[sentence_id]["author"], 0),
                -len(mandarin[sentence_id]["text"]),
            ),
        )
        mandarin_sentence = mandarin[mandarin_id]

        for matched_form in matched_forms:
            for word_id in forms_to_words[matched_form]:
                entry = entries_by_id[word_id]
                pair = {
                    "example": english_sentence["text"],
                    "translation": mandarin_sentence["text"],
                    "matchedForm": matched_form,
                    "englishSentenceId": english_id,
                    "englishAuthor": english_sentence["author"],
                    "englishLicense": "CC0 1.0" if english_id in english_cc0 else "CC BY 2.0 FR",
                    "translationSentenceId": mandarin_id,
                    "translationAuthor": mandarin_sentence["author"],
                    "translationLicense": "CC0 1.0" if mandarin_id in mandarin_cc0 else "CC BY 2.0 FR",
                }
                score = candidate_score(
                    entry["word"],
                    matched_form,
                    english_sentence,
                    mandarin_sentence,
                    english_skills,
                    mandarin_skills,
                )
                candidates[word_id].append((score, pair))

    used_examples: set[str] = set()
    assigned = 0
    for entry in sorted(entries, key=lambda item: (len(candidates[item["id"]]), item["id"])):
        ranked = sorted(candidates[entry["id"]], key=lambda item: item[0], reverse=True)
        selected = next(
            (pair for _, pair in ranked if pair["example"].casefold() not in used_examples),
            None,
        )
        if selected is None:
            continue
        used_examples.add(selected["example"].casefold())
        entry["example"] = selected["example"]
        entry["exampleTranslation"] = selected["translation"]
        entry["exampleSource"] = {
            "provider": "Tatoeba",
            **{
                key: value
                for key, value in selected.items()
                if key not in {"example", "translation"}
            },
        }
        assigned += 1

    for entry in entries:
        del entry["_forms"]
    return assigned


def write_attributions(output: Path, entries: list[dict[str, Any]]) -> None:
    lines = [
        "# Tatoeba Example Attributions",
        "",
        f"Generated from the official Tatoeba exports dated {TATOEBA_EXPORT_DATE}.",
        "English and Mandarin sentences are directly linked translations.",
        "Formatting change: surrounding export whitespace is removed; sentence wording is otherwise unchanged.",
        "CC BY 2.0 FR: https://creativecommons.org/licenses/by/2.0/fr/",
        "CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/",
        "",
    ]
    for entry in entries:
        source = entry.get("exampleSource")
        if not source:
            continue
        word = entry["word"].replace("|", r"\|")
        english_author = source["englishAuthor"].replace("|", r"\|")
        translation_author = source["translationAuthor"].replace("|", r"\|")
        english_id = source["englishSentenceId"]
        translation_id = source["translationSentenceId"]
        lines.append(
            f"- **{word}**: English [#{english_id}](https://tatoeba.org/en/sentences/show/{english_id}) "
            f"by {english_author} ({source['englishLicense']}); Mandarin "
            f"[#{translation_id}](https://tatoeba.org/en/sentences/show/{translation_id}) "
            f"by {translation_author} ({source['translationLicense']})."
        )
    output.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def write_entries(output: Path, entries: list[dict[str, Any]]) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write("[\n")
        for index, entry in enumerate(entries):
            suffix = "," if index < len(entries) - 1 else ""
            handle.write(json.dumps(entry, ensure_ascii=False, separators=(",", ":")))
            handle.write(f"{suffix}\n")
        handle.write("]\n")


def main() -> None:
    args = parse_args()
    if not args.source.exists():
        raise SystemExit(
            "ECDICT source is missing. Clone commit "
            f"{SOURCE_COMMIT} and pass --source path/to/ecdict.csv."
        )

    entries = read_entries(args.source)
    if len(entries) < 5_000:
        raise SystemExit(f"Expected at least 5,000 IELTS entries, found {len(entries)}")

    example_count = attach_tatoeba_examples(entries, args.tatoeba_dir)
    if example_count < 3_500:
        raise SystemExit(f"Expected at least 3,500 sourced examples, found {example_count}")

    write_entries(args.output, entries)
    write_attributions(args.attribution_output, entries)
    print(
        f"Generated {len(entries)} entries with {example_count} sourced examples "
        f"at {args.output}"
    )


if __name__ == "__main__":
    main()
