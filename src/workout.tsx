// The workout itself: the set table shared by the live workout and "Edit workout", and the start / finish flow.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  addSetTo, addWarmups, elapsed, fmtDur, lastNote, leaveSuperset, pace, restsAfter, setNote, supersetWithNext, warmupsFor, delSetFrom, differsFromTemplate, duration, finishWorkout, fmtSet, getEx, INTENSITIES, isForgotten, isTimed, lastEntry, moveExercise, num, plural, putSetBack, putTemplate,
  putWorkout, removeExercise, repeatWorkout, swapAlt, setKind, setLabels, setRpe, setTime, setValue, startWorkout, templateFrom, today, toggleDone, inUnit, isEmptySet, twoDb,
  type Log, type SetRow, type WeightUnit, type Workout,
} from './model';
import { useLog, useTheme } from './store';
import { applySuggestion, suggestFor, usesSuggestion } from './fun';
import { startRest, startSteps } from './timer';
import { ask, choose, confirm, menu, notify } from './io';
import { ExArt, openExercise } from './components';
import { Button, selectAll, T } from './ui';
import { sans, radius, space } from './theme';

/** Apply a change to one workout, always to its latest stored version. */
export function useEditWorkout(id: string) {
  const { update } = useLog();
  return (fn: (w: Workout) => Workout) => update((l) => {
    const cur = l.workouts.find((w) => w.id === id);
    const next = cur && fn(cur);
    return next && next !== cur ? putWorkout(l, next) : l;
  });
}

/** Start (from a template, or empty), or pick up the workout already in progress. */
export function useWorkoutFlow() {
  const { log, v, update } = useLog();

  /** `replace`: open the workout in place of the current screen (e.g. a template's preview), not on top of it. `again`: repeat this one from History. */
  async function start(templateId?: string, replace = false, again?: Workout) {
    const go = () => (replace ? router.replace('/active') : router.push('/active'));
    const cur = v.active;
    if (cur) {
      const resume = await choose('A workout is in progress',
        `“${cur.name}” is still going (${duration(elapsed(cur))}). Pick it up, or finish it and start the new one?`,
        'Resume it', 'Finish it, start new');
      if (resume) return go();
      if (!(await finish(cur))) return;
    }
    update((l) => (again ? repeatWorkout(l, again) : startWorkout(l, templateId)));
    go();
  }

  /**
   * Finish: what to do with unticked sets, then (for a template workout that changed) whether to update the template.
   * Resolves to the finished workout's id, 'discarded' if nothing was logged and it was thrown away, or null if you
   * backed out (the workout is still going).
   */
  async function finish(w: Workout): Promise<string | 'discarded' | null> {
    // Empty unticked sets are dropped either way, so only ask about ones with numbers in them.
    const open = w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done === false && !isEmptySet(v, e.exerciseId, s)).length, 0);
    let markDone = false;
    if (open) markDone = await choose(`${plural(open, 'set')} not ticked`, 'Log them as they’re shown, or leave them out?', 'Mark all done', 'Discard unfinished');
    // Forgot to close it: end at the last change, not hours later.
    const idle = Date.now() - w.updatedAt > 3_600_000;
    const end = idle && await choose('When did you finish?', 'Nothing has changed in this workout for over an hour.',
      `At ${new Date(w.updatedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`, 'Just now') ? w.updatedAt : Date.now();
    const preview = finishWorkout(log, w.id, markDone, end).workout;
    if (!preview) {
      if (!(await confirm('Nothing was logged', 'No sets are ticked, so there’s nothing to save. Discard this workout?', 'Discard', true))) return null;
      update((l) => finishWorkout(l, w.id, false, end).log);
      return 'discarded';
    }
    const t = preview.templateId ? v.templates.find((x) => x.id === preview.templateId) : undefined;
    // Judged on the workout as you laid it out, so sets left empty and dropped don't count as a change.
    const updateTemplate = !!t && differsFromTemplate(w)
      && await choose(`Save changes to “${t.name}”?`, 'You added or removed exercises or sets. Use this layout next time?', 'Save to template', 'Keep as is');
    update((l: Log) => {
      const done = finishWorkout(l, w.id, markDone, end);
      return updateTemplate && t && done.workout ? putTemplate(done.log, { ...t, exercises: templateFrom(done.workout) }) : done.log;
    });
    return preview.id;
  }

  async function cancel(w: Workout) {
    if (!(await confirm('Cancel workout?', 'Everything in this workout will be thrown away.', 'Cancel workout', true))) return false;
    update((l) => ({ ...l, workouts: l.workouts.filter((x) => x.id !== w.id) }));
    return true;
  }

  return { start, finish, cancel };
}

/**
 * The set to do next: the first unticked one, in order. In a superset, the partner that is a round behind comes first, so
 * its exercises alternate. Null when every set is ticked.
 */
