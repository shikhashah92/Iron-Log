// The trophy wall and challenge blocks, worked out from the log (no screens here, so tests/rewards.test.ts can read it).
import { MILESTONES, milestonesOf, progressLabel, type Milestone, type Track } from './fun.ts';
import type { View } from './model.ts';

export const TRACKS: [Track, string][] = [['workouts', 'Workouts'], ['bests', 'Personal bests'], ['goals', 'Weekly goal'], ['tonnes', 'Lifted'], ['km', 'Distance'], ['yoga', 'Yoga'], ['surya', 'Surya Namaskar']];

/** One tile: a big figure and its unit. Earned ones have a `date`; the others, how far along they are (0 to 1). */
export interface Tile extends Milestone { figure: string; unit: string; date?: string; done: number; label: string }

/** "50 workouts", "5 t", "11,000 lb" split into the figure and the unit under it. */
export function figureOf(m: Milestone, unit: View['unit']): { figure: string; unit: string } {
  if (m.track === 'yoga') return { figure: String(m.at / 60), unit: m.at === 60 ? 'hour' : 'hours' };
  const [figure, ...rest] = progressLabel({ ...m, progress: 0 }, unit).split(' of ')[1].split(' ');
  if (rest[0] === 't') return { figure, unit: figure === '1' ? 'tonne' : 'tonnes' };
  return { figure, unit: figure === '1' ? rest.join(' ').replace(/s$/, '') : rest.join(' ') };
}

/** Every milestone as a wall, track by track. Without a weekly goal, the weekly-goal ones are left out. */
export function wall(v: View, goal = 0) {
  const { earned, upcoming } = milestonesOf(v, goal);
  const tracks = TRACKS.filter(([t]) => goal || t !== 'goals').map(([track, label]) => {
    // Everything still locked on a track counts the same total, which the next one carries.
    const total = upcoming.find((u) => u.track === track)?.progress ?? 0;
    const tiles = MILESTONES.filter((m) => m.track === track).map((m): Tile => {
      const f = figureOf(m, v.unit), got = earned.find((e) => e.id === m.id);
      if (got) return { ...got, ...f, done: 1, label: '' };
      return { ...m, ...f, title: track === 'tonnes' && v.unit === 'lb' ? `${f.figure} ${f.unit} lifted` : m.title,
        done: Math.min(1, total / m.at), label: progressLabel({ ...m, progress: total }, v.unit) };
    });
    return { track, label, tiles, got: tiles.filter((t) => t.date).length };
  });
  const all = tracks.flatMap((t) => t.tiles);
  return {
    tracks, total: all.length, got: all.filter((t) => t.date).length,
    /** The one earned last, and the locked one you're closest to. */
    latest: earned.at(-1)?.id,
    next: all.filter((t) => !t.date).sort((a, b) => b.done - a.done)[0] as Tile | undefined,
  };
}

/** How many blocks a target is drawn as: one each when they can be counted (12 workouts), else ten (50 km). */
export const blockCount = (target: number) => (Number.isInteger(target) && target > 0 && target <= 31 ? target : 10);
/** How full block `i` is, 0 to 1. */
export const blockFill = (done: number, target: number, i: number) =>
  Math.max(0, Math.min(1, (target > 0 ? done / target : 0) * blockCount(target) - i));
