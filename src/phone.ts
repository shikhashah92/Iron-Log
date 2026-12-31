// The Android app's own native part (android/app/.../Phone.kt): the workout notification, and whatever is tapped or typed in
// a notification while this page is asleep. On the web nothing here does anything.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { App } from '@capacitor/app';
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { applySetTaps, livePlan, type LivePlan, type SetTap } from './livePlan';
import { viewOf } from './model';
import { isNative } from './pwa';
import { applyWeighTaps, reminders, stillTraining, type Reminder, type RemindPrefs, type WeighTap } from './reminders';
import { useStore } from './store';
import { followRest, handOver, setRestSink } from './timer';

interface Pulled { rev: number; taps: (SetTap | WeighTap)[]; restEndsAt: number }
interface PhonePlugin {
  pull(): Promise<Pulled>;
  forget(o: { at: number }): Promise<void>;
  sync(o: { rev: number; plan?: LivePlan; restEndsAt: number; seen: boolean; reminders: Reminder[]; still?: { at: number; name: string } }): Promise<{ ok: boolean }>;
  secure(): Promise<{ lock: boolean; copies: boolean }>;
  addListener(name: 'acted', f: () => void): Promise<PluginListenerHandle>;
}
const Phone = registerPlugin<PhonePlugin>('Phone');

let store: Pick<ReturnType<typeof useStore>, 'latest' | 'update' | 'saved'> | null = null;
let rev = -1; // the phone's version of things we've taken in (-1: none yet); it refuses ours while it's ahead
let restEndsAt = 0;
let work: Promise<unknown> = Promise.resolve();
/** One exchange at a time, in order. */
const next = (f: () => Promise<unknown>) => { work = work.then(f).catch((e) => console.warn('Phone', e)); };

/** Put what was tapped into the log; only once that's saved does the phone forget it. If saving fails, it keeps it. */
async function takeIn() {
  if (!store?.latest()) return; // no log yet (first run, or it wouldn't open): the taps wait
  const p = await Phone.pull();
  if (p.taps.length) {
    store.update((l) => applyWeighTaps(applySetTaps(l, p.taps.filter((t) => t.kind === 'set')), p.taps.filter((t) => t.kind === 'weigh')));
    await store.saved();
    await Phone.forget({ at: p.taps[p.taps.length - 1].at });
  }
  if (p.rev === rev) return;
  rev = p.rev;
  restEndsAt = p.restEndsAt;
  followRest(restEndsAt);
}
async function push() {
  for (let i = 0; i < 5; i++) {
    if (rev < 0) await takeIn();
    const log = store?.latest();
    if (!log || rev < 0) return;
    const plan = prefs.lockScreenOff ? null : livePlan(log), still = stillTraining(log, prefs);
    const { ok } = await Phone.sync({ rev, ...(plan ? { plan } : {}), restEndsAt: plan ? restEndsAt : 0, seen: document.visibilityState === 'visible',
      reminders: reminders(log, prefs), ...(still ? { still } : {}) });
    if (ok) return;
    await takeIn(); // a button was tapped meanwhile
  }
}

/** What's on, on this phone. Not in the log: another phone, or the website, has its own. */
export interface PhonePrefs extends RemindPrefs { lockScreenOff?: true; safety?: true; safetyAsked?: true }
const KEY = 'uplift.phone';
let prefs: PhonePrefs = {};
try { prefs = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* the usual */ }
const subs = new Set<() => void>();
export function setPhonePrefs(patch: { [K in keyof PhonePrefs]: true | undefined }) {
  prefs = { ...prefs, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* until the app closes */ }
  subs.forEach((f) => f());
  if ('lockScreenOff' in patch) handOver(); // a rest that's running: its alert moves to or from the notification
  next(push);
}
export const getPhonePrefs = () => prefs;
export const hasScreenLock = () => Phone.secure().then((r) => r.lock, () => true);
/** Android 8 can't encrypt its backup, so the safety copy is never taken there (res/xml/full_backup_content.xml). */
export const canCopy = () => Phone.secure().then((r) => r.copies, () => true);
export const usePhonePrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => prefs);

/** Mounted once, at the root: keeps the phone and the log in step. */
export function usePhone() {
  const { log, latest, update, saved } = useStore();
  useEffect(() => {
    if (!isNative) return;
    store = { latest, update, saved };
    next(push);
  }, [log, latest, update, saved]);
  useEffect(() => {
    if (!isNative) return;
    // The rest timer's end goes with the notification, which sounds its own alert; false: there's none to do that.
    setRestSink((at) => {
      restEndsAt = at;
      const l = store?.latest();
      if (!l || prefs.lockScreenOff || !viewOf(l).active) return false;
      next(push);
      return true;
    });
    const look = () => next(takeIn);
    // Phone locked with a number half typed: the box saves when it loses focus, so the notification and the log get it.
    const leave = () => { if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur(); };
    const subs = [Phone.addListener('acted', look), App.addListener('resume', look), App.addListener('pause', leave)];
    return () => { setRestSink(null); subs.forEach((s) => s.then((x) => x.remove())); };
  }, []);
}

/** Opened from a notification or an icon shortcut: `go` gets where to ("active"). */
export function useOpenedAt(go: (screen: string) => void) {
  const latest = useRef(go);
  useEffect(() => { latest.current = go; });
  useEffect(() => {
    if (!isNative) return;
    const open = (url?: string) => { if (url?.startsWith('uplift://')) latest.current(url.slice(9)); };
    App.getLaunchUrl().then((u) => { if (!launched) { launched = true; open(u?.url); } }, () => {});
    const sub = App.addListener('appUrlOpen', (e) => { launched = true; open(e.url); });
    return () => { sub.then((s) => s.remove()); };
  }, []);
}
let launched = false; // the address the app was started with counts once