export function currentSet(w: Workout): { i: number; j: number } | null {
  const open = w.exercises.map((e) => e.sets.findIndex((x) => x.done === false));
  let i = open.findIndex((j) => j >= 0);
  if (i < 0) return null;
  const g = w.exercises[i].group;
  if (g !== undefined) for (let k = i + 1; w.exercises[k]?.group === g; k++) if (open[k] >= 0 && open[k] < open[i]) i = k;
  return { i, j: open[i] };
}

/** Tick or untick a set, from its row. A ticked lifting set starts the rest timer. */
export function useTick(workout: Workout) {
  const { v, log } = useLog();
  const edit = useEditWorkout(workout.id);
  return (i: number, j: number) => {
    const ex = getEx(v, workout.exercises[i].exerciseId), roundsCount = ex.yoga === 'rounds'; // Surya Namaskar: rounds alone can be ticked
    // Decide from the saved set, not this render's copy: a number typed a moment ago may have only just been saved.
    let outcome: 'ticked' | 'unticked' | 'empty' = 'empty';
    edit((w) => {
      const r = toggleDone(w, i, j, roundsCount);
      outcome = r.ticked ? 'ticked' : r.workout === w ? 'empty' : 'unticked';
      return r.workout;
    });
    if (outcome === 'empty') return notify(`Enter ${roundsCount ? 'the rounds' : ex.yoga === 'hold' ? 'how long you held it' : isTimed(ex) ? 'the time' : ex.metric === 'secs' ? 'secs' : 'reps'} first`);
    // Ticked a lifting set (not a run or class): rest starts, unless the next exercise of a superset comes first.
    if (outcome === 'ticked' && !isTimed(ex) && restsAfter(workout, i)) startRest(log.settings.restSecs);
  };
}

const prevText = (s: SetRow | undefined, ex: ReturnType<typeof getEx>, u: WeightUnit) => (s ? fmtSet(s, ex, u).replace('×', ' × ') : '—');

/**
 * Every exercise of a workout as a table: Set · Previous · kg · Reps · ✓. `live`: sets can be ticked, and each
 * finished exercise folds to a line (tap to open).
 */
