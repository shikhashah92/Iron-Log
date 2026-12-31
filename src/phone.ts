// The Android app's own native part (android/app/.../Phone.kt): the workout notification, and whatever is tapped or typed in
// a notification while this page is asleep. On the web nothing here does anything.
import { useEffect, useSyncExternalStore } from 'react';
import { App } from '@capacitor/app';
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { applySetTaps, livePlan, type LivePlan, type SetTap } from './livePlan';
import { viewOf } from './model';
import { isNative } from './pwa';
import { useStore } from './store';
import { followRest, setRestSink } from './timer';

interface Pulled { rev: number; taps: SetTap[]; restEndsAt: number }
interface PhonePlugin {
  pull(): Promise<Pulled>;
  forget(o: { at: number }): Promise<void>;
  live(o: { rev: number; plan?: LivePlan; restEndsAt: number; seen: boolean }): Promise<{ ok: boolean }>;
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
    store.update((l) => applySetTaps(l, p.taps));
    await store.saved();
    await Phone.forget({ at: p.taps[p.taps.length - 1].at });
  }
  if (p.rev === rev) return;
  rev = p.rev;
  restEndsAt = p.restEndsAt;
  followRest(restEndsAt);
}
async function pushLive() {
  for (let i = 0; i < 5; i++) {
    if (rev < 0) await takeIn();
    const log = store?.latest();
    if (!log || rev < 0) return;
    const plan = lockScreenOn() ? livePlan(log) : null;
    const { ok } = await Phone.live({ rev, ...(plan ? { plan } : {}), restEndsAt: plan ? restEndsAt : 0, seen: document.visibilityState === 'visible' });
    if (ok) return;
    await takeIn(); // a button was tapped meanwhile
  }
}

const OFF = 'uplift.lockScreenOff';
const subs = new Set<() => void>();
export const lockScreenOn = () => { try { return !localStorage.getItem(OFF); } catch { return true; } };
export function setLockScreen(on: boolean) {
  try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1'); } catch { /* stays as it is */ }
  subs.forEach((f) => f());
  next(pushLive);
}
export const useLockScreen = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, lockScreenOn);

/** Mounted once, at the root: keeps the phone and the log in step. */
export function usePhone() {
  const { log, latest, update, saved } = useStore();
  useEffect(() => {
    if (!isNative) return;
    store = { latest, update, saved };
    next(pushLive);
  }, [log, latest, update, saved]);
  useEffect(() => {
    if (!isNative) return;
    // The rest timer's end goes with the notification, which sounds its own alert; false: there's none to do that.
    setRestSink((at) => {
      restEndsAt = at;
      const l = store?.latest();
      if (!l || !lockScreenOn() || !viewOf(l).active) return false;
      next(pushLive);
      return true;
    });
    const look = () => next(takeIn);
    const subs = [Phone.addListener('acted', look), App.addListener('resume', look)];
    return () => { setRestSink(null); subs.forEach((s) => s.then((x) => x.remove())); };
  }, []);
}

/** Opened from a notification or an icon shortcut: `go` gets where to ("active"). */
export function useOpenedAt(go: (screen: string) => void) {
  useEffect(() => {
    if (!isNative) return;
    const open = (url?: string) => { if (url?.startsWith('uplift://')) go(url.slice(9)); };
    App.getLaunchUrl().then((u) => { if (!launched) { launched = true; open(u?.url); } }, () => {});
    const sub = App.addListener('appUrlOpen', (e) => { launched = true; open(e.url); });
    return () => { sub.then((s) => s.remove()); };
  }, [go]);
}
let launched = false; // the address the app was started with counts once
