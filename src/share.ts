// A finished workout as a picture to post (Instagram / WhatsApp stories: 1080 × 1920), drawn on a canvas on the phone.
// Nothing is uploaded: the image goes straight to the share sheet, with a line of text that links to the site.
import { bestSet, fmtDur, fmtKg, fmtSet, fmtVolume, getEx, isTimed, longDate, num, plural, recordLabel, recordsOf, workoutStats, type View, type Workout } from './model';
import { workoutCalories } from './calories';
import { monthName, newMilestones, type Wrapped } from './fun';
import { saveFile } from './io';

export const SITE_URL = 'https://getuplift.pro';
const W = 1080, H = 1920, PAD = 88;
const INK = '#1D2125', LINE = '#3A4046', MINT = '#16E29A', TEXT = '#F7F7F5', MUTED = '#9AA0A6';
const FONT = '"Archivo", system-ui, sans-serif';

/** The caption that goes with the picture (WhatsApp keeps it; Instagram drops text, so the picture carries the link too). */
export function shareText(v: View, w: Workout): string {
  const n = recordsOf(v, w).length;
  const ms = newMilestones(v, w, v.profile.weeklyGoal ?? 0)[0];
  return `${w.name} done 💪${n ? ` ${plural(n, 'new personal best')}!` : ''}${ms ? ` ${ms.title} 🏅` : ''}\nLogged with Uplift, a free workout log that keeps everything on your phone: ${SITE_URL}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(next).width <= max || !cur) cur = next;
    else { out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = `${out[lines - 1].replace(/\s+\S*$/, '')}…`; }
  return out;
}
/** Shrink text to fit a width (a long exercise name on one line). */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

const SLAB = '#0F1214';
/** Small capitals with wide tracking, as the app's labels. */
function caps(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size = 30) {
  ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = color; ctx.letterSpacing = `${size * 0.1}px`;
  ctx.fillText(text.toUpperCase(), x, y); ctx.letterSpacing = '0px';
}
/** A heavy figure or headline, tightened as in the app. */
function heavy(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.font = `900 ${size}px ${FONT}`; ctx.fillStyle = color; ctx.letterSpacing = `${-0.04 * size}px`;
}
const plain = (ctx: CanvasRenderingContext2D, weight: number, size: number, color: string) => { ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.letterSpacing = '0px'; };
const rule = (ctx: CanvasRenderingContext2D, y: number, color = LINE, width = 2) => { ctx.fillStyle = color; ctx.fillRect(PAD, y, W - PAD * 2, width); };

/** The canvas with the slab over the top `slabH` pixels, the wordmark and a mint label. */
async function start(label: string, slabH: number) {
  await Promise.all(['500', '700', '800', '900'].map((wt) => document.fonts?.load(`${wt} 48px Archivo`).catch(() => null)));
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = SLAB; ctx.fillRect(0, 0, W, slabH);
  ctx.textBaseline = 'alphabetic';
  try { const mark = await loadImage('brand/mark-reversed.svg'); ctx.drawImage(mark, PAD - 8, 78, 104, 104); } catch { /* the wordmark alone will do */ }
  heavy(ctx, 68, TEXT); ctx.fillText('up', PAD + 112, 150);
  ctx.fillStyle = MINT; ctx.fillText('lift', PAD + 112 + ctx.measureText('up').width, 150);
  caps(ctx, label, PAD, 300, MINT, 34);
  return { canvas, ctx };
}
/** Figures side by side with rules between, as on the app's slab. Returns the y under them. */
function figures(ctx: CanvasRenderingContext2D, y: number, items: [string, string][]) {
  const cw = (W - PAD * 2) / items.length;
  items.forEach(([k, val], i) => {
    const x = PAD + i * cw + (i ? 36 : 0);
    if (i) { ctx.fillStyle = LINE; ctx.fillRect(PAD + i * cw, y, 2, 150); }
    let size = 84; // shrink a long one ("1h 12m") rather than cut it
    do heavy(ctx, size, TEXT); while (ctx.measureText(val).width > cw - 56 && (size -= 4) > 40);
    ctx.fillText(val, x, y + 84);
    caps(ctx, k, x, y + 136, MUTED, 28);
  });
  return y + 150;
}
/** Where to get it: the one mint button. */
function footer(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = MINT; roundRect(ctx, PAD, H - 220, W - PAD * 2, 130, 36); ctx.fill();
  ctx.textAlign = 'center'; caps(ctx, 'Track yours free · getuplift.pro', W / 2, H - 142, INK, 34); ctx.textAlign = 'left';
}
const png = (canvas: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('Could not make the picture'))), 'image/png'));

export async function drawWorkout(v: View, w: Workout): Promise<Blob> {
  const recs = recordsOf(v, w);
  const byEx = [...new Set(recs.map((r) => r.exerciseId))].slice(0, 3);
  // Measure the headline first: the slab ends under the figures (and the personal bests, which sit on it in mint).
  const probe = document.createElement('canvas').getContext('2d')!;
  heavy(probe, 150, TEXT);
  const title = wrap(probe, w.name.toUpperCase(), W - PAD * 2, 2);
  const bestH = recs.length ? 112 + byEx.length * 108 : 0;
  const slabH = 330 + title.length * 150 + 70 + 40 + 150 + (bestH ? 50 + bestH : 0) + 56;
  const { canvas, ctx } = await start('Workout complete', slabH);

  let y = 330;
  heavy(ctx, 150, TEXT);
  for (const line of title) { y += 150; ctx.fillText(line, PAD - 6, y - 20); }
  plain(ctx, 500, 40, MUTED); ctx.fillText(longDate(w.date), PAD, y + 40);
  y += 110;

  const mins = w.endedAt ? Math.max(1, Math.round((w.endedAt - w.startedAt) / 60_000)) : 0;
  const { sets, volume } = workoutStats(v, w);
  const kcal = workoutCalories(v, w);
  y = figures(ctx, y, [['Time', mins ? fmtDur(mins * 60) : '–'], volume ? ['Volume', fmtVolume(volume, v.unit)] : ['Sets', String(sets)],
    kcal ? ['Calories', `≈${kcal}`] : ['Exercises', String(w.exercises.length)]]);

  // Personal bests: the gain, so it is the mint block. Graphite on mint, never white.
  if (recs.length) {
    y += 50;
    ctx.fillStyle = MINT; roundRect(ctx, PAD, y, W - PAD * 2, bestH, 36); ctx.fill();
    caps(ctx, `★  ${recs.length === 1 ? 'New personal best' : `${recs.length} new personal bests`}`, PAD + 44, y + 78, INK, 32);
    byEx.forEach((id, i) => {
      const yy = y + 104 + i * 108;
      heavy(ctx, 50, INK); ctx.fillText(fit(ctx, getEx(v, id).name, W - PAD * 2 - 88), PAD + 44, yy + 44);
      plain(ctx, 600, 32, INK); ctx.fillText(fit(ctx, recs.filter((r) => r.exerciseId === id).map((r) => recordLabel(r, v.unit)).join(' · '), W - PAD * 2 - 88), PAD + 44, yy + 86);
    });
  }
  y = slabH + 64;

  // Milestones this workout reached ("100 workouts", "5 tonnes lifted: about an elephant").
  for (const ms of newMilestones(v, w, v.profile.weeklyGoal ?? 0).slice(0, 2)) {
    ctx.fillStyle = TEXT; roundRect(ctx, PAD, y - 44, 84, 84, 20); ctx.fill();
    heavy(ctx, 44, INK); ctx.textAlign = 'center'; ctx.fillText('★', PAD + 42, y + 14); ctx.textAlign = 'left';
    heavy(ctx, 44, TEXT); ctx.fillText(fit(ctx, ms.title, W - PAD * 2 - 116), PAD + 112, y - 4);
    plain(ctx, 500, 30, MUTED); ctx.fillText(fit(ctx, ms.detail, W - PAD * 2 - 116), PAD + 112, y + 36);
    y += 124;
  }

  // What was done: each exercise with its best set, as flat rows under a rule.
  caps(ctx, 'Workout', PAD, y + 10, TEXT); y += 34;
  rule(ctx, y, TEXT, 4);
  const room = Math.floor((H - 250 - y) / 92), roomAndMore = Math.floor((H - 250 - 74 - y) / 92); // the last leaves space for "+ 5 more"
  const list = w.exercises.slice(0, Math.max(1, w.exercises.length > room ? roomAndMore : room));
  list.forEach((e, i) => {
    const ex = getEx(v, e.exerciseId);
    const best = isTimed(ex) ? e.sets[0] : bestSet(e.sets.filter((s) => s.kind !== 'W').length ? e.sets.filter((s) => s.kind !== 'W') : e.sets);
    if (i) rule(ctx, y);
    y += 92;
    const right = best ? fmtSet(best, ex, v.unit) : '';
    heavy(ctx, 40, TEXT); const rw = ctx.measureText(right).width;
    ctx.textAlign = 'right'; ctx.fillText(right, W - PAD, y - 30); ctx.textAlign = 'left';
    plain(ctx, 700, 38, TEXT); ctx.fillText(fit(ctx, isTimed(ex) ? ex.name : `${e.sets.length} × ${ex.name}`, W - PAD * 2 - rw - 40), PAD, y - 30);
  });
  if (list.length < w.exercises.length) { rule(ctx, y); plain(ctx, 500, 34, MUTED); ctx.fillText(`+ ${plural(w.exercises.length - list.length, 'more exercise')}`, PAD, y + 58); }

  footer(ctx);
  return png(canvas);
}

/** Make the picture and open the share sheet (a download on a computer). */
export async function shareWorkout(v: View, w: Workout, ready?: Blob): Promise<boolean> {
  // `ready`: drawn in advance, so the share sheet opens straight from the tap (iPhone refuses it after a long wait).
  const blob = ready ?? await drawWorkout(v, w);
  const name = `uplift-${w.date}-${w.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workout'}.png`;
  return saveFile(name, blob, 'image/png', shareText(v, w));
}

/** A month as a story picture: the count as the headline, the figures, your most-done exercise and heaviest lift. */
export async function drawWrapped(v: View, r: Wrapped): Promise<Blob> {
  const slabH = 1010;
  const { canvas, ctx } = await start(`${monthName(r.month)}, wrapped`, slabH);
  let y = 690;
  heavy(ctx, 400, TEXT); ctx.fillText(String(r.workouts), PAD - 16, y);
  const wW = ctx.measureText(String(r.workouts)).width;
  heavy(ctx, 64, TEXT); ctx.fillText(r.workouts === 1 ? 'workout' : 'workouts', PAD + wW + 20, y - 76);
  plain(ctx, 500, 42, MUTED); ctx.fillText(`on ${plural(r.days, 'day')}`, PAD + wW + 20, y - 18);
  figures(ctx, y + 100, [['Time', !r.minutes ? '–' : r.minutes >= 60 ? `${Math.round(r.minutes / 60)} h` : `${r.minutes} min`],
    r.volume ? ['Lifted', fmtVolume(r.volume, v.unit)] : r.km ? ['Distance', `${num(r.km)} km`] : ['Yoga', `${r.yoga} min`],
    ['Bests', String(r.bests)]]);
  y = slabH + 30;
  const line = (label: string, value: string, fig = '', size = 52) => {
    caps(ctx, label, PAD, y + 50, MUTED, 28);
    heavy(ctx, size, TEXT); const fw = fig ? ctx.measureText(fig).width + 40 : 0;
    if (fig) { ctx.textAlign = 'right'; ctx.fillText(fig, W - PAD, y + 116); ctx.textAlign = 'left'; }
    ctx.fillText(fit(ctx, value, W - PAD * 2 - fw), PAD, y + 116);
    y += 156; rule(ctx, y);
  };
  if (r.top) line('Most done', getEx(v, r.top.exerciseId).name, plural(r.top.sets, 'set'));
  if (r.heaviest) line('Heaviest lift', getEx(v, r.heaviest.exerciseId).name, fmtKg(r.heaviest.kg, v.unit));
  line('Best week', `Week of ${longDate(r.bestWeek.start).replace(/^\w+,? /, '')}`, plural(r.bestWeek.workouts, 'workout'));
  if (r.milestones.length) line('Milestones', r.milestones.slice(0, 2).map((m) => m.title).join(' · '), '', 42);
  footer(ctx);
  return png(canvas);
}
export const wrappedText = (r: Wrapped) =>
  `My ${monthName(r.month)} on Uplift: ${plural(r.workouts, 'workout')}${r.bests ? `, ${plural(r.bests, 'personal best')}` : ''} 💪\nA free workout log that keeps everything on your phone: ${SITE_URL}`;
export async function shareWrapped(v: View, r: Wrapped, ready?: Blob) {
  return saveFile(`uplift-${r.month}-wrapped.png`, ready ?? await drawWrapped(v, r), 'image/png', wrappedText(r));
}
