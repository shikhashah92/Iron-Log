// The workout notification (Android app): what it shows, worked out ahead so the phone can move through it while this page
// is asleep, and putting its Done taps into the log. Pure, so it's unit tested; src/live.ts talks to the phone.
import { currentSet, fmtSet, getEx, isTimed, putWorkout, restsAfter, setTitle, toggleDone, twoDb, viewOf, wt, type Exercise, type Log, type SetRow, type WeightUnit } from './model.ts';

/** One set still to do. `can`: Done may log it as shown (a set with no numbers yet needs the app). `rest`: seconds after it. */
export interface Step { i: number; j: number; exerciseId: string; title: string; text: string; can: boolean; rest: number }
export interface LivePlan { workoutId: string; name: string; steps: Step[] }
/** A Done tap, saved by the phone when it happened. `at` is unique and only ever goes up. */
export interface SetTap { at: number; kind: 'set'; workoutId: string; exerciseId: string; i: number; j: number }

const say = (s: SetRow, ex: Exercise, u: WeightUnit) => (!isTimed(ex) && ex.metric !== 'secs' && ex.weightType !== 'bodyweight' && s.w
  ? `${wt(s.w, u)} ${u}${twoDb(ex) ? ' each' : ''} × ${s.r}` : fmtSet(s, ex, u).replace('×', ' × '));

/** Every set left, in the order the workout screen would take them, as if each were ticked as shown. Null: nothing to show. */
export function livePlan(l: Log): LivePlan | null {
  const v = viewOf(l);
  let w = v.active;
  if (!w?.exercises.length) return null;
  const steps: Step[] = [], { id: workoutId, name } = w;
  for (let at = currentSet(w); at; at = currentSet(w)) {
    const { i, j } = at, e = w.exercises[i], ex = getEx(v, e.exerciseId);
    const next = toggleDone(w, i, j, ex.yoga === 'rounds');
    steps.push({ i, j, exerciseId: e.exerciseId, title: `${ex.name} · ${setTitle(e.sets, j)}`, text: next.ticked ? say(e.sets[j], ex, v.unit) : 'Open Uplift to enter this set',
      can: next.ticked, rest: next.ticked && !isTimed(ex) && restsAfter(w, i) ? l.settings.restSecs : 0 });
    if (!next.ticked) break; // what comes after depends on what's typed here
    w = next.workout;
  }
  return { workoutId, name, steps };
}

/**
 * Put Done taps into the log, each exactly once: the workout remembers the last one it took (`tap`), saved in the same
 * write as the set itself. So a tap handed over again, after a crash between saving and telling the phone, changes nothing.
 */
export function applySetTaps(l: Log, taps: SetTap[]): Log {
  for (const t of [...taps].sort((a, b) => a.at - b.at)) {
    const w = l.workouts.find((x) => x.id === t.workoutId && x.active);
    if (!w || (w.tap ?? 0) >= t.at) continue;
    const i = w.exercises[t.i]?.exerciseId === t.exerciseId ? t.i : w.exercises.findIndex((e) => e.exerciseId === t.exerciseId);
    const open = w.exercises[i]?.sets[t.j]?.done === false; // already ticked in the app: leave it, never untick
    const next = open ? toggleDone(w, i, t.j, getEx(viewOf(l), t.exerciseId).yoga === 'rounds').workout : w;
    l = putWorkout(l, { ...next, tap: t.at }, Math.max(w.updatedAt, t.at)); // changed when it was tapped, not when the app woke
  }
  return l;
}
