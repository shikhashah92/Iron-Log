// Reminders in the Android app, worked out two weeks ahead from the log, and again after every change to it: that's how they
// know what you've done. Past two weeks without opening Uplift, they stop. Pure, so it's unit tested; the phone rings them (Reminders.kt).
import { weighInDue } from './body.ts';
import { addDays, dayKey, putWeighIn, viewOf, type Log, type WeightUnit } from './model.ts';

/** Which ones are on. Training and weigh-ins start when you pick their days; "Still training?" is on unless turned off. */
export interface RemindPrefs { train?: true; weigh?: true; stillOff?: true }
/** `weigh`: the weight can be typed right in it. `open`: the screen a tap goes to. */
export interface Reminder { at: number; title: string; text: string; open: 'home' | 'weigh-in'; weigh?: { unit: WeightUnit; profileId: string } }
/** A weight typed in a reminder (kg), saved by the phone when it happened. */
export interface WeighTap { at: number; kind: 'weigh'; profileId: string; weight: number }

const WEIGH_AT = '07:30', DAYS = 14;
const at = (day: string, time: string) => new Date(`${day}T${time}:00`).getTime();

/** At most one a day: when both are due on a training day, they share one at the training time. */
export function reminders(l: Log, on: RemindPrefs, now = Date.now()): Reminder[] {
  const v = viewOf(l), p = v.profile, today = dayKey(new Date(now)), out: Reminder[] = [];
  let weighIns = v.weighIns;
  for (let d = 0; d < DAYS; d++) {
    const day = addDays(today, d);
    const train = !!on.train && !!p.trainDays?.includes((new Date(`${day}T12:00:00`).getDay() + 6) % 7) && !v.workouts.some((w) => w.date === day);
    const weigh = !!on.weigh && weighInDue(weighIns, p.weighEvery ?? 'off', day);
    if (!train && !weigh) continue;
    const when = at(day, train ? p.trainTime ?? '07:00' : WEIGH_AT);
    if (when <= now) continue; // earlier today: a weigh-in still due comes round tomorrow
    // As if you weigh in when asked, so a weekly reminder nobody answers doesn't turn into a daily one.
    if (weigh) weighIns = [...weighIns, { id: '', profileId: p.id, date: day, weight: 0, at: when }];
    out.push({ at: when, open: train ? 'home' : 'weigh-in', title: train ? 'Training day' : 'Weigh-in due',
      text: train ? `Ready when you are.${weigh ? ' Your weigh-in is due too.' : ''}` : 'Before breakfast is best. Type it here, or open Uplift.',
      ...(weigh ? { weigh: { unit: v.unit, profileId: p.id } } : {}) });
  }
  return out;
}

const IDLE = 3_600_000;
/** "Still training?": an hour after the last change to a workout that's still going. */
export function stillTraining(l: Log, on: RemindPrefs): { at: number; name: string } | null {
  const w = viewOf(l).active;
  return w && !on.stillOff ? { at: w.updatedAt + IDLE, name: w.name } : null;
}

/** Weights typed in a reminder. The id comes from the tap, so one handed over twice is still one weigh-in. */
export const applyWeighTaps = (l: Log, taps: WeighTap[]): Log => taps.filter((t) => l.profiles.some((p) => p.id === t.profileId)).reduce((x, t) => {
  const w = { id: `b_tap${t.at}`, date: dayKey(new Date(t.at)), weight: Math.round(t.weight * 100) / 100, at: t.at };
  // Whoever it was asked of, even if someone else is using the app now.
  const mine = putWeighIn({ ...x, settings: { ...x.settings, currentProfileId: t.profileId } }, w);
  return { ...mine, settings: x.settings };
}, l);
