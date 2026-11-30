# Summary of the original project (`kashag-project`)

The original project is a phone web app for running a physical fitness test day for several units (alon, rimon, dekel). It is built on Google Apps Script with a Google Sheet as the database, plus a static PWA copy hosted on GitHub Pages.

## Parts

| Part | Files | Role |
|---|---|---|
| Server | `Code.js`, `appsscript.json` | Apps Script web app. Reads and writes the sheet, serves the HTML pages, exposes a JSON API (`doPost`) for the PWA, sheet menu actions. |
| Unit picker | `Home.html` | Choose a unit, then the timer or the name registration. |
| Timer | `Timer.html` | Start groups with a countdown and record finish times. |
| Registration and stations | `Names.html` | Register runners by finish number, enter station results, results table, Excel export, reset. |
| PWA | `app/` | Static copy of the pages for GitHub Pages: access code login, offline support, service worker, icons. |
| Tools | `tools/build-app.js`, `tools/publish-app.js`, `tools/make-icons.js` | Build the PWA pages from the source pages (removing military terms), publish to GitHub, draw icons. |

## Timer (`Timer.html`)

- Start groups are loaded from the sheet (`זמנים` tab, column G, up to 10 groups) and cached on the phone.
- Pick one or more groups (a "select all companies" chip selects every group whose name starts with the company label) and press start.
- A 10 second countdown runs with beeps and vibration. The start time is fixed when pressing (press time + 10 seconds), so screen lag does not shift it. The countdown can be cancelled and survives a page reload.
- Each started group shows its elapsed time on its chip. Tapping a started group twice cancels its start.
- A large finish button records a timestamp and assigns the next running number (up to 400).
- "Undo last", "end measurement" and "new measurement" each need two taps.
- All times are relative to the first group start. Finish times are sent to the sheet as `HMMSS` numbers, group start offsets are written next to each group.
- State is kept in `localStorage` per unit and synced to the sheet every few seconds, so the timer works offline. The server uses a session id to stop two phones from overwriting each other and to reject stale sessions after a reset.
- The screen is kept awake (Wake Lock) while running.

## Registration, stations and results (`Names.html`, sheet formulas)

- Register a runner by finish number: name, team, gender, mark, and for "tracks" units also a track. Name autocomplete comes from a roster tab. Several phones can register at once.
- Station mode: pick a station, type a full name, enter a result, see pass/fail/excellent instantly.
- Table mode: grid of runners by stations with inline editing.
- Net run time per runner = finish time minus the start offset of the runner's group (via team to company mapping). This and all scoring is done by sheet formulas, not by the app.

## Export and reset

- Export copies the unit's tabs (summary, results, names, times) as values into a temporary spreadsheet, converts it to `.xlsx`, and either emails it or returns it to the phone for download.
- Reset archives a copy of the whole spreadsheet in Drive, clears the unit's names, results, times and starts, and marks the reset time.

## Access

- One access code for the whole PWA, stored in Script Properties, with a lockout after 30 wrong codes in 10 minutes.
- After login the server sends the unit list, labels and logo, which are cached on the phone.

## What the React version covers

The React version in this repository covers only the timer: group management, starts with countdown, finish recording, and Excel export. It runs entirely in the browser with no server, no access code, no registration, no stations and no scoring.
