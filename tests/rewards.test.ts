import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { finishWorkout, newLog, putProfile, putWorkout, startWorkout, viewOf, withUnits } from '../src/model.ts';
import { MILESTONES } from '../src/fun.ts';
import { blockCount, blockFill, wall } from '../src/rewards.ts';

test('trophy wall: figures, units and progress, in kg and lb', () => {
  let l = startWorkout(newLog('A'), undefined, Date.parse('2026-09-01T07:00:00'));
  const w = viewOf(l).active!;
  l = putWorkout(l, { ...w, exercises: [{ exerciseId: 'bench-press-bb', sets: [{ w: 100, r: 25 }] }] });
  l = finishWorkout(l, w.id, false, w.startedAt + 3600_000).log;
  const kg = wall(viewOf(l));
  const tile = (x: typeof kg, id: string) => x.tracks.flatMap((t) => t.tiles).find((t) => t.id === id)!;
  assert.equal(kg.total, MILESTONES.filter((m) => m.track !== 'goals').length);
  assert.equal(wall(viewOf(l), 3).total, MILESTONES.length, 'a weekly goal adds its trophies');
  assert.deepEqual([tile(kg, 'workouts-1').figure, tile(kg, 'workouts-1').unit, tile(kg, 'workouts-1').date], ['1', 'workout', '2026-09-01']);
  assert.deepEqual([tile(kg, 'tonnes-5').figure, tile(kg, 'tonnes-5').unit, tile(kg, 'tonnes-5').done], ['5', 'tonnes', 0.5]);
  assert.deepEqual([tile(kg, 'yoga-600').figure, tile(kg, 'yoga-600').unit], ['10', 'hours']);
  // Every locked one says how far along it is, not just the next: 1 of 500 workouts.
  assert.equal(tile(kg, 'workouts-500').done, 1 / 500);
  assert.equal(kg.next!.id, 'tonnes-5');
  const lb = wall(viewOf(withUnits(putProfile(l, l.profiles[0].id, {}), { weight: 'lb', length: 'in' })));
  assert.equal(tile(lb, 'tonnes-50').title, '110,000 lb lifted');
  assert.deepEqual([tile(lb, 'tonnes-1000').figure, tile(lb, 'tonnes-1000').unit], ['2.2', 'million lb']);
});

test('challenge blocks: one each when they can be counted, ten otherwise, and never past full', () => {
  assert.deepEqual([12, 30, 50, 180, 21.1].map(blockCount), [12, 30, 10, 10, 10]);
  assert.deepEqual([0, 1, 2].map((i) => blockFill(2, 3, i)), [1, 1, 0]);
  assert.equal(blockFill(12.5, 50, 2), 0.5);
  assert.equal(blockFill(99, 50, 9), 1);
  assert.equal(blockFill(0, 0, 0), 0);
});

test('slab: its text is 4.5:1 or better, light and dark', () => {
  const src = readFileSync('src/board.tsx', 'utf8');
  const hex = (name: string, key: string) => new RegExp(`const ${name}[^\\n]*${key}: '(#\\w+)'`).exec(src)![1];
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  for (const slab of ['slabLight', 'slabDark']) {
    for (const fg of [hex(slab, 'text'), hex(slab, 'muted'), '#16E29A', '#FF8A8D', '#F2B233']) {
      const ratio = (lum(fg) + 0.05) / (lum(hex(slab, 'bg')) + 0.05);
      assert.ok(ratio >= 4.5, `${slab}: ${fg} is ${ratio.toFixed(2)}:1`);
    }
  }
});
