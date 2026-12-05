// Online backup (opt-in): Supabase over plain fetch, no SDK. Sign in with a 6-digit email code; one backup per account.
// Photos are never sent. The session lives under its own storage key, never in the Log, so it never lands in a backup file.
// Server side: supabase/schema.sql (row-level security; writes only through save_backup / delete_my_backup).
import { useSyncExternalStore } from 'react';
import * as storage from './storage';

/** Fill both from Supabase → Project Settings → API Keys. Public by design: RLS protects the data. Also add the URL to connect-src in public/index.html. */
export const SUPABASE_URL = 'https://gexadirjdovbpmxogtns.supabase.co';
const SUPABASE_KEY = 'sb_publishable_niE5ms3CbQ3UJFfN5gl28w_twAPiKbj';
export const cloudAvailable = Boolean(SUPABASE_URL && SUPABASE_KEY);

const KEY = 'cloud:v1';
export interface Cloud {
  email: string; access: string; refresh: string; expiresAt: number;
  /** Last successful backup from this phone, and the last failure (cleared on success). */
  lastAt?: number; lastError?: { at: number; message: string };
  /** Signed in, but the restore-or-keep choice isn't made yet: no automatic backup may run (it would overwrite the online copy). */
  setup?: true;
}
export interface Remote { text: string; at: number }
export interface LogRow { at: number; size: number }

// A tiny shared store so Settings, Home and the backup screen all show the same state.
let state: Cloud | null | undefined; // undefined = not loaded yet
const subs = new Set<() => void>();
const set = async (next: Cloud | null) => {
  state = next;
  subs.forEach((f) => f());
  if (next) await storage.setValue(KEY, next); else await storage.removeItem(KEY);
};
export const loadCloud = async () => {
  if (state === undefined) {
    state = (await storage.getValue<Cloud>(KEY).catch(() => null)) ?? null;
    if (state?.setup) { state = null; await storage.removeItem(KEY).catch(() => {}); } // left mid sign-in: sign in again
    subs.forEach((f) => f());
  }
  return state;
};
export function useCloud(): Cloud | null | undefined {
  return useSyncExternalStore((f) => { subs.add(f); loadCloud(); return () => subs.delete(f); }, () => state, () => undefined);
}

export class SignedOut extends Error {}
class HttpError extends Error { constructor(message: string, readonly status: number) { super(message); } }

async function call<T>(path: string, init: { method?: string; body?: string; token?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(SUPABASE_URL + path, {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${init.token ?? SUPABASE_KEY}`, 'Content-Type': 'application/json' },
      body: init.body,
    });
  } catch {
    throw new Error('No connection. Try again when you’re online.');
  }
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    if (res.status === 401 && init.token) {
      // The server no longer accepts this sign-in: stop here, or the daily backup would retry on every change.
      if (state?.access === init.token) await set(null);
      throw new SignedOut('Signed out. Sign in again to keep backing up.');
    }
    throw new HttpError(body?.msg ?? body?.message ?? body?.error_description ?? `Server error (${res.status}).`, res.status);
  }
  return body as T;
}

interface Tokens { access_token: string; refresh_token: string; expires_in: number }
const fromTokens = (email: string, t: Tokens, keep?: Cloud | null): Cloud => ({ ...keep, email, access: t.access_token, refresh: t.refresh_token, expiresAt: Date.now() + t.expires_in * 1000 });

export const sendCode = (email: string) => call('/auth/v1/otp', { body: JSON.stringify({ email, create_user: true }) });

export async function verifyCode(email: string, code: string) {
  const t = await call<Tokens>('/auth/v1/verify', { body: JSON.stringify({ email, token: code, type: 'email' }) });
  await set({ ...fromTokens(email, t), setup: true });
}
/** The sign-in screen has restored, kept or made the first backup: daily backups may run from now on. */
export async function finishSetup() { if (state) await set({ ...state, setup: undefined }); }

/** A valid access token, renewed if it's about to expire. A refused renewal means signed out. */
async function token(): Promise<string> {
  const s = await loadCloud();
  if (!s) throw new SignedOut('Not signed in.');
  if (s.expiresAt - 60_000 > Date.now()) return s.access;
  let t: Tokens;
  try {
    t = await call<Tokens>('/auth/v1/token?grant_type=refresh_token', { body: JSON.stringify({ refresh_token: s.refresh }) });
  } catch (e) {
    // Only a refusal means signed out. An outage, rate limit or lost connection keeps the sign-in for a later try.
    if (!(e instanceof HttpError && (e.status === 400 || e.status === 401))) throw e;
    if (state?.refresh === s.refresh) await set(null);
    throw new SignedOut('Signed out. Sign in again to keep backing up.');
  }
  // Signed out (or deleted) while this was on its way: don't sign back in.
  if (state?.refresh !== s.refresh) throw new SignedOut('Signed out.');
  await set(fromTokens(s.email, t, state));
  return t.access_token;
}

/** Upload a backup (toBackupJSON with no photos). Records success or failure on this phone. */
let inflight: Promise<number> | null = null;
export function uploadBackup(json: string): Promise<number> {
  // One at a time: a tap on Back up now while the daily one is running joins it instead of uploading twice.
  inflight ??= upload(json).finally(() => { inflight = null; });
  return inflight;
}
async function upload(json: string): Promise<number> {
  try {
    const at = await call<string>('/rest/v1/rpc/save_backup', { body: `{"data":${json}}`, token: await token() });
    const ms = Date.parse(at) || Date.now();
    if (state) await set({ ...state, lastAt: ms, lastError: undefined });
    return ms;
  } catch (e) {
    if (state && !(e instanceof SignedOut)) await set({ ...state, lastError: { at: Date.now(), message: (e as Error).message } });
    throw e;
  }
}

export async function latestBackup(): Promise<Remote | null> {
  const rows = await call<{ data: unknown; updated_at: string }[]>('/rest/v1/backups?select=data,updated_at', { token: await token() });
  return rows[0] ? { text: JSON.stringify(rows[0].data), at: Date.parse(rows[0].updated_at) } : null;
}

export async function backupHistory(): Promise<LogRow[]> {
  const rows = await call<{ at: string; size: number }[]>('/rest/v1/backup_log?select=at,size&order=at.desc&limit=30', { token: await token() });
  return rows.map((r) => ({ at: Date.parse(r.at), size: r.size }));
}

/** Delete the online backup and its history, and sign out. */
export async function deleteOnlineBackup() {
  const t = await token(), prev = state;
  // Sign out here first: while signed in, the daily backup would see "no backup yet" and upload again straight away.
  await set(null);
  if (inflight) await inflight.catch(() => {}); // an upload already on its way must land before the delete, not after
  try {
    await call('/rest/v1/rpc/delete_my_backup', { body: '{}', token: t });
  } catch (e) {
    await set(prev ?? null); // nothing was deleted: stay signed in
    throw e;
  }
  call('/auth/v1/logout?scope=local', { body: '{}', token: t }).catch(() => {});
}

/** Stop backing up on this phone. The online copy stays. */
export async function signOut() {
  const s = state;
  await set(null);
  if (s) call('/auth/v1/logout?scope=local', { body: '{}', token: s.access }).catch(() => {}); // best effort; the tokens are gone from here either way
}
