// What the charts draw (pure, unit tested): axis steps, what one session of a lift plots, and your best on it.
import { addDays, bestSet, fmtDur, getEx, historyOf, inUnit, num, shortDate, topLoad, twoDb, weekStart, wt, type Entry, type Exercise, type SetRow, type View } from './model.ts';

/** Round axis values (steps of 1, 2 or 5 × 10ⁿ) inside lo–hi, about `want` of them. */
export function niceTicks(lo: number, hi: number, want = 4): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / want, mag = 10 ** Math.floor(Math.log10(raw));
  const step = mag * ([1, 2, 5].find((m) => m * mag >= raw) ?? 10);
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(Math.round(i * step * 1e6) / 1e6);
  return out;
}

/** "This week", "Last week", "14 – 20 Dec", "28 Sep – 4 Oct", with the year when it isn't this one. `start` is a Monday. */
export function weekLabel(start: string, now: string): string {
  const cur = weekStart(now), end = addDays(start, 6);
  if (start === cur) return 'This week';
  if (start === addDays(cur, -7)) return 'Last week';
  const d = (x: string) => shortDate(x).replace(/^0/, '');
  return `${start.slice(5, 7) === end.slice(5, 7) ? Number(start.slice(8)) : d(start)} – ${d(end)}${end.slice(0, 4) !== now.slice(0, 4) ? ` ${end.slice(0, 4)}` : ''}`;
}

const working = (e: Entry): SetRow[] => e.sets.filter((s) => s.kind !== 'W');
const km = (e: Entry) => e.sets.reduce((t, s) => t + s.w, 0);
/** A bodyweight move never done with added or assisted weight: its load never changes, so reps (or seconds) are the progress. */
const repsOnly = (ex: Exercise, h: Entry[]) => !ex.kind && ex.weightType === 'bodyweight' && h.every((e) => working(e).every((s) => !s.w));

export interface Plot { points: { date: string; v: number }[]; unit: string; what: string }
/** One value per session, oldest first, in one unit: heaviest set for a lift, distance for a run, the longest hold for a pose. */
export function plotOf(v: View, id: string): Plot {
  const ex = getEx(v, id), h = historyOf(v, id), bw = v.bodyweight;
  const plot = (unit: string, what: string, f: (e: Entry) => number, of = h): Plot => ({ unit, what, points: of.map((e) => ({ date: e.date, v: f(e) })).filter((p) => p.v > 0) });
  const load = (e: Entry) => topLoad(e, ex, bw);
  // Never kilometres and minutes on one axis: with any distance logged, only the sessions that have one are drawn.
  if (ex.kind === 'cardio') return h.some((e) => km(e) > 0) ? plot('km', 'Distance per session (sessions without a distance aren’t drawn).', km) : plot('min', 'Minutes per session.', load);
  if (ex.kind === 'yoga' && ex.yoga === 'hold') return plot('s', 'Longest hold per session, in seconds.', load);
  if (ex.kind === 'yoga' && ex.yoga === 'rounds') return plot('rounds', 'Rounds per session.', load);
  if (ex.kind) return plot('min', 'Minutes per session.', load);
  if (repsOnly(ex, h)) return plot(ex.metric === 'secs' ? 's' : 'reps', ex.metric === 'secs' ? 'Longest hold per session, in seconds.' : 'Most reps in a set, per session.', (e) => Math.max(0, ...working(e).map((s) => s.r)));
  return plot(v.unit, 'Heaviest set per session.', (e) => inUnit(load(e), v.unit));
}

export interface Best { value: string; unit: string; date: string }
/** Your best ever on an exercise, as a big figure and the small print beside it ("82.5" and "kg × 6"). Null until something is logged. */
export function bestOf(v: View, id: string): Best | null {
  const ex = getEx(v, id), h = historyOf(v, id);
  if (ex.kind || repsOnly(ex, h)) {
    const { points, unit } = plotOf(v, id);
    if (!points.length) return null;
    const top = points.reduce((a, b) => (b.v > a.v ? b : a));
    return unit === 's' ? { value: fmtDur(top.v), unit: '', date: top.date } : { value: num(Math.round(top.v * 10) / 10), unit, date: top.date };
  }
  let best: { s: SetRow; date: string } | null = null;
  for (const e of h) {
    const s = bestSet(working(e));
    if (s && (!best || s.w > best.s.w || (s.w === best.s.w && s.r > best.s.r))) best = { s, date: e.date };
  }
  if (!best) return null;
  const { s, date } = best, reps = ex.metric === 'secs' ? fmtDur(s.r) : String(s.r);
  if (!s.w && ex.weightType !== 'bodyweight') return { value: reps, unit: ex.metric === 'secs' ? '' : 'reps', date };
  const sign = ex.weightType === 'bodyweight' ? (s.w > 0 ? '+' : s.w < 0 ? '−' : '±') : '';
  return { value: `${sign}${wt(Math.abs(s.w), v.unit)}`, unit: `${v.unit}${twoDb(ex) ? ' each' : ''} × ${reps}`, date };
}
