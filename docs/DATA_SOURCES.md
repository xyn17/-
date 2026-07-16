# Vocabulary Data Sources

The offline word bank is generated from pinned, redistributable sources. Raw
exports are build inputs under `tmp/` and are not included in the application.

## ECDICT

- Source: https://github.com/skywind3000/ECDICT
- Commit: `bc015ed2e24a7abef49fc6dbbb7fe32c1dadaf8b`
- License: MIT
- Usage: IELTS tags, spelling, phonetics, parts of speech, translations, and
  inflected forms used for sentence matching.

## Tatoeba

- Official downloads: https://tatoeba.org/en/downloads
- Export snapshot: 2026-07-11
- Terms, section 6: https://tatoeba.org/en/terms_of_use#section-6
- Usage: directly linked English and Mandarin sentence pairs only.
- Attribution: generated in `TATOEBA_ATTRIBUTIONS.md`.

Pinned export checksums:

```text
eng_sentences_detailed.tsv.bz2 86DFA17528230F4BACD5D51108D0126548AD56F984DAB4AD11262D8327BA7E6F
cmn_sentences_detailed.tsv.bz2 4B49D40FACBB83E331575F9407CE38882FCE491660C6EBF8949C525B114A6AE8
eng-cmn_links.tsv.bz2 2043ECE94768FE2D8E049A551FDD5016020EECCB027E916841CDF34724D646A0
eng_sentences_CC0.tsv.bz2 14F975533E2F15257F674D6099B95CF6B2C3458A8BAF7496935081AD862F4B91
cmn_sentences_CC0.tsv.bz2 72C6AC699497CBC9B75F6C021EF16DFAA91AB760FBB407217902B6B5388401C0
eng_user_languages.tsv.bz2 221C6F129F44D1ADF517564B36ADD3768FC762DA079EA99A346A8E547334AD0C
cmn_user_languages.tsv.bz2 DE4C26674B582EF8C3A667DB32C72BDC91A35094AD87C6A438497C141C4B657A
```

The generator preserves source sentences verbatim, prefers exact word matches,
uses ECDICT inflections only when needed, prioritizes simplified Mandarin and
higher declared language skill, and never falls back to generated templates.
Words without a reliable directly linked pair have no example sentence.
