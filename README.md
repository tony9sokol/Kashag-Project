# Kashag-Project

A Project to optimize the kashag process

## Run Timer

A phone-first, offline React + TypeScript PWA for running a fitness test: register soldiers, time the 3 km run in start waves, give each finish number a name, see run scores, and export a formatted Excel file. All data lives in a local IndexedDB database on the phone (Dexie). Hebrew, right to left.

### Screens

| Screen | Path | What it does |
|---|---|---|
| Tests | `/` | Create a test, see open and closed tests, close a test. Closed tests are read-only. |
| Timer | `/tests/:testId/timer` | Pick companies and start groups (כ"מ 1, מתפלל/ת) for a wave and start it; teams are not shown and start with their company: 10 s countdown with beeps and vibration, cancellable, start time fixed at tap + 10 s. The finish button records the next number and the time, and the finish list shows each number with its name and time. Undo last, cancel a wave, end measurement and new measurement use a two-tap confirm. Keeps the screen awake. |
| Names | `/tests/:testId/names` | Every finish number in order. Tapping a number gives it a soldier (name search, only soldiers whose group has started), and the row then shows that soldier's run time from their own wave start. Shows how many numbers have a name. |
| Results | `/tests/:testId/results` | Row per soldier with number, run time, score and status, coloured by grade. Excel export. |
| Settings | `/tests/:testId/settings` | Minimum run time and the soldier list. The list, and with it the teams and companies, comes only from an Excel or CSV file (downloadable template): uploading a file shows a preview with row errors and how many soldiers are new, stay or will be removed, and replacing takes two taps. A file with errors cannot be applied. Soldiers who stay keep their finish number. Teams are created from the file, take the company written there, and are removed when no longer in the file unless they already started a wave. There is no adding or removing soldiers, teams or companies by hand. |

### Excel export

Built on the phone with ExcelJS and shared through the share sheet (download on desktop). Sheets: summary (counts and pass rate per company), results, one sheet per company, and raw times (waves and finishes). Right to left, frozen header and first two columns, autofilter, times as numbers in `[mm]:ss`, colours per grade, landscape fit to width. File name: `<test name> <yyyy-mm-dd>.xlsx`.

### Scoring

The rules are data in `src/scoring/rules/alonRules.ts`, taken from the Alon results sheet (tabs הגדרות and טבלאות הישג). They hold, per gender, the time limits for מצטיין / עובר / עובר סף, the step table of run time → score, the start groups (מתפלל, and כ"מ level 1), the walking rules (כ"מ level 1 or slower than 50:00 is walking, which passes up to 1:06:00) and the minimum run time (10:00, below it the time goes to review). Every new test stores a copy of the rules, so changing the file does not change the results of earlier tests. The final score is the run score alone. The results screen and the Excel export both use these rules through `src/scoring/scoreSoldier.ts`. `scoreSoldier.test.ts` checks the app against results the sheet calculated.

### Commands

```
npm install
npm run dev      # development server
npm test         # unit, database and screen tests
npm run lint     # oxlint
npm run format   # prettier
npm run build    # type check, production build and service worker
```

### Structure

```
src/
  app/          routes, test layout and navigation
  screens/      tests, timer, names, results, settings
  components/   shared UI: confirm button, toast, empty state
  db/           Dexie schema, repositories, selectors, validation, live-query hooks
  scoring/      thresholds config and pure scoring functions
  export/       ExcelJS workbook builder
  import/       roster file parser, validation and template
  lib/          time formatting, device feedback, wake lock, storage, share and download
  testing/      test fixtures
docs/original-app-summary.md   summary of the Apps Script project this app replaces
questions.md                   open questions and current choices
```

### Screenshots

Phone-size screenshots of the main screens are in `docs/screenshots/`.