export function WorkoutEditor({ workout, live }: { workout: Workout; live: boolean }) {
  const { v } = useLog();
  const { c } = useTheme();
  const edit = useEditWorkout(workout.id);
  const [opened, setOpened] = useState<number[]>([]); // folded exercises tapped open
  const finished = (e?: Workout['exercises'][number]) => !!e && e.sets.length > 0 && e.sets.every((x) => x.done !== false);
  // Unfinished again (a set added or unticked): forget it was tapped open, so completing it folds it.
  if (opened.some((i) => !finished(workout.exercises[i]))) setOpened(opened.filter((i) => finished(workout.exercises[i])));
  const cur = live ? currentSet(workout) : null;
  // The set just swiped out, for a few seconds. Kept here, not in its table: that folds away if every set left is ticked.
  const [gone, setGone] = useState<{ i: number; exerciseId: string; j: number; set: SetRow; label: string } | null>(null);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 6000);
    return () => clearTimeout(t);
  }, [gone]);
  const lift = (id: string) => { const x = getEx(v, id); return !isTimed(x) && x.metric !== 'secs' && x.weightType !== 'bodyweight'; };
  const anyNew = live && workout.exercises.some((e) => lift(e.exerciseId) && !lastEntry(v, e.exerciseId, workout.id));
  return (
    <>
      {anyNew && (
        <View style={{ flexDirection: 'row', gap: space.sm, backgroundColor: c.accentSoft, borderRadius: radius.md, padding: space.md, marginBottom: space.md }}>
          <Ionicons name="bulb-outline" size={18} color={c.accent} />
          <T v="small" style={{ flex: 1, color: c.text }}>First time on a lift? Pick a weight you could lift about 12 times. Uplift fills it in next time.</T>
        </View>
      )}
      {workout.exercises.map((e, i) => {
        const ex = getEx(v, e.exerciseId);
        const prev = lastEntry(v, e.exerciseId, workout.id);
        const earlierNote = e.note ? undefined : lastNote(v, e.exerciseId, workout.id);
        const inSuperset = e.group !== undefined && (workout.exercises[i - 1]?.group === e.group || workout.exercises[i + 1]?.group === e.group);
        const firstOfSuperset = inSuperset && workout.exercises[i - 1]?.group !== e.group;
        const lifting = !isTimed(ex) && ex.metric !== 'secs' && ex.weightType !== 'bodyweight';
        // The working weight: the heaviest working set, typed or last time's hint.
        const top = Math.max(0, ...e.sets.filter((x) => x.kind !== 'W').map((x) => x.w));
        const note = async () => { const t = await ask(`Note on ${ex.name}`, e.note ?? ''); if (t !== null) edit((w) => setNote(w, i, t)); };
        // An either-or slot from the template: the other option, one tap away.
        const alt = e.alt && !workout.exercises.some((x) => x.exerciseId === e.alt) ? getEx(v, e.alt) : undefined;
        const swap = () => edit((w) => swapAlt(w, v, i, !live));
        async function actions() {
          const opts: [string, () => void | Promise<void>, boolean?][] = [
            ...(alt ? [[`Swap to ${alt.name}`, swap] as [string, () => void]] : []),
            [e.note ? 'Edit note' : 'Add a note', note],
            ...(e.note ? [['Remove note', () => edit((w) => setNote(w, i, ''))] as [string, () => void]] : []),
            ...(lifting ? [['Add warm-up sets', () => {
              const sets = warmupsFor(ex, top, v.unit);
              if (!sets.length) return notify('Enter your working weight first', 'Warm-ups build up to the heaviest set, so Uplift needs to know it.');
              edit((w) => addWarmups(w, i, sets));
            }] as [string, () => void]] : []),
            ...(ex.weightType === 'barbell' ? [['Plate calculator', () => { router.push({ pathname: '/plates', params: top ? { kg: String(top) } : {} }); }] as [string, () => void]] : []),
            ...(i < workout.exercises.length - 1 && !(e.group !== undefined && workout.exercises[i + 1].group === e.group)
              ? [['Superset with next exercise', () => edit((w) => supersetWithNext(w, i))] as [string, () => void]] : []),
            ...(inSuperset ? [['Take out of superset', () => edit((w) => leaveSuperset(w, i))] as [string, () => void]] : []),
            ['Replace exercise', () => { router.push({ pathname: '/picker', params: { workout: workout.id, replace: String(i) } }); }],
            ...(i > 0 ? [['Move up', () => edit((w) => moveExercise(w, i, i - 1))] as [string, () => void]] : []),
            ...(i < workout.exercises.length - 1 ? [['Move down', () => edit((w) => moveExercise(w, i, i + 1))] as [string, () => void]] : []),
            ...(workout.exercises.length > 1 ? [['Reorder exercises', () => { router.push({ pathname: '/reorder', params: { workout: workout.id } }); }] as [string, () => void]] : []),
            ['Remove exercise', async () => {
              if (await confirm(`Remove ${ex.name}?`, e.sets.length ? `Its ${plural(e.sets.length, 'set')} in this workout go too.` : '', 'Remove', true)) edit((w) => removeExercise(w, i));
            }, true],
          ];
          const pick = await menu(ex.name, opts.map(([label, , destructive]) => ({ label, destructive })));
          if (pick !== null) await opts[pick][1]();
        }
        // Mid-workout, holding an exercise's name opens the list to drag into a new order.
        const reorder = live && workout.exercises.length > 1
          ? () => { saveTyping(); router.push({ pathname: '/reorder', params: { workout: workout.id } }); }
          : undefined;
        // Folded to one line once every set is ticked. What's still to do stays open.
        const allDone = finished(e);
        if (live && allDone && !opened.includes(i)) {
          const work = e.sets.filter((x) => x.kind !== 'W'), same = work.length > 1 && work.every((x) => x.w === work[0].w && x.r === work[0].r);
          return (
            <Pressable key={`${e.exerciseId}-${i}`} accessibilityRole="button" accessibilityLabel={`${ex.name}, done. Open`} onPress={() => setOpened([...opened, i])}
              onLongPress={reorder} style={[st.line, st.hold, { borderBottomColor: c.border }]}>
              <View style={{ width: 36, alignItems: 'center' }}><Ionicons name="checkmark-circle" size={24} color={c.accent} /></View>
              <View style={{ flex: 1 }}>
                <T numberOfLines={1} style={{ fontWeight: '700' }}>{ex.name}</T>
                <T v="mono" numberOfLines={1} style={{ fontSize: 13 }}>{same ? `${work.length} × ${fmtSet(work[0], ex, v.unit)}` : work.map((x) => fmtSet(x, ex, v.unit)).join('  ')}</T>
              </View>
              <Ionicons name="chevron-down" size={18} color={c.muted} />
            </Pressable>
          );
        }
        return (
          <View key={`${e.exerciseId}-${i}`} style={{ paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border,
            // A superset: its exercises share a mint edge, so they read as one block.
            ...(inSuperset ? { borderLeftWidth: 4, borderLeftColor: c.brand, paddingLeft: space.md, ...(workout.exercises[i + 1]?.group === e.group ? { borderBottomWidth: 0, paddingBottom: 0 } : {}) } : {}) }}>
            {firstOfSuperset && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: space.xs }}>
                <Ionicons name="link-outline" size={14} color={c.accent} />
                <T v="label" style={{ fontSize: 11 }} color={c.accent}>Superset · rest after the last</T>
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <ExArt id={e.exerciseId} size={36} />
              <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name}: form and history`} onPress={() => openExercise(e.exerciseId)}
                onLongPress={reorder} style={[st.hold, { flex: 1, minHeight: 44, justifyContent: 'center' }]}>
                <T v="title" numberOfLines={2}>{ex.name}</T>
              </Pressable>
              {live && allDone && ( // tapped open: fold it again after an edit
                <Pressable accessibilityRole="button" accessibilityLabel={`Close ${ex.name}`} onPress={() => setOpened(opened.filter((k) => k !== i))} hitSlop={6} style={st.more}>
                  <Ionicons name="chevron-up" size={20} color={c.text} />
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name} options`} onPress={actions} hitSlop={6} style={st.more}>
                <Ionicons name="ellipsis-horizontal" size={20} color={c.text} />
              </Pressable>
            </View>
            {alt && !e.sets.some((x) => x.done !== false) && ( // until a set is ticked; then it's in the menu
              <Pressable accessibilityRole="button" accessibilityLabel={`Swap to ${alt.name}`} onPress={swap} hitSlop={6}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xs, alignSelf: 'flex-start' }}>
                <Ionicons name="swap-horizontal" size={15} color={c.accent} />
                <T v="small">or <T v="small" style={{ fontWeight: '700' }} color={c.accent}>{alt.name}</T></T>
              </Pressable>
            )}
            {e.note ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Note: ${e.note}. Edit`} onPress={note} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
                <Ionicons name="document-text-outline" size={15} color={c.accent} />
                <T v="small" style={{ flex: 1, color: c.text }}>{e.note}</T>
              </Pressable>
            ) : earlierNote ? (
              <View style={{ flexDirection: 'row', gap: 6, marginTop: space.xs }}>
                <Ionicons name="document-text-outline" size={15} color={c.muted} style={{ marginTop: 2 }} />
                <T v="small" style={{ flex: 1, fontStyle: 'italic' }}>Last time: {earlierNote}</T>
              </View>
            ) : null}
            {live && !v.profile.progression?.off && (() => {
              // Beat last time: a suggestion from last session (up a step, hold, or ease back after a break). "Use" fills it in.
              const sg = suggestFor(v, e.exerciseId, workout.id, today(), v.profile.progression?.step);
              if (!sg || e.sets.every((x) => x.done !== false)) return null;
              const used = sg.kind === 'hold' || usesSuggestion(workout, i, sg);
              return (
                <Pressable accessibilityRole="button" accessibilityLabel={used ? sg.text : `${sg.text} Use it`} disabled={used} onPress={() => edit((w) => applySuggestion(w, i, sg))}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm, backgroundColor: c.accentSoft, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 6, minHeight: 44 }}>
                  <Ionicons name={sg.kind === 'up' || sg.kind === 'reps' ? 'trending-up' : sg.kind === 'back' ? 'refresh' : 'pause-outline'} size={16} color={c.accent} />
                  <T v="small" style={{ flex: 1, color: c.text }}>{sg.text}</T>
                  {!used ? <T v="small" style={{ fontWeight: '800' }} color={c.accent}>Use</T> : sg.kind !== 'hold' ? <Ionicons name="checkmark" size={16} color={c.accent} /> : null}
                </Pressable>
              );
            })()}
            <SetTable workout={workout} i={i} prev={prev?.sets ?? []} live={live} at={cur?.i === i ? cur.j : -1}
              onSwiped={(j, set, label) => setGone({ i, exerciseId: e.exerciseId, j, set, label })} />
            {live && (ex.yoga === 'hold' || ex.metric === 'secs') && (() => {
              const j = e.sets.findIndex((x) => x.done === false && x.r > 0);
              if (j < 0) return null;
              const set = e.sets[j], rounds = ex.yoga === 'hold' ? Math.max(1, Math.round(set.w)) : 1;
              const sides = !!ex.exec?.some((t) => /other side/i.test(t));
              // Get ready, then each round's hold with a short pause between (to switch sides, or breathe); the set ticks itself at the end.
              const steps = [{ secs: 5, label: 'Get ready' }, ...Array.from({ length: rounds }, (_, k) => [
                ...(k ? [{ secs: 8, label: sides ? 'Switch sides' : 'Breathe' }] : []),
                { secs: set.r, label: rounds > 1 ? `Hold · ${k + 1} of ${rounds}` : 'Hold' }]).flat()];
              return (
                <Button title={`Time it: ${rounds > 1 ? `${rounds} × ` : ''}${fmtDur(set.r)}${sides && rounds > 1 ? ', sides' : ''}`} icon="timer-outline" kind="secondary" style={{ minHeight: 44, marginTop: space.sm }}
                  onPress={() => startSteps(steps, () => edit((w) => {
                    // The same set, even if one above it was removed meanwhile; none if it was itself removed.
                    const now = w.exercises[i]?.sets ?? [], same = now.indexOf(set), k = same < 0 && now.length === e.sets.length ? j : same;
                    return now[k]?.done === false ? toggleDone(w, i, k, ex.yoga === 'rounds').workout : w;
                  }))} />
              );
            })()}
            {ex.kind === 'cardio' && (() => { const d = e.sets.reduce((t, x) => t + x.w, 0), secs = e.sets.reduce((t, x) => t + x.r, 0); const p = pace(d, secs); return p ? <T v="small" style={{ marginTop: 4 }}>Pace {p}</T> : null; })()}
            <Pressable accessibilityRole="button" accessibilityLabel={`Add a set to ${ex.name}`} onPress={() => edit((w) => addSetTo(w, i, !live))} hitSlop={6}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginTop: 2 }}>
              <Ionicons name="add" size={18} color={c.text} />
              <T v="label" color={c.text}>Add set</T>
            </Pressable>
          </View>
        );
      })}
      {gone && (
        // Sticks to the bottom of the screen while there's more list below; at the end of the list it has its own space.
        <View accessibilityLiveRegion="polite" style={[st.undo as object, { backgroundColor: c.card, borderColor: c.border }]}>
          <T numberOfLines={1} style={{ flex: 1 }}>{gone.label} removed</T>
          <Button title="Undo" icon="arrow-undo" kind="ghost" style={{ minHeight: 44, paddingHorizontal: space.md }}
            onPress={() => { saveTyping(); edit((w) => putSetBack(w, gone.i, gone.exerciseId, gone.j, gone.set)); setGone(null); }} />
        </View>
      )}
    </>
  );
}

/** Save a number still being typed (fields save on blur) before sets change places, or before an undo. */
export const saveTyping = () => (document.activeElement as HTMLElement | null)?.blur();

const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLOP = 8, REMOVE_AT = 0.4; // px before a move is a swipe or a scroll; the share of its width a row must travel to go
/**
 * A row that can be swiped left to remove it. It follows the finger once the move is clearly sideways (up and down still
 * scrolls), springs back from a short swipe, and slides out from a long one. `on` false: it stays put.
 */
function SwipeRow({ on, onRemove, children }: { on: boolean; onRemove: () => void; children: ReactNode }) {
  const { c } = useTheme();
  const [row, setRow] = useState<{ mode: 'rest' | 'drag' | 'back' | 'out'; dx: number; past: boolean }>({ mode: 'rest', dx: 0, past: false });
  const drag = useRef<{ id: number; x: number; y: number; width: number; focused: Element | null; swiping: boolean } | null>(null);
  const swiped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    swiped.current = false;
    drag.current = on && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, width: e.currentTarget.offsetWidth, focused: document.activeElement, swiping: false } : null;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.swiping) {
      const x = e.clientX - d.x, y = Math.abs(e.clientY - d.y);
      if (Math.max(Math.abs(x), y) < SLOP) return;
      if (x > 0 || -x <= y) { drag.current = null; return; } // a scroll, or the other way
      d.swiping = swiped.current = true;
      d.x = e.clientX; // from here, so the row doesn't jump
      e.currentTarget.setPointerCapture(e.pointerId);
      // A mouse focuses a field as it's pressed: undo that, unless you were already typing in it. On the next tick, as
      // the field's own select-on-focus (`selectAll`) is waiting for that too, and would focus it again.
      const now = document.activeElement;
      if (now !== d.focused && e.currentTarget.contains(now)) setTimeout(() => (now as HTMLElement).blur(), 0);
    }
    const dx = Math.min(0, e.clientX - d.x);
    setRow({ mode: 'drag', dx, past: -dx >= d.width * REMOVE_AT });
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.swiping) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (e.type === 'pointerup' && row.past && on) {
      saveTyping();
      if (still) return onRemove();
      setRow({ mode: 'out', dx: -d.width, past: true });
      timer.current = setTimeout(onRemove, 180);
    } else setRow({ mode: still || !row.dx ? 'rest' : 'back', dx: 0, past: false });
  }
  const { mode, dx, past } = row;
  return (
    <div onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      // A mouse swipe ends in a click on whatever it started on: not a tap (a click from the keyboard has no `detail`).
      onClickCapture={(e) => { if (swiped.current && e.detail) { e.stopPropagation(); e.preventDefault(); } }}
      onTransitionEnd={() => { if (mode === 'back') setRow({ mode: 'rest', dx: 0, past: false }); }}
      style={{ position: 'relative', touchAction: on ? 'pan-y' : undefined,
        ...(mode === 'rest' ? {} : { overflow: 'hidden', borderRadius: radius.sm, maxHeight: mode === 'out' ? 0 : 80 }), ...(mode === 'out' ? { pointerEvents: 'none', transition: 'max-height 180ms ease-in' } : {}) }}>
      {mode !== 'rest' && (
        <div aria-hidden style={{ position: 'absolute', inset: `0 0 0 ${radius.sm}px`, backgroundColor: c.danger, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6, paddingRight: space.lg }}>
          <Ionicons name={past ? 'trash' : 'trash-outline'} size={20} color={c.card} />
          <T style={{ fontWeight: '700', fontSize: 15 }} color={c.card}>Delete</T>
        </div>
      )}
      <div style={mode === 'rest' ? undefined : { position: 'relative', backgroundColor: c.bg, transform: `translateX(${dx}px)`, transition: mode === 'drag' ? undefined : 'transform 180ms ease-out' }}>
        {children}
      </div>
    </div>
  );
}

/** `at`: the row of the set to do next (-1: none in this exercise), marked so the eye lands on it. */
function SetTable({ workout, i, prev, live, at, onSwiped }: {
  workout: Workout; i: number; prev: SetRow[]; live: boolean; at: number; onSwiped: (j: number, set: SetRow, label: string) => void;
}) {
  const { v } = useLog();
  const { c } = useTheme();
  const edit = useEditWorkout(workout.id);
  const tick = useTick(workout);
  const e = workout.exercises[i];
  const ex = getEx(v, e.exerciseId);
  const labels = setLabels(e.sets);
  const yoga = ex.kind === 'yoga';
  const u = v.unit;
  const unit = ex.kind === 'cardio' ? 'km' : ex.kind === 'activity' ? 'Effort' : ex.weightType === 'bodyweight' ? `+${u}` : twoDb(ex) ? `${u}/DB` : u;
  // A plain number means seconds in a hold and minutes in other times: the header says which.
  const reps = ex.yoga === 'hold' ? 'Hold (sec)' : isTimed(ex) ? 'Time (min)' : ex.metric === 'secs' ? 'Secs' : 'Reps';
  // Time first for cardio and activities; yoga reads "3 rounds, 30 s hold".
  const cols = yoga ? ['Rounds', reps] : isTimed(ex) ? [reps, unit] : [unit, reps];
  const minus = ex.weightType === 'bodyweight';
  // Rows are keyed by position, so after a swipe they all start afresh: none inherits the removed row's offset or text.
  const [swipes, setSwipes] = useState(0);
  let working = -1; // index into last time's sets, matching by position

  async function setMenu(j: number) {
    const lifting = !isTimed(ex);
    const pick = await menu(`Set ${labels[j]}`, [{ label: 'Normal set' }, { label: 'Warm-up' }, { label: 'Drop set' },
      ...(lifting ? [{ label: e.sets[j].rpe ? `Effort: RPE ${num(e.sets[j].rpe!)} (change)` : 'How hard was it? (RPE)' }] : []), { label: 'Delete set', destructive: true }]);
    const del = lifting ? 4 : 3;
    if (pick === 0) edit((w) => setKind(w, i, j));
    else if (pick === 1) edit((w) => setKind(w, i, j, 'W'));
    else if (pick === 2) edit((w) => setKind(w, i, j, 'D'));
    else if (pick === 3 && lifting) {
      // RPE: 10 = nothing left, 9 = one more rep, 8 = two more… Optional, and only kept if you pick one.
      const opts = [10, 9.5, 9, 8.5, 8, 7, 6];
      const r = await menu('How hard was that set?', [...opts.map((n) => ({ label: `RPE ${n}: ${n === 10 ? 'nothing left' : n >= 9.5 ? 'maybe one more' : `${10 - Math.floor(n)} more rep${10 - Math.floor(n) === 1 ? '' : 's'} in the tank`}` })), { label: 'Clear' }]);
      if (r !== null) edit((w) => setRpe(w, i, j, r < opts.length ? opts[r] : undefined));
    } else if (pick === del) edit((w) => delSetFrom(w, i, j));
  }
  function swipeOut(j: number) {
    edit((w) => {
      const set = w.exercises[i]?.sets[j];
      if (set?.done !== false) return w; // ticked meanwhile (a timed hold): it's logged, so it stays
      onSwiped(j, set, set.kind === 'W' ? 'Warm-up' : set.kind === 'D' ? 'Drop set' : `Set ${labels[j]}`);
      return delSetFrom(w, i, j);
    });
    setSwipes((n) => n + 1);
  }
  return (
    <View style={{ marginTop: space.sm }}>
      <View style={st.row}>
        <T v="label" style={{ ...st.head, width: 44, minHeight: 0, textAlign: 'center' }}>Set</T>
        {prev.length > 0 && <T v="label" style={{ ...st.head, ...st.prevCol }}>Previous</T>}
        {cols.map((h) => h === unit && ex.weightType === 'barbell' ? (
          // Barbell: the weight header opens the plate calculator at the working weight.
          <Pressable key={h} accessibilityRole="button" accessibilityLabel="Plate calculator" hitSlop={6} style={[st.cell, { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44 }]}
            onPress={() => { const top = Math.max(0, ...e.sets.filter((x) => x.kind !== 'W').map((x) => x.w)); router.push({ pathname: '/plates', params: top ? { kg: String(top) } : {} }); }}>
            <T v="label" style={st.head}>{h}</T>
            <Ionicons name="barbell-outline" size={16} color={c.accent} />
          </Pressable>
        ) : <T key={h} v="label" style={{ ...st.head, ...st.cell, textAlign: 'center' }}>{h}</T>)}
        {live && <View style={st.tick}><Ionicons name="checkmark" size={16} color={c.muted} /></View>}
      </View>
      {e.sets.map((s, j) => {
        if (s.kind !== 'W') working++;
        const done = s.done !== false;
        const hint = !done && !s.typed; // last time's numbers, shown grey until you type or tick
        return (
          <SwipeRow key={`${swipes}-${j}`} on={live && !done} onRemove={() => swipeOut(j)}>
          <View style={[st.row, j === at && { backgroundColor: c.chip, borderRadius: radius.sm, boxShadow: `inset 3px 0 0 ${c.brand}` }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Set ${labels[j]}: change type or delete`} onPress={() => setMenu(j)} style={st.setCol}>
              <T style={{ fontFamily: sans, fontWeight: '600', textAlign: 'center', color: s.kind === 'W' ? c.warnText : s.kind === 'D' ? c.accent : c.text }}>{labels[j]}</T>
              {s.rpe ? <T style={{ fontSize: 9, lineHeight: 11, textAlign: 'center' }} color={c.muted}>@{num(s.rpe)}</T> : null}
            </Pressable>
            {prev.length > 0 && <T v="mono" numberOfLines={1} style={{ ...st.prevCol, fontSize: 13 }}>{prevText(s.kind === 'W' ? prev.find((p) => p.kind === 'W') : prev.filter((p) => p.kind !== 'W')[working], ex, u)}</T>}
            {yoga ? (
              <>
                <SetInput value={s.w} hint={hint} label={`Set ${labels[j]} rounds`} onCommit={(t) => edit((w) => setValue(w, i, j, 'w', String(Math.round(Number(t.replace(',', '.')) || 0))))} />
                <SetInput value={s.r} hint={hint} fmt={fmtDur} unit={ex.yoga === 'hold' ? 'sec' : 'min'} label={`Set ${labels[j]} ${reps.toLowerCase()}`} onCommit={(t) => edit((w) => setTime(w, i, j, t, ex.yoga === 'hold'))} />
              </>
            ) : isTimed(ex) ? (
              <>
                <SetInput value={s.r} hint={hint} fmt={fmtDur} unit="min" label={`Set ${labels[j]} time`} onCommit={(t) => edit((w) => setTime(w, i, j, t))} />
                {ex.kind === 'cardio'
                  ? <SetInput value={s.w} hint={hint} decimal label={`Set ${labels[j]} distance in km`} onCommit={(t) => edit((w) => setValue(w, i, j, 'w', t))} />
                  : <Pressable accessibilityRole="button" accessibilityLabel={`Set ${labels[j]} intensity: ${INTENSITIES[s.w] || 'Moderate'}. Change`}
                      onPress={() => edit((w) => setValue(w, i, j, 'w', String((s.w % 3) + 1)))}
                      style={[st.cell, st.input, { alignItems: 'center', justifyContent: 'center', backgroundColor: c.field, borderColor: c.fieldBorder }]}>
                      <T numberOfLines={1} style={{ fontSize: 12, fontWeight: '600' }} color={hint ? c.hint : c.text}>{INTENSITIES[s.w] || 'Moderate'}</T>
                    </Pressable>}
              </>
            ) : (
              <>
                <SetInput value={inUnit(s.w, u)} hint={hint} unit={minus ? `+${u}` : u} decimal label={`Set ${labels[j]} weight in ${u}`} onCommit={(t) => {
                  // Only a bodyweight exercise takes minus kg (assistance); anywhere else it's a typo, so say so rather than keep it.
                  if (!minus && parseFloat(t.replace(',', '.')) < 0) return notify(`Weight can’t be below 0 ${u}. Minus ${u} is only for assisted bodyweight exercises, like an assisted pull-up.`);
                  edit((w) => setValue(w, i, j, 'w', t, minus, u));
                }} />
                <SetInput value={s.r} hint={hint} unit={reps.toLowerCase()} label={`Set ${labels[j]} ${reps.toLowerCase()}`} onCommit={(t) => edit((w) => setValue(w, i, j, 'r', t))} />
              </>
            )}
            {live && (
              <Pressable accessibilityRole="checkbox" aria-checked={done} accessibilityLabel={`Set ${labels[j]} done`} onPress={() => tick(i, j)}
                style={[st.tick, { backgroundColor: done ? c.brand : j === at ? c.card : c.chip, borderRadius: radius.sm }, done && !STILL && st.stamp]}>
                <Ionicons name="checkmark" size={20} color={done ? c.onAccent : c.muted} />
              </Pressable>
            )}
          </View>
          </SwipeRow>
        );
      })}
    </View>
  );
}

