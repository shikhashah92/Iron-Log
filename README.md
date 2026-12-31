# Iron Log

A private training log: strength workouts with form cues and set-by-set logging, cardio, yoga and sports, body
weight with a trend and a target plan, templates, several people on one phone, and progress charts. It installs to your phone's home screen and works offline.

**Your data stays on your phone.** No account is needed, and nothing is uploaded unless you turn on **Online backup**
(or, in the Android app, the safety copy in your own Google backup).
Backups are files you save yourself, to Files, iCloud Drive, Google Drive or email, and they can be locked with a
passphrase (AES-256-GCM, encrypted on the phone). To move to a new phone, save a backup on the old one and restore it on the new one.

**Online backup (opt-in).** Sign in with your email and a 6-digit code; Uplift then backs up everything except photos
once a day when it's opened, to Supabase (`supabase/schema.sql`: row-level security, one latest backup per account plus
a history log). On a new phone, sign in with the same email to restore. Setup: `docs/supabase-setup.md`; the project URL
and publishable key go in `src/cloud.ts` and the URL in `connect-src` in `public/index.html`.

**Stack:** Expo + React Native Web + TypeScript. It's exported as a static web app and hosted on GitHub Pages at
`/Iron-Log/`. The architecture is the same as [Munshi](../expense-tracker): IndexedDB storage behind one serial
write queue, validated load and restore, undo history (the last 10 versions), and a service worker for offline use.

## Develop

```bash
npm ci
npx expo start --web     # dev server
npm run check            # the release gate: typecheck, lint, build, tests
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: `npm run check`, then publish `dist/` to GitHub Pages.
The workflow copies `index.html` to `404.html` so deep links work. **One-time setup:** repo **Settings → Pages →
Source: GitHub Actions**.

**Every user-facing change adds a card to `src/whatsNew.ts`** in the same PR (newest release first, one per date). It
feeds Settings → What’s new and the one-time Home card. `android: true` shows it only in the Android app.

If the repo is renamed, change `experiments.baseUrl` in `app.json` and the path check in `tests/core.test.ts`.

## Android app

`android/` is a [Capacitor](https://capacitorjs.com) app with the web build inside the APK. Native parts: rest alerts that sound with the
phone locked (`src/restAlerts.ts`), saving and sharing files (`src/io.ts`), and the back button (`src/app/_layout.tsx`).
The workout notification is our own Kotlin (`android/app/src/main/java/pro/getuplift/app/`): the page works out every set ahead
(`src/livePlan.ts`) and hands them over, so Done and +30s work with the page asleep or the app killed. Each tap is saved
natively first, then put in the log exactly once when the page runs (`src/phone.ts`); the log keeps the number of the last one it took.
Reminders are planned two weeks ahead from the log (`src/reminders.ts`) and rung by `Reminders.kt`; a weight typed in one goes
the same way as a tap. Notifications and the icon's shortcuts open the app at `uplift://<screen>` (`openAt` in `src/app/(tabs)/_layout.tsx`).
The app can't see the web app's log: `src/app/from-web.tsx` walks people through bringing it over.
Android's own backup may take one file only (`res/xml/data_extraction_rules.xml`), and it's written only if the person says yes: a
copy of the log without photos (`src/safetyCopy.ts`). Needs Java 21 and Android SDK platform 37.

```bash
npm run build:apk        # android/app/build/outputs/apk/debug/app-debug.apk
```

That's "Uplift Test" (`pro.getuplift.app.test`), signed with this computer's debug key: a separate app from the store's
`pro.getuplift.app`, with its own data. Never change the app id or Capacitor's hostname: people's logs belong to them.

## Install on iPhone

Open the site in **Safari**, tap **Share → Add to Home Screen**. Installing matters. Safari may clear a website's
storage after 7 days without a visit, but not for a home-screen app. Iron Log also reminds you weekly to save a backup.

## Moving from the old (Firebase) Iron Log

The old app is kept at `/Iron-Log/legacy/` only so people can move their data over:

1. The new app spots data left behind by the old one and offers **Bring my data over**. You can also reach it from Settings.
2. The old page signs you in with Google, reads every profile from Firestore, and leaves the data in this browser's
   IndexedDB (same origin). Then it opens the new app.
3. The new app validates the data, asks you to confirm, and imports it. Anything already on the phone goes to Undo history first.
4. The new app then offers to **delete the cloud copy**. The old page refuses to delete until the new app has the data.
   After deleting, it signs you out and clears its own local data.

Once everyone has moved, delete `public/legacy/` and the Firebase project (`iron-log-975eb`).

## Files

- `src/model.ts`: the data model and every change to it, as pure functions (workouts, planned and ticked sets)
- `src/workout.tsx`: the live workout's set table (shared with "Edit workout") and the start / finish flow
- `src/strong.ts`: import from a Strong CSV export
- `src/cloud.ts`: online backup (Supabase over fetch: email code sign-in, upload, restore, history)
- `src/body.ts`: weight trend (smoothed), the target plan (steady % per week), BMI, units, weigh-in reminders (.ics)
- `src/calories.ts`: calorie estimates (MET × kg × hours, Compendium of Physical Activities)
- `src/yoga.ts`: yoga asanas and pranayama (rounds × hold, or time), with how-to steps
- `public/reminders/`: the weigh-in reminders as calendar files (iPhone opens these straight into Calendar)
- `src/exercises.ts`: the built-in library (93 lifts, plus cardio and activities). Search aliases are adapted from
  [MoveKit](https://github.com/movekit-dev/exercise-database), **CC BY 4.0** (credit in Settings)
- `public/illustrations/`: 3-frame drawings for each built-in exercise, from
  [Workout Guide](https://github.com/bryllim/workout-guide) / Everkinetic, **CC BY-SA 4.0** (credit in `LICENSE.md` there
  and in Settings). Re-import with `node scripts/import-illustrations.mjs <workout-guide checkout>`.
- `src/backup.ts`: backup validation, CSV export, and conversion from the old app's data
- `src/store.tsx`: the IndexedDB write queue and undo snapshots
- `src/app/`: screens (expo-router)
- `public/sw.js`: the offline service worker
- `tests/`: `node --test`
