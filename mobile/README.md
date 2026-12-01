# CoachOS Android (offline-first)

This is the first native Android implementation track. It is intentionally isolated under `mobile/`; the existing web application and backend are not modified.

## Current implementation

- Expo + React Native + TypeScript.
- SQLite database stored in the app's private sandbox.
- Course → training days/programs → sections → exercise/superset blocks → exercises → sets.
- Weekly weekday-to-program assignment.
- Daily workout logs with planned vs actual repetitions, load, completion state, duration and notes.
- Per-exercise progress history with a compact local chart.
- No API client, authentication, server, or network dependency.

The original CoachOS domain shape is retained for the training hierarchy and extended only with local app concerns. Course and log payloads are persisted as JSON documents in indexed SQLite tables so new domain fields do not require destructive schema migrations.

## Run locally

```bash
cd mobile
npm install
npx expo start
```

For a native Android build:

```bash
npx expo run:android
```

## Important first-phase boundaries

- Single local trainee profile; no coach/trainee accounts or sync.
- The initial builder covers course/day/section/exercise/set editing and creation of two-exercise superset blocks. Advanced target-metric editing and drag-and-drop ordering are follow-up work.
- Data is device-local. Uninstalling the app removes its private database; export/import backup is a follow-up before production use.
- The first progress view plots logged external load. Metric-specific charts for RPE, distance, duration and step count are follow-up work.
- Android emulator/device build and runtime validation are still required.
