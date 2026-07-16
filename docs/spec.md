# Spec: IELTS Workbench

## Objective

Build a small, resizable Windows desktop application for personal IELTS vocabulary study during short work breaks. The interface should resemble a quiet code workbench rather than a conventional learning product.

The application has two user-selected modes:

- Learning: show a word, part of speech, Chinese meanings, an English example, and its Chinese translation. The learner passes only after copying the English word and all displayed Chinese meanings. Example sentences are read-only.
- Review: either show Chinese meanings and require the English word, or show the word and require one accepted Chinese meaning for every displayed part of speech. Answers are checked automatically and an incorrect result can be overridden with "算我答对".
- Listening: speaker buttons play visible English words and example sentences through the local Windows speech synthesis voices. British English is preferred, then other installed English voices.

Learning is session-based with no daily quota. Words learned today can be repeated without changing their formal review schedule.

## Tech Stack

- Electron desktop shell
- React and TypeScript renderer
- Vite build tooling
- Vitest for domain tests
- Local browser storage for progress; no account or network dependency at runtime
- ECDICT MIT-licensed dictionary data filtered by its IELTS tag

## Commands

```powershell
npm install
npm run dev
npm test
npm run typecheck
npm run build
npm run package:win
```

## Project Structure

```text
electron/          Electron main and preload processes
scripts/           Reproducible vocabulary data generator
src/components/    Focused React UI components
src/data/          Generated offline IELTS word bank
src/domain/        Answer checking, scheduling, progress types
src/storage/       Versioned local persistence
tests/             Domain and component tests
docs/              Product specification and implementation notes
```

## Code Style

Use explicit domain types, pure functions for scheduling and answer checking, and small presentational components.

```ts
export function scheduleReview(
  state: ReviewState,
  result: ReviewResult,
  now: Date,
): ReviewState {
  return result === "correct"
    ? advanceReview(state, now)
    : lapseReview(state, now);
}
```

Naming uses `camelCase` for values/functions, `PascalCase` for components/types, and descriptive Chinese UI copy. Source code remains ASCII except for user-facing Chinese strings and vocabulary data.

## Testing Strategy

- Unit tests cover answer normalization, per-part-of-speech acceptance, learning completion, interval advancement, lapse handling, and queue ordering.
- Component tests cover mode selection and the core submit/override flow.
- Runtime verification checks the real renderer at compact and desktop sizes, console output, keyboard focus, and screenshots.
- Packaging verification confirms that a Windows executable is produced.

## Boundaries

- Always: work offline at runtime, persist locally, keep both review directions independent, retain manual answer override, and preserve same-day repeat without rescheduling.
- Ask first: cloud sync, user accounts, online translation, speech scoring, or import/export formats.
- Never: transmit learning records, require login, hide the application process from the operating system, or claim the IELTS-tagged dictionary is an official IELTS publication.

## Success Criteria

- The user can choose Learning or Review at any time.
- Learning requires both the word and all shown Chinese meanings; examples and translations are always visible but never required for passing.
- The user can switch between new words and words learned today.
- Review supports Chinese-to-English and English-to-Chinese by part of speech.
- Automatic checking handles punctuation, whitespace, and accepted synonyms, and supports manual override.
- Correct and incorrect reviews update independent spaced-repetition schedules.
- The window is resizable down to a compact usable layout and can be toggled with a global shortcut.
- The packaged application works without an internet connection.
- Learning mode can play the word and example sentence. Review audio never reveals a hidden English answer before submission.

## Open Questions

None. Product intent and boundaries were explicitly confirmed before implementation.
