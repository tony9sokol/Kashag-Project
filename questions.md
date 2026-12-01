# Open questions

Each item lists the choice currently implemented. The work follows "Run Timer v2 – Architecture & Work Plan", without the database connection.

## Blocking

1. **Push-ups in the final score.** The sheet's final score is 0.7 × run score + 0.3 × push-up score. The app uses the run score alone (100%) until push-ups are decided.
   - Current choice: run only. The real run rules are in `src/scoring/rules/alonRules.ts`, taken from the sheet.

2. **Team → company list.** The fixed list from הגדרות A9:B28 is not in the code.
   - Current choice: teams and companies come only from the soldier list file (columns צוות and פלוגה). A team listed under two different companies in the same file is a row error.

## Left out on purpose (database connection)

3. Supabase client, SQL migrations, RLS policies, RPCs (`join_test`, `save_soldier`), Realtime, the outbox and sync worker, the synced / pending / offline badge, and the keep-alive for the free tier.
4. Sign-in: trainer magic link, commander join link with an anonymous session, the Join screen, "copy join link", and trainer / commander permissions. Every screen is available to whoever holds the phone.
5. The plan's conflict rules (`num_taken`, `cadet_taken`, `moved`) are not used: soldiers are only loaded from a file, which replaces the whole list in one transaction, and a soldier appearing twice in a file is a row error.

## Decisions made while building

6. **Numbers are given after the finish.** The soldier list file has no number. Pressing סיום records the next number and the time; in the "שמות" tab, tapping a number gives it a soldier. Giving a number that another soldier holds moves it. Undo last and a new measurement take the numbers back. The run time is the finish time minus the start of the soldier's team wave.
7. **End of measurement** is stored on the test (`timerEndedAt`), a field the plan's data model does not list. "New measurement" soft-deletes the waves and finishes.
8. **One timer device** is enforced with `timerDeviceId` on the test. It only matters once tests sync between phones.
9. **Run only.** Stations, push-ups and the per-track thresholds are not part of the app. Scoring, results and the export cover the 3 km run.
10. **"To review"** is set when the run time is below the test's minimum run time (10:00 from the rules for new tests, editable in "הגדרות").
18. **מתפלל and כ"מ are two columns.** The soldier list file has a "מתפלל" column (כן or empty) and a "כ"מ" column (כושר מוגבל, 1, 2 or empty). A מתפלל soldier starts with the מתפלל/ת group; a כ"מ 1 soldier starts with the כ"מ 1 group and is scored as walking, as in the old sheet. כ"מ 2 is stored and shown but has no rules of its own yet, so those soldiers start with their company and are scored like everyone else. A soldier who is both מתפלל and כ"מ 1 starts with the מתפלל/ת group and is still scored as walking.
11. **Waves start whole companies.** The timer shows only companies and the start groups; a wave stores the teams of the chosen companies, and its label is the company names.
12. **Excel times** use `[mm]:ss`, so runs over an hour still show correctly. Start and finish clock times are local time of day.
13. **Share sheet** is used only on touch devices; desktop downloads the file.
14. **Linter** is oxlint (from the Vite template) with the React hooks rules, not ESLint. Prettier is configured.
15. **Not added:** the Playwright offline run, the military-term build check (the repository is local and private), and deployment.
16. The earlier "groups with runner names" screens are replaced by teams, waves and the roster.
17. `npm audit` reports moderate issues in `workbox-build` (build-time only, used by `vite-plugin-pwa`). Nothing from it ships in the app.
19. **Soldier list from a file only.** The list lives in "הגדרות" and is replaced as a whole by uploading Excel or CSV. Soldiers are matched to the existing list by name and team, so they keep their finish number; soldiers missing from the new file are removed together with their number. Uploading is the only way to add, change or remove soldiers.
20. **Teams follow the file.** Uploading a list creates missing teams, updates a team whose company changed, and removes teams that are no longer in the file. A team that already started a wave is kept so the wave keeps its teams. A new test starts with no teams.
21. **מתפלל start groups by gender.** The sheet starts מתפללים and מתפללות as two separate groups. The app has one מתפלל/ת group for both.
22. **Team headcount.** The sheet's הגדרות has a headcount (מצבה) per team, used to count who was not tested. The soldier list file has no such column yet.