/**
 * A number field that keeps what's being typed and saves on blur / enter. Planned sets show last time's number as a
 * grey hint (tick to accept it, or type to change it). The text is selected on focus, so typing replaces it.
 */
function SetInput({ value, hint, decimal, label, onCommit, fmt = num, unit }: {
  value: number; hint: boolean; decimal?: boolean; label: string; onCommit: (text: string) => void; fmt?: (n: number) => string; unit?: string;
}) {
  const { c } = useTheme();
  const shown = value ? fmt(value) : '';
  const [text, setText] = useState<string | null>(null); // null: not editing, show the stored value
  // The latest keystroke, read at save time: a blur right after typing (tapping the tick) can arrive before a re-render.
  const typed = useRef<string | null>(null);
  const [focused, setFocused] = useState(false);
  const commit = () => { const t = typed.current; typed.current = null; if (t !== null && t !== (hint ? '' : shown)) onCommit(t); setText(null); };
  return (
    <TextInput value={text ?? (hint ? '' : shown)} placeholder={hint ? shown || unit || '0' : unit ?? ''} placeholderTextColor={c.hint}
      onChangeText={(t) => { typed.current = t; setText(t); }} inputMode={decimal ? 'decimal' : fmt === num ? 'numeric' : 'text'} accessibilityLabel={label}
      onFocus={(e) => { setFocused(true); selectAll(e); }} onBlur={() => { setFocused(false); commit(); }} onSubmitEditing={commit}
      style={[st.cell, st.input, fmt === fmtDur && { fontSize: 15 }, { color: c.text, backgroundColor: c.field, borderColor: focused ? c.accent : c.fieldBorder, outlineWidth: 0 }]} />
  );
}

