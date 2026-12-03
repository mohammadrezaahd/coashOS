# coachOS Mobile

Offline-first React Native application built with Expo, TypeScript and SQLite. This app is developed independently from the existing Next.js web runtime while preserving its course/program/workout concepts.

## Run locally

```bash
cd mobile
npm install
npx expo start
```

Android development build / export:

```bash
npx expo run:android
npx expo export --platform android
```

Type and domain checks:

```bash
npm run typecheck
npm test
```

## Current architecture

- Expo Router for native navigation.
- SQLite database (`coachos.db`) for courses, weekly schedules and workout logs.
- Repository interfaces isolate persistence from screens and domain logic.
- Course data is stored as versioned JSON snapshots alongside indexed columns.
- No API or remote account is required for the local workflow.
- The Android app blocks the INTERNET permission and Expo updates are disabled in this offline build.

## Product scope

- Build a course locally: metadata, duration, milestones, training days, sections, exercises and supersets.
- Configure exercise fields and multiple sets; reorder days, sections and blocks using native move controls.
- Assign programs to weekdays and browse a week at a time.
- Log actual reps, load, duration, rest, target metrics, completion, body weight, session duration and notes.
- Reopen a previous date to edit its workout log.
- Review training consistency and recorded performance.

## Data and future sync

The app does not depend on the web server or MongoDB. Screens use repositories rather than SQL directly, so a future sync layer can be added without coupling UI components to a backend. Schema changes must increment `app_meta.schema_version` and add a forward migration before release.

## Current verification

GitHub Actions runs TypeScript checks, domain unit tests and an Android Expo bundle export for changes under `mobile/`.
