# AeroStudy

Technical-interview prep for aerospace engineers: **Duolingo-style learning paths** plus **Quizlet-style spaced-repetition decks**. Runs entirely in the browser (PWA, works offline). Progress lives in `localStorage`.

## Features
- **Path**: each topic is a track of units and short lessons (<= 5 items). Lessons unlock in order. Wrong answers are re-asked until correct; hearts, XP, daily goal, streak (with freeze) and 1-3 stars.
- **Review**: every answered question enters an SM-2 style schedule. Review what's due, or drill weak spots.
- **Decks**: create your own decks, bulk import/export (tab or comma separated), study by flipping or typing. Built-in key-card library per topic.
- **Question types**: multiple choice, true/false, flashcard, match, numeric (with unit and tolerance). LaTeX via KaTeX (bundled, works offline).

## Develop
```
npm install
npm run dev        # local dev server
npm run build      # validate content, typecheck, test, build to dist/
npm test
```

## Adding content
Content is data: one file per topic in `content/<topic>.json`. `npm run validate` (also run by the build) checks every item. Item kinds and fields are documented in `src/types.ts`. Items sharing a `unit` form a unit on the path; lessons are generated automatically.

Numeric items use `answer`, relative `tol` (0.01 = 1%) and `units`. Write explanations that show the working, since the explanation is the teaching.

`content/` started as a migration of the v1 question bank (`scripts/migrate-legacy.mjs`). The old "recently asked at company X" tags were dropped because none had a source. The v1 app is kept in `legacy/` for reference.

## Deploy
Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml` (set Pages source to "GitHub Actions").
