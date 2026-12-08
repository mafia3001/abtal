# English Heroes (أبطال الإنجليزي)

English practice app for grade 2 (Saudi curriculum, "We Can! Student's Book 2, Term 1", McGraw-Hill). One file, `index.html`, inside the `abtal` portal (https://mafia3001.github.io/abtal/english/). Sister apps: `../math`, `../science`. Same engine as science, but the UI is **English and LTR** (the owner asked for English instructions).

## Publishing rule
Every change goes live right away: commit and push straight to `main` (no branch, no pull request) unless the owner asks otherwise.

## Source book
The book is copyrighted (© McGraw-Hill, all rights reserved) and this repo is public: **never commit the book text or page images.** A markdown copy is in the owner's Google Drive as `English-book.md` (id `1chBplgs8LdGuYURK5sQKiJ9lSNadWUXs`); the PDF is `English.pdf` (id `1hjWm3k_QTBOJJQa0Z9IeM8BWV-NWmvng`). Printed page = PDF page − 6. Contents: Intro p2, Unit 1 p4, Unit 2 p12, Unit 3 p20, Unit 4 p28, Unit 5 p36, Phonics Practice p44, Picture Dictionary p52, Workbook p62. Each unit: Talk Time, Rhythms & Listening (chant), Words in Action, Phonics.

## Adding a lesson
1. Add an entry to `LEVELS`: `id`, `g` (index into `GROUPS`), `tag` (book pages, e.g. `'p. 4–5'`), `name`, `sub`, `ex` (emoji), `qs: () => [...]`.
2. Builders: `MC(q, answer, wrongs[], why, showHTML)`, `TF(statement, bool, why, showHTML)`, `OR(q, [[emoji, text], ...in correct order], why)`.
   Listening: `LP(word, emoji, table)` (hear a word, pick the picture), `LW(sentence, wrongs[])` (hear, pick the words), `PW(word, emoji, table)` (see the picture, pick the word). Without a speech voice, listening questions show the word instead.
3. Word tables (`FEEL`, `CLOTHES`, `DOING`, `ABC`, `OPP`, `SEASONS`, ...) and generators (`lpFrom`, `startQ`, `clusterQ`, `oppQ`, `seasonQ`, `pluralQ`, `ordinalQ`, `spellQ`) are at the top; repeat with `REP(n, fn)`.
4. Keep at least 20 distinct questions per lesson. `mix` samples 3 from every lesson automatically. `spellQ` only uses words with no repeated letter (the order check compares positions).
5. Update the lessons table in `../README.md`.

## Question bank
Rounds are 10, 15 or 20 questions (the `#lenPick` chooser, saved as `LEN`). `start()` refills the pool from `qs()` and drops duplicates, so every lesson needs at least 20 distinct questions. Extra questions live in `X` (book and workbook) and `XE` (exam-style, from the owner's Drive folder "Exams"); each is appended to its lesson by a `LEVELS.forEach` line that must stay above `/* ---------- storage ---------- */`. New questions use the device voice until `python scripts/generate_audio.py` is run again.

## Conventions
- Simple English like the book; Latin digits. Speech uses an `en-US`/`en-GB` voice.
- Facts and phrases must come from the book (cite pages in `tag`).
- Emoji for pictures; colours via CSS tokens so light and dark themes work. Storage keys: `abtal-english-v1`, `-auto`, `-open` (the portal reads `abtal-english-v1`).
- Points: 10 per correct answer, +5 every 3 in a row. Don't change scoring unless asked.

## Before pushing
Open the page in headless Chromium at about 400px width, play each changed lesson once wrong and once right, and confirm there are no console errors.
