# Open questions

Each question lists the choice currently implemented.

1. **Backend / Google Sheet sync.** Should finish times still be sent to the Google Sheet?
   - Current choice: no server. Everything is stored on the device and exported to Excel.

2. **Multiple units.** Should the app keep separate measurements per unit (alon, rimon, dekel)?
   - Current choice: one measurement and one group list per device. Export the file and start a new measurement for the next unit.

3. **Net time per runner.** The original computes net time per runner from the runner's group start, using the registration (name, team, company). Without registration the app cannot tell which group a finisher belongs to.
   - Current choice: export raw finish times since the first start, plus the start offset of every group. Option for later: let the timer operator tag each finish with a group.

4. **Where groups come from.** The original loads start groups from the sheet.
   - Current choice: groups are typed in the app and saved on the device. Editing is allowed only before the first start.

5. **Email export.** The original could email the Excel file.
   - Current choice: download only. Email needs a server.

6. **"Select all companies" chip.** The original only selected groups whose name starts with the company label.
   - Current choice: "כל הקבוצות" selects every group that has not started.

7. **Finish limit.** The original allowed up to 400 finishes (sheet size).
   - Current choice: no limit; the screen list shows the latest 60, the export contains all.

8. **PWA / offline install.** The original is installable with a service worker.
   - Current choice: not added yet. The app already works offline once loaded, but has no install manifest or service worker.

9. **Wording and branding.** The original public app avoids military terms.
   - Current choice: neutral name "טיימר ריצה", Hebrew right-to-left UI, stopwatch icon, the word "הזנקה" for group starts.

10. **Linter.** The skill names ESLint; the Vite template ships with oxlint.
    - Current choice: oxlint with `rules-of-hooks` and `exhaustive-deps` as errors.

11. **Hosting.** Not deployed anywhere and not pushed.
    - Current choice: local git repository only.
