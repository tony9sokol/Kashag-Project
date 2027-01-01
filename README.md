# Kashag-Project

A Project to optimize the kashag process

## Run Timer

A phone-first, offline React + TypeScript PWA for running a fitness test: register soldiers, time the 3 km run in start waves, give each finish number a name, see run scores, and export a formatted Excel file. All data is saved first in a local IndexedDB database on the phone (Dexie), so timing works with no reception. With the team login on, every change is also synced through Firebase Firestore, so one phone can time while another gives the numbers names (see Team login and sync). Hebrew, right to left.

### Screens

| Screen   | Path                      | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tests    | `/`                       | The open test as a card with one button to the next step, closed tests below, and a new test from the bottom button. Closing, reopening and deleting are behind ⋯; only a closed test can be deleted.                                                                                                                                                                                                                                                                                                                                                             |
| Timer    | `/tests/:testId/timer`    | Pick companies and start groups (כ"מ 1, מתפלל/ת, or מתפללים and מתפללות apart) and start them: 10 s countdown with beeps and vibration, cancellable, start time fixed at tap + 10 s. The finish button stays in one place above the navigation, also while another wave is picked or counts down. Every finish is listed below, the newest on top with undo (two taps). A phone can only start, only finish, or do both (locked once the run begins); all phones of a team time by one clock. Tapping a wave opens a window to cancel it. Keeps the screen awake. |
| Names    | `/tests/:testId/names`    | How many numbers wait for a name, and the list of them (or of all). Naming opens on its own screen: pick or type any number, type the name, and it asks for the next number, in whatever order the soldiers come. The field is the same one throughout, so the keyboard stays open. A runner who is not on the list is added there.                                                                                                                                                                                                                               |
| Strength | `/tests/:testId/strength` | Push-ups for staff and four exercises for combat soldiers, by team. Enter moves to the next box. Exemption is behind ⋯ in the row, the pass marks behind ספים.                                                                                                                                                                                                                                                                                                                                                                                                    |
| Results  | `/tests/:testId/results`  | Summary, filters and a list by team; a row opens everything about the soldier. Excel export (full or simple) and showing the results to cadets each open in a window.                                                                                                                                                                                                                                                                                                                                                                                             |
| Scores   | `/tests/:testId/scores`   | Commanders only: find one person by name, in any company, and see their result.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Soldiers | `/tests/:testId/settings` | The soldier list by team with search, adding by hand or from an Excel or CSV file (preview with errors, and what will be added or removed), companies as one of א to ו or אחר, and סוג המבחן.                                                                                                                                                                                                                                                                                                                                                                     |

### Design

One surface scale and one job per colour (`src/styles/app.css`): cream is text and the main action, sand marks only what is live or needs a tap now, and green, amber and red say passed, waiting and failed, always with an icon and a word (`StatusTag`). Only fields have a border. Rare actions and explanations open in a window from the bottom (`Sheet`). Icons are drawn in the code (`Icon`), so they show offline.

### Trying a change

A branch's preview on Vercel never gets the Firebase settings (`vite.config.ts`): it has no team login, says גרסת ניסיון on the tests list, and keeps everything on the phone, so nothing entered there reaches the real tests. `KASHAG_TRIAL=1 npm run build` makes the same build by hand.

### Excel export

Built on the phone with ExcelJS and shared through the share sheet (download on desktop). Sheets: summary (counts and pass rate per company), results, one sheet per company, and raw times (waves and finishes). Right to left, frozen header and first two columns, autofilter, times as numbers in `[mm]:ss`, colours per grade, landscape fit to width. File name: `<test name> <yyyy-mm-dd>.xlsx`.

### Scoring

The rules are data in `src/scoring/rules/alonRules.ts`, taken from the Alon results sheet (tabs הגדרות and טבלאות הישג). They hold, per gender, the time limits for מצטיין / עובר / עובר סף, the step table of run time → score, the start groups (מתפלל, and כ"מ level 1) and the walking rules (כ"מ level 1 or slower than 50:00 is walking, which passes up to 1:06:00). כ"מ levels: 0 only runs (no push-ups, never מצטיין), 1 walks and does push-ups, 2 only does push-ups, 3 is not tested; 1+0 only walks and 2+0 is not tested. In a final test (its name has סוף) there is no walk: an untimed כ"מ 1 passes or fails by the push-ups alone, and 1+0 is exempt. Every new test still stores a copy of the rules, but scoring always uses this version's tables (`rulesOfTest`): a phone running an older version once saved a copy with no women's push-up table. Staff pass from score 60 in run and push-ups (16:15 and 16 push-ups for men, 20:00 and 6 for women), so the sheet's עובר סף band (scores 50-59) fails; in an opening test (סוג המבחן: פתיחה) from score 50 (17:10 and 12 push-ups for men, 21:20 and 3 for women). The final score is the run score alone. The results screen and the Excel export both use these rules through `src/scoring/scoreSoldier.ts`. `scoreSoldier.test.ts` checks the app against results the sheet calculated.

### Team login and sync

There are two passwords: staff (מדא״גיות) use the whole app, and commanders (מפק״צים) get only the names and strength screens and a score search by name over the whole battalion. The app signs each phone in to Firebase anonymously and records the typed password in `spaces/{space}/members/{uid}`. On every request `firestore.rules` looks that password up in `passwords/{password}` (`space`, `role`), so a deleted password stops working at once, also on phones that are already logged in. Commanders can read the test but can change only the result fields listed in `src/sync/commanderFields.ts` (and in the rules), and add a runner who is not on the list; hiding soldiers' notes from them is on the screen only.

The space id says where the data is and is the same for both passwords. It used to be the shared team code; knowing it no longer gives access. A phone whose password was replaced goes back to the login screen, and changes it had not sent stay on it and are sent after the next login. A commander cannot log in on a phone that still holds unsent staff changes.

Saving never waits for the network: every change is written to the phone's own database first and sent to Firestore after it commits (`src/sync/syncDatabase.ts`). Changes from other phones are written back into the local database, and the screens update from it as before. Firestore's offline cache keeps unsent changes until the phone is back online, even if the app was closed. Only the phone that started the first wave can use the timer, so finish numbers never collide; other phones see the timer as read-only and can give names, see results and export. Each team code has its own local database, so tests saved on a phone before the login stay on that phone.

Without the `VITE_FIREBASE_*` settings (local development, tests) there is no login and the app works on one device only.

Setting up Firebase (once):

1. In the [Firebase console](https://console.firebase.google.com) create a project (the free Spark plan is enough) and add a Web app. Copy its `apiKey`, `authDomain`, `projectId` and `appId`.
2. Authentication → Sign-in method → enable **Anonymous**.
3. Firestore Database → Create database (production mode, a European location).
4. Firestore → Rules → paste the contents of `firestore.rules` → Publish.
5. Firestore → Data → Start collection `spaces` → Document ID = an id for the team → add any field, such as `name: פלוגה א` → Save. Never delete or rename it: the tests are under it.
   Then start collection `passwords`, with one document per password: Document ID = the password (lowercase, no `/`), and two string fields: `space` = the team's id, `role` = `staff` or `commander`. Use long passwords. To replace a password, create a document with the new one and delete the old one.
6. Add the four values as `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_APP_ID` in Vercel → Settings → Environment Variables, and in `.env.local` for local development (see `.env.example`). Redeploy.

### Results for cadets

A test's results screen has a הצגה לצוערים switch, and ending the timer asks once whether to show the results now. While it is on (48 hours, then it turns off by itself) the cadets see the test at one fixed link per team, `/r/{token}`, with no login: a name search and the list by company, with name, team, time and score only. Times still to be checked, notes, marks, battalion and role are left out. With several tests switched on, the cadets pick one. The link is meant to sit behind the בה״ד 360 login as a button; the card under the switch copies it.

How it works (`src/publish`): every staff phone keeps a clean copy of each shown test in `results/{token}/tests/{testId}` and removes it when the test is switched off, expires or is deleted. The token is derived one way from the space id, so every phone of the team gets the same link, and replacing a password does not change it. `firestore.rules` lets only staff phones write the copy, while anyone with the link can read it. After changing `firestore.rules`, publish it again in the Firebase console.

### Commands

```
npm install
npm run dev      # development server
npm test         # unit, database and screen tests
npm run test:rules  # firestore.rules against the emulator (needs Java 21)
npm run lint     # oxlint
npm run format   # prettier
npm run build    # type check, production build and service worker
```

### Structure

```
src/
  app/          routes, test layout and navigation
  screens/      tests, timer, names, strength, results, soldiers (settings), cadets
  components/   shared UI: window, icons, status tag, confirm button, toast, empty state
  styles/       design tokens and shared parts, the screens, the cadets' page
  db/           Dexie schema, repositories, selectors, validation, live-query hooks
  scoring/      thresholds config and pure scoring functions
  export/       ExcelJS workbook builder
  import/       roster file parser, validation and template
  sync/         Firebase setup and two-way sync between the local database and Firestore
  space/        password login, roles, logout and connecting to the team
  publish/      results for cadets: the clean copy, the link, and keeping it in step
  lib/          time formatting, device feedback, wake lock, storage, share and download
  testing/      test fixtures
docs/original-app-summary.md   summary of the Apps Script project this app replaces
questions.md                   open questions and current choices
```

### Screenshots

Phone-size screenshots of the main screens are in `docs/screenshots/`.
