"""Generate the offline IELTS word bank from a pinned ECDICT checkout."""

from __future__ import annotations

import argparse
import csv
import json
import re
from pathlib import Path
from typing import Any


SOURCE_COMMIT = "bc015ed2e24a7abef49fc6dbbb7fe32c1dadaf8b"
POS_PATTERN = re.compile(r"^([A-Za-z]+)\.\s*(.*)$")
DOMAIN_PATTERN = re.compile(r"^\[[^\]]+\]\s*")
SPLIT_PATTERN = re.compile(r"[,，;；]")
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


def make_example(word: str, meanings: list[dict[str, Any]]) -> tuple[str, str]:
    primary_pos = meanings[0]["pos"]
    primary_meaning = meanings[0]["translations"][0]

    if primary_pos == "n.":
        return (
            f"The report examines the idea of {word} in a wider social context.",
            f"报告在更广泛的社会语境中探讨了 {word}（{primary_meaning}）这一概念。",
        )
    if primary_pos == "v.":
        return (
            f"The passage shows how people can {word} in changing circumstances.",
            f"文章展示了人们如何在变化的环境中 {word}（{primary_meaning}）。",
        )
    if primary_pos == "adj.":
        return (
            f"The researchers described the result as {word}.",
            f"研究人员将这一结果描述为 {word}（{primary_meaning}）。",
        )
    if primary_pos == "adv.":
        return (
            f"The situation changed {word} over time.",
            f"随着时间推移，情况 {word}（{primary_meaning}）地发生了变化。",
        )
    return (
        f'The expression "{word}" appears in an IELTS-style passage.',
        f"表达 {word}（{primary_meaning}）出现在一篇雅思风格的文章中。",
    )


def frequency_score(row: dict[str, str]) -> int:
    frequencies = []
    for field in ("frq", "bnc"):
        value = row.get(field, "")
        if value.isdigit() and int(value) > 0:
            frequencies.append(int(value))
    return min(frequencies, default=999_999)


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

            example, example_translation = make_example(word, meanings)
            entries.append(
                (
                    frequency_score(row),
                    {
                        "id": word_id,
                        "word": word,
                        "phonetic": (row.get("phonetic") or "").strip(),
                        "meanings": meanings,
                        "example": example,
                        "exampleTranslation": example_translation,
                    },
                )
            )
            seen.add(word_id)

    entries.sort(key=lambda item: (item[0], item[1]["word"].casefold()))
    return [entry for _, entry in entries]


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

    write_entries(args.output, entries)
    print(f"Generated {len(entries)} entries at {args.output}")


if __name__ == "__main__":
    main()
