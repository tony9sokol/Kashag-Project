# Run Timer

A phone-first React app for timing a group run: manage start groups, start them with a countdown, record finish times, and export the results to Excel. Everything runs in the browser and is saved on the device, so it works without a connection.

## Features

- **Groups**: add, rename, reorder and remove start groups (up to 20). Removing takes two taps. Each group holds a list of runner names, typed or pasted one per line. Editing is available before the first start.
- **Starts**: select one or more groups (or all waiting groups) and press start. A 10 second countdown with beeps and vibration follows, and can be cancelled. The start time is fixed at press time plus 10 seconds. Started groups show their elapsed time. Tapping a started group twice cancels its start.
- **Finishes**: the finish button records a timestamp and gives it the next running number. The list shows each finish with its time since the first start.
- **Two-tap actions**: undo last finish, end measurement, and new measurement.
- **Persistence**: the measurement and the group list are kept in `localStorage`, including a countdown in progress.
- **Screen wake lock** while a measurement is running.
- **Excel export**: an `.xlsx` file with two right-to-left sheets:
  - `סיומים`: finish number, time since the first start, clock time.
  - `הזנקות`: group, offset from the first start, clock time.

## Commands

```
npm install
npm run dev      # development server
npm test         # unit and component tests
npm run lint     # oxlint
npm run build    # type check and production build
```

## Structure

```
src/
  App.tsx                     page composition
  features/
    groups/                   group list reducer, hook and editor components
    measurement/              measurement state, reducer, selectors, countdown and timer components
    export/                   workbook building and Excel download
  shared/                     storage, time formatting, device feedback, reusable hooks and buttons
  styles/app.css
docs/original-app-summary.md  summary of the Apps Script project this app is based on
```
