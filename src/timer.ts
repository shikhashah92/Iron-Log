// The rest timer between sets: one countdown shared by every screen.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { offerRestAlerts, seenRestAlert, setRestAlerts, sounds } from './restAlerts';
import { restPlan } from './restPlan';

let endsAt = 0; // 0: not running
let doneAt = 0; // when it reached zero (shown briefly as "go")
/** What's counting: "Rest", or a yoga hold's "Hold · round 2 of 4". Then the steps still to come, and what to do after the last. */
let label = 'Rest';
let queue: { secs: number; label: string }[] = [];
let total = 0; // the length of the step that's counting, for a progress bar
let onEnd: (() => void) | null = null;
/** Seconds left; 0 while showing "go"; null when hidden. Computed on each tick, so render never reads the clock. */
let left: number | null = null;
let handle: ReturnType<typeof setInterval> | null = null;
let ran = false; // this page has counted something down
const listeners = new Set<() => void>();

/** Tell the phone when each step ends (Android app), so it can say so while this page is asleep. */
const mirror = () => {
  const own = sink?.(label === 'Rest' ? endsAt : 0) && label === 'Rest';
  setRestAlerts(own ? [] : restPlan(endsAt, label, queue));
};
/** Who sounds a rest has changed: hand over the one that's running. */
export const handOver = () => { if (endsAt) mirror(); };
/** The workout notification (src/phone.ts): it takes a rest's end, and says whether it will sound the alert itself. */
let sink: ((endsAt: number) => boolean) | null = null;
export const setRestSink = (f: typeof sink) => { sink = f; };
/** The phone started or moved a rest while this page was asleep: count along. A timed hold is left alone. */
export function followRest(at: number) {
  const now = Date.now();
  if (at > now) {
    if (label !== 'Rest' || !endsAt) total = 0;
    ran = true;
    endsAt = at; label = 'Rest'; queue = []; onEnd = null; doneAt = 0;
    total = Math.max(total, Math.ceil((at - now) / 1000));
    handle ??= setInterval(tick, 250);
  } else if (label === 'Rest' && endsAt > now) endsAt = 0;
  tick();
}
/** Take a finished rest's alert down only once someone is looking: this page can run on for a while behind a locked screen. */
const seen = () => {
  if (endsAt || document.visibilityState !== 'visible') return;
  if (ran) mirror(); else seenRestAlert(); // just reopened: a countdown from before may still be going on the phone
};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', seen);

function tick() {
  const now = Date.now();
  // Steps that ended while this page slept: if the phone said so on time (Android app), carry on from there. If nobody
  // heard it, the next step starts now.
  while (endsAt && now >= endsAt) {
    try { navigator.vibrate?.([120, 60, 120]); } catch { /* not supported */ }
    const next = queue.shift();
    if (next) { endsAt = (sounds ? endsAt : now) + next.secs * 1000; label = next.label; total = next.secs; }
    else { endsAt = 0; doneAt = now; const f = onEnd; onEnd = null; f?.(); }
  }
  left = endsAt ? Math.ceil((endsAt - now) / 1000) : doneAt && now - doneAt < 4000 ? 0 : null;
  if (left === null && handle) { clearInterval(handle); handle = null; seen(); }
  listeners.forEach((f) => f());
}

export function startRest(secs: number) {
  if (secs > 0) startSteps([{ secs, label: 'Rest' }]);
}
/** Count down steps one after another (a vibration between each), then run `done`. */
export function startSteps(steps: { secs: number; label: string }[], done?: () => void) {
  const [first, ...more] = steps.filter((s) => s.secs > 0);
  if (!first) return;
  ran = true;
  endsAt = Date.now() + first.secs * 1000;
  label = first.label;
  total = first.secs;
  queue = more;
  onEnd = done ?? null;
  doneAt = 0;
  handle ??= setInterval(tick, 250);
  tick();
  mirror();
  offerRestAlerts().then((on) => { if (on) mirror(); }, () => {});
}
export function adjustRest(secs: number) {
  if (!endsAt) return;
  endsAt = Math.max(Date.now(), endsAt + secs * 1000);
  total = Math.max(1, total + secs);
  tick();
  mirror();
}
export function stopRest() {
  endsAt = 0;
  doneAt = 0;
  queue = [];
  onEnd = null;
  tick();
  mirror();
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useRest = () => useSyncExternalStore(subscribe, () => left);
export const useRestLabel = () => useSyncExternalStore(subscribe, () => label);
export const useRestTotal = () => useSyncExternalStore(subscribe, () => total);

/** The current time, updated every second while `on` (the live workout clock). */
export function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on]);
  return now;
}
