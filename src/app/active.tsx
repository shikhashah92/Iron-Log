import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { elapsed, fmtSet, getEx, inUnit, isTimed, num, setLabels, setTimes, setValue, stopwatch, togglePause, type Workout } from '../model';
import { DateTimeField } from '../DateField';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLog, useTheme } from '../store';
import { defaultStep } from '../fun';
import { adjustRest, stopRest, useNow, useRest, useRestLabel, useRestTotal } from '../timer';
import { ask, menu } from '../io';
import { goBack } from '../components';
import { currentSet, saveTyping, useEditWorkout, useTick, useWorkoutFlow, WorkoutEditor } from '../workout';
import { Button, Gap, IconButton, MAX_WIDTH, Screen, T } from '../ui';
import { caps, space } from '../theme';

/** The workout in progress, full screen. Tap ⌄ to shrink it to the bar above the tabs. */
export default function ActiveWorkout() {
  const { v } = useLog();
  const w = v.active;
  if (!w) return <NoWorkout />;
  return <Live key={w.id} />;
}

function Live() {
  const { v } = useLog();
  const w = v.active!;
  const now = useNow(!w.pausedAt);
  const flow = useWorkoutFlow();
  const edit = useEditWorkout(w.id);
  const { c } = useTheme();
  const [editStart, setEditStart] = useState(false);
  const sets = w.exercises.flatMap((e) => e.sets);
  const total = sets.length, done = sets.filter((x) => x.done !== false).length, allDone = total > 0 && done === total;

  async function finish() {
    const r = await flow.finish(w);
    if (r === 'discarded') goBack();
    else if (r) router.replace({ pathname: '/feeling', params: { id: r } });
  }
  async function note() {
    const t = await ask('Workout note', w.note ?? '');
    if (t !== null) edit((x) => ({ ...x, note: t.slice(0, 1000) }));
  }
  async function rename() {
    const name = await ask('Workout name', w.name);
    if (name) edit((x) => ({ ...x, name: name.slice(0, 60) }));
  }
  // Everything about the workout as a whole, away from the sets. Finish and Cancel are not next to each other on screen.
  async function more() {
    const opts: [string, () => void | Promise<void>, boolean?][] = [
      ['Rename workout', rename],
      [w.note ? 'Edit note' : 'Add a note (how you slept, what hurt…)', note],
      ...(w.note ? [['Remove note', () => edit(({ note: _n, ...x }) => x)] as [string, () => void]] : []),
      [`Change start time (${new Date(w.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })})`, () => setEditStart(true)],
      ['Finish workout', finish],
      ['Cancel workout', async () => { if (await flow.cancel(w)) goBack(); }, true],
    ];
    const pick = await menu(w.name, opts.map(([label, , destructive]) => ({ label, destructive })));
    if (pick !== null) await opts[pick][1]();
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen edges={['top']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -space.md, marginRight: -space.sm, paddingTop: space.xs }}>
          <IconButton icon="chevron-down" label="Minimise workout" onPress={goBack} />
          <Pressable accessibilityRole="button" accessibilityLabel={`${w.name}. Rename`} onPress={rename} style={{ flexShrink: 1, minHeight: 44, justifyContent: 'center' }}>
            <T v="title" numberOfLines={1} style={{ textTransform: 'uppercase' }}>{w.name}</T>
          </Pressable>
          <T v="title" style={{ fontWeight: '400', marginLeft: space.sm, flex: 1 }} color={c.muted}>{stopwatch(elapsed(w, now))}</T>
          <IconButton icon={w.pausedAt ? 'play' : 'pause'} size={20} color={w.pausedAt ? c.accent : c.text} label={w.pausedAt ? 'Resume workout' : 'Pause workout'} onPress={() => edit((x) => togglePause(x))} />
          <IconButton icon="ellipsis-horizontal" size={22} label="Workout options" onPress={more} />
        </View>
        {total > 0 && (
          <View accessibilityRole="progressbar" accessibilityLabel={`${done} of ${total} sets done`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {/* One block a set. */}
            <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
              {sets.map((x, k) => <View key={k} style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: k < done ? c.brand : c.chip }} />)}
            </View>
            <T v="label">{w.pausedAt ? 'Paused' : `${done}/${total}`}</T>
          </View>
        )}
        {editStart && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm }}>
            <DateTimeField value={w.startedAt} label="Workout start" onChange={(ms) => edit((x) => setTimes(x, ms))} />
            <Button title="Done" kind="ghost" onPress={() => setEditStart(false)} style={{ minHeight: 44, paddingHorizontal: space.md }} />
          </View>
        )}
        {w.note ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Workout note: ${w.note}. Edit`} onPress={note} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: space.xs, minHeight: 44 }}>
            <Ionicons name="document-text-outline" size={16} color={c.muted} />
            <T v="small" style={{ flex: 1, color: c.text }}>{w.note}</T>
          </Pressable>
        ) : null}
        <Gap h={space.sm} />
        <WorkoutEditor workout={w} live />
        <Gap h={space.md} />
        <Button title="Add exercises" icon="add" kind="secondary" onPress={() => router.push({ pathname: '/picker', params: { workout: w.id } })} />
        {w.exercises.length > 0 && !allDone && <><Gap h={space.sm} /><Button title="Finish early" kind="ghost" onPress={finish} /></>}
        <Gap />
      </Screen>
      <Dock w={w} onFinish={finish} />
    </View>
  );
}

/**
 * The dock, in thumb reach: the set to do next, with − / + for its weight and reps and one big button to log it. No
 * keyboard needed for "same as planned" or "a bit more" (0.5 kg a tap, so any plate or dumbbell can be reached). After a set it is the rest timer, large enough to read from
 * a bench; when every set is ticked it is Finish.
 */
function Dock({ w, onFinish }: { w: Workout; onFinish: () => void }) {
  const { v } = useLog();
  const { c } = useTheme();
  const edit = useEditWorkout(w.id);
  const tick = useTick(w);
  const rest = useRest(), restLabel = useRestLabel(), restTotal = useRestTotal();
  const at = currentSet(w);
  const e = at ? w.exercises[at.i] : undefined, set = at && e ? e.sets[at.j] : undefined, ex = e ? getEx(v, e.exerciseId) : undefined;
  const u = v.unit;
  const what = at && e && set && ex ? `${set.kind === 'W' ? 'Warm-up' : set.kind === 'D' ? 'Drop set' : `Set ${setLabels(e.sets)[at.j]} of ${e.sets.filter((x) => !x.kind).length}`} · ${ex.name}` : '';
  const big = (title: string, onPress: () => void, icon: keyof typeof Ionicons.glyphMap) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed }) => ({ height: 60, borderRadius: 14, backgroundColor: c.brand, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <T style={{ ...caps, fontSize: 17, fontWeight: '900', letterSpacing: 0.6 }} color={c.onAccent}>{title}</T>
      <Ionicons name={icon} size={20} color={c.onAccent} />
    </Pressable>
  );
  const small = (title: string, onPress: () => void, a11y: string, flex?: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress}
      style={({ pressed }) => ({ flex, minWidth: 64, height: 52, borderRadius: 12, backgroundColor: flex ? 'transparent' : c.slabSoft, borderWidth: flex ? 2 : 0, borderColor: c.onSlab, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <T style={{ ...caps, fontSize: 15, letterSpacing: 0.6 }} color={c.onSlab}>{title}</T>
    </Pressable>
  );
  /** − value + : `by` is added to the set's weight or reps and saved at once. */
  const stepper = (field: 'w' | 'r', value: number, by: number, unit: string, flex: number, minus = false) => {
    const bump = (d: number) => {
      saveTyping();
      const next = Math.round((value + d) * 100) / 100;
      edit((x) => setValue(x, at!.i, at!.j, field, String(minus ? next : Math.max(0, next)), minus, u));
    };
    const btn = (d: number) => (
      <Pressable accessibilityRole="button" accessibilityLabel={`${d < 0 ? 'Less' : 'More'} ${unit}: ${num(Math.abs(d))}`} onPress={() => bump(d)}
        style={({ pressed }) => ({ width: 44, height: 60, borderRadius: 12, backgroundColor: c.slabSoft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Ionicons name={d < 0 ? 'remove' : 'add'} size={26} color={c.onSlab} />
      </Pressable>
    );
    return (
      <View style={{ flex, flexDirection: 'row', alignItems: 'center' }}>
        {btn(-by)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          {/* Smaller when it's long (102.5 kg, 100 reps), so it still fits a narrow phone. */}
          <T numberOfLines={1} style={{ fontSize: num(value).length > (field === 'w' ? 4 : 2) ? 24 : 32, lineHeight: 34, fontWeight: '900', letterSpacing: -1.2 }} color={c.onSlab}>{num(value)}</T>
          <T v="label" style={{ fontSize: 11 }} color={c.slabMuted}>{unit}</T>
        </View>
        {btn(by)}
      </View>
    );
  };

  let body;
  if (rest !== null) {
    const secs = Math.max(0, rest), resting = restLabel === 'Rest'; // or a timed hold is counting
    body = (
      <View accessibilityRole="timer" accessibilityLiveRegion="polite" style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
          <T v="label" style={{ flexShrink: 0 }} color={c.brand}>{rest > 0 ? restLabel : 'Go'}</T>
          {what && resting ? <T v="label" numberOfLines={1} style={{ flexShrink: 1 }} color={c.slabMuted}>Next · {what}</T> : null}
        </View>
        <T center style={{ fontSize: 84, lineHeight: 84, fontWeight: '900', letterSpacing: -3.5 }} color={rest > 0 ? c.onSlab : c.brand}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</T>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.slabSoft, overflow: 'hidden' }}>
          <View style={{ width: `${Math.min(100, (secs / Math.max(1, restTotal)) * 100)}%`, height: '100%', backgroundColor: c.brand }} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs }}>
          {small('−15', () => adjustRest(-15), 'Rest 15 seconds less')}
          {small('+15', () => adjustRest(15), 'Rest 15 seconds more')}
          {small(rest <= 0 ? 'Done' : resting ? 'Skip rest' : 'Stop', stopRest, 'Stop rest timer', 1)}
        </View>
      </View>
    );
  } else if (at && set && ex) {
    const timed = isTimed(ex) || ex.kind === 'yoga';
    const byW = u === 'kg' ? 0.5 : ex.weightType === 'dumbbell' ? 5 : v.profile.progression?.step ?? defaultStep(u);
    body = (
      <View style={{ gap: space.md }}>
        <T v="label" numberOfLines={1} color={c.slabMuted}>{what}</T>
        {timed
          // A run, a class or a hold: its numbers are typed in the row above.
          ? <T v="title" color={c.onSlab}>{set.r > 0 || set.w > 0 ? fmtSet(set, ex, u) : 'Enter it in the row above'}</T>
          : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {stepper('w', inUnit(set.w, u), byW, ex.weightType === 'bodyweight' ? `+${u}` : u, 1.35, ex.weightType === 'bodyweight')}
              {stepper('r', set.r, ex.metric === 'secs' ? 5 : 1, ex.metric === 'secs' ? 'secs' : 'reps', 1)}
            </View>
          )}
        {big('Log set', () => { saveTyping(); tick(at.i, at.j); }, 'checkmark')}
      </View>
    );
  } else if (w.exercises.length) {
    body = (
      <View style={{ gap: space.md }}>
        <T v="label" color={c.brand}>Every set done</T>
        {big('Finish', onFinish, 'flag')}
      </View>
    );
  } else return null;
  return (
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: c.slab, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: space.lg }}>{body}</View>
    </SafeAreaView>
  );
}

function NoWorkout() {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: space.sm }}>
        <IconButton icon="close" label="Close" onPress={goBack} />
      </View>
      <T v="title">No workout in progress</T>
      <Gap h={space.md} />
      <Button title="Start a workout" onPress={() => router.replace('/workout')} />
    </Screen>
  );
}