const st = StyleSheet.create({
  // Holding a name must not start the browser's text selection or callout.
  hold: { userSelect: 'none', WebkitTouchCallout: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: 3, paddingHorizontal: 2 },
  head: { fontSize: 11, letterSpacing: 0.3 },
  setCol: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  prevCol: { flex: 1.3, minWidth: 0 },
  cell: { flex: 1, minWidth: 0 }, // minWidth: web inputs otherwise refuse to shrink below ~20 characters
  input: { minHeight: 44, borderWidth: 1.5, borderRadius: radius.sm, textAlign: 'center', fontFamily: sans, fontSize: 20, fontWeight: '800' },
  tick: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  undo: { position: 'sticky', bottom: space.sm, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md, paddingLeft: space.lg, paddingRight: space.xs, paddingVertical: space.xs,
    borderRadius: radius.md, borderWidth: 1, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' } as object,
  more: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  line: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  // A tick lands with a small stamp. Keyframes are a react-native-web style that React Native's types don't know.
  stamp: { animationKeyframes: [{ from: { transform: 'scale(1.3)' }, to: { transform: 'scale(1)' } }], animationDuration: '140ms', animationTimingFunction: 'ease-out' } as object,
});

const asked = new Set<string>(); // once per workout per visit, so "Resume" isn't asked again on every screen
/**
 * On opening the app: a workout left running for hours gets one question. "Save as is" keeps the ticked sets and ends
 * it at the last change, so its length isn't the hours it sat open.
 */
export function useForgottenWorkout() {
  const { v, update } = useLog();
  const w = v.active;
  useEffect(() => {
    if (!isForgotten(w) || asked.has(w.id)) return;
    asked.add(w.id);
    const hours = Math.floor((Date.now() - w.startedAt) / 3_600_000);
    menu(`“${w.name}” started ${hours} hours ago and is still open`, [{ label: 'Resume it' }, { label: 'Save it as it is' }, { label: 'Discard it', destructive: true }]).then((pick) => {
      if (pick === 0) router.push('/active');
      if (pick === 1) {
        let saved = false;
        update((l) => { const done = finishWorkout(l, w.id, false, w.updatedAt); saved = !!done.workout; return done.log; });
        notify(saved ? 'Workout saved' : 'Nothing to save', saved ? 'Only the sets you ticked were kept.' : 'No sets were ticked, so it was removed.');
      }
      if (pick === 2) update((l) => ({ ...l, workouts: l.workouts.filter((x) => x.id !== w.id) }));
    });
  }, [w, update]);
}
