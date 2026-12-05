# Online backup: implementation plan

Opt-in. Nobody who skips it sees any change in how the app works.

## Decisions (agreed 2026-12-05)

- **Backend:** Supabase. Sign-in with a 6-digit email code, and row-level security (RLS) so each user can only reach their own rows.
- **Photos are not uploaded.** They stay on the phone and in backup files people save themselves.
- **One email backs up the whole phone**, all profiles, as one backup.
- **No encryption on the phone.** Sign-in and RLS protect the data.
- **The server keeps only the latest backup** per user (each new one overwrites it), plus a history log (time, size).
- **Restore uses the latest backup only.**
- **Automatic:** at least one backup a day, the first time the app is opened or brought back each day. There's also a "Back up now" button.
- **Sign out** stops backups and keeps the server copy. **Delete online backup** removes the server copy and the log.
- **Privacy wording:** "Nothing is uploaded unless you turn on Online backup."

## How it fits the existing code

- `toBackupJSON(log, {})` in `src/backup.ts` already produces the full checked backup. Passing `{}` for images leaves photos out.
- Restore reuses `parseBackup` and `bringIn` from `src/backupActions.tsx`. It calls `replace({ log })` with **no `images`**, so `swap` in `src/store.tsx` keeps the photos already on the phone. The current data goes to Undo history first, as it does today.
- A successful online backup sets `settings.lastBackupAt`, so the weekly "back up" nudge (`needsBackupNudge` / `backupDue`) goes quiet on its own.
- `backupChoice` gains `'online'`. The setup card on Home offers "Online backup" next to "Save backup" and "Device only".

## No new dependency

Supabase has plain HTTP endpoints, so the app talks to them with `fetch` (about 80 lines) instead of adding `@supabase/supabase-js`, which is about 50 KB and would also need its own session storage setup:

| Step | Endpoint |
|---|---|
| Send the code | `POST /auth/v1/otp` `{ email, create_user: true }` |
| Check the code | `POST /auth/v1/verify` `{ email, token, type: 'email' }` returns access and refresh tokens |
| Renew sign-in | `POST /auth/v1/token?grant_type=refresh_token` |
| Back up | `POST /rest/v1/rpc/save_backup` `{ data }` |
| Restore | `GET /rest/v1/backups?select=data,updated_at` |
| History | `GET /rest/v1/backup_log?select=at,size&order=at.desc&limit=30` |
| Delete | `POST /rest/v1/rpc/delete_my_backup` |
| Sign out | `POST /auth/v1/logout` |

The project URL and the publishable (anon) key go in `src/cloud.ts` as constants. That key is public by design, and RLS is what protects the data.

## Server (`supabase/schema.sql`)

- `backups`: one row per user (`user_id` primary key, `data jsonb`, `size`, `updated_at`), with a size limit of 2 MB.
- `backup_log`: one row per successful backup, trimmed to the last 60 per user.
- RLS: a user can only `select` their own rows. All writes go through two `security definer` functions that use `auth.uid()`, so a user can't write another user's row even by editing requests.
- `save_backup(data)` replaces the backup, writes a log row and trims the log, all in one transaction.

## App changes

1. **`src/cloud.ts`** (new): the fetch calls above. The session (email, tokens, expiry) is stored in IndexedDB under its own key `uplift.cloud`, **not** in `Log`, so tokens never end up in backup files. The access token is renewed when it is near expiry, and a failed renewal counts as signed out.
2. **`src/model.ts`**: `backupChoice: 'file' | 'local' | 'online'`, plus a pure helper `onlineBackupDue(lastOnlineAt, now)`: true if there's no backup yet or the last one was on an earlier day (local time).
3. **`src/backup.ts`**: `parseBackup` accepts `backupChoice: 'online'`.
4. **Sign-in screen `src/app/online-backup.tsx`** (new route):
   - Step 1: email field, then "Send code".
   - Step 2: 6-digit field (`inputMode="numeric"`, `autoComplete="one-time-code"` so iOS offers the code from Mail), "Resend" after 60 seconds, and clear messages for a wrong or expired code.
   - After sign-in, if a backup exists online:
     - **Phone has no data yet:** offer "Restore my online backup".
     - **Phone has data:** ask "Restore my online backup" (current data goes to Undo) or "Keep this phone's data" (the next backup overwrites the online copy).
     - **No backup online:** back up now.
   - Shows the wording about what's uploaded (everything except photos) before the email is entered.
5. **Signed-in view, same route:** email, "Last backup: today 08:12", **Back up now**, **Restore latest backup**, **Backup history** (last 30 from `backup_log`, plus the last failed attempt from this phone if there was one), **Sign out**, **Delete online backup** (asks for confirmation; cannot be undone).
6. **Daily auto-backup** in `StoreProvider` (`src/store.tsx`): runs once the data is loaded, and again on `visibilitychange` to visible, because the home-screen app can stay open across days. If signed in and `onlineBackupDue`, back up quietly. It doesn't run while a workout is active (to avoid a big write mid-set) and runs once that workout ends. On failure it keeps a local `lastOnlineError` and shows a small banner on Home ("Online backup didn't run: no connection. Retry") once it has been more than a day.
7. **Settings (`src/app/settings.tsx`):** an "Online backup" row at the top of the Backup section ("Off", or "On · last backup today"). It opens the route above. Update the privacy text (lines ~100 and ~139).
8. **Home setup card (`src/app/(tabs)/index.tsx`):** add an "Online backup" button.
9. **CSP (`public/index.html`):** `connect-src 'self' https://<project>.supabase.co`. Without this the browser blocks every call.
10. **Service worker:** no change. It only caches the app shell, and Supabase calls go straight to the network.
11. **README + `src/whatsNew.ts` card + welcome copy:** "Nothing is uploaded unless you turn on Online backup."

## Edge cases

- **Offline:** the backup is skipped and retried on the next open or resume. Workouts are never blocked.
- **Code limits:** Supabase limits code requests (by default one per 60 seconds per email). The app shows the wait instead of a generic error.
- **Signed out elsewhere or token revoked:** the app treats it as signed out and shows "Sign in again to keep backing up".
- **Backup over 2 MB** (not possible without photos at today's sizes): the app shows an error and doesn't try again until tomorrow.
- **Two phones on one email:** last writer wins, which matches "latest only". The signed-in view says which day the online copy was last saved.

## Checks

- `tests/core.test.ts`: `onlineBackupDue` across midnight and with no backup yet; the payload from `toBackupJSON(log, {})` has no `images` and still passes `parseBackup`; `backupChoice: 'online'` survives a round trip.
- RLS check (manual, recorded in the PR): with user A's token, reading or writing user B's row returns nothing or an error.
- E2E in the browser pane against the real project: sign in with a code, back up, check the row in Supabase, clear site data, sign in, restore, data matches; delete and confirm both tables are empty for that user.
- `npm run check` passes.

## Out of scope (add when needed)

- Deleting the Supabase **account** itself, as opposed to the data. That needs a server function with the service key. "Delete online backup" removes all stored data, and the empty auth user can be removed by hand on request.
- Restoring an older backup, encryption, uploading photos.
