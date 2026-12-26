import { useState } from 'react';
import { StyleSheet, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { bestSet, delTemplate, fmtSet, getEx, lastEntry, musclesOf, MUSCLE_NAMES, planSets, plural, putTemplate, type Muscle, type Template } from '../model';
import { useLog, useTheme } from '../store';
import { ask, confirm } from '../io';
import { Empty, goBack, openExercise } from '../components';
import { useWorkoutFlow } from '../workout';
import { Button, Gap, IconButton, Screen, T } from '../ui';
import { space } from '../theme';
import { ago, Dock, ExPic, figure, Head, lastOf, TopBar } from '../scoreboard';

/** A template: what it'll plan and when you last did it, then Start. "Edit" changes its exercises and set counts. */
export default function TemplateScreen() {
  const { id = '', edit: startEditing } = useLocalSearchParams<{ id: string; edit?: string }>();
  const { v, log, update } = useLog();
  const { c } = useTheme();
  const flow = useWorkoutFlow();
  const [editing, setEditing] = useState(startEditing === '1');
  const t = v.templates.find((x) => x.id === id);
  if (!t) return <Screen><TopBar title="Template"><IconButton icon="close" label="Close" onPress={goBack} /></TopBar><Empty>Template not found.</Empty></Screen>;
  const last = lastOf(v, t);
  const count = (i: number) => t.exercises[i].sets ?? planSets(v, t.exercises[i].exerciseId).length;
  const save = (next: Template) => update((l) => putTemplate(l, next));
  const setCount = (i: number, n: number) => save({ ...t, exercises: t.exercises.map((e, j) => (j === i ? { ...e, sets: Math.max(1, Math.min(20, n)) } : e)) });
  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= t.exercises.length) return;
    const ex = [...t.exercises]; [ex[i], ex[j]] = [ex[j], ex[i]];
    save({ ...t, exercises: ex });
  };
  async function rename() { const n = await ask('Rename template', t!.name); if (n) save({ ...t!, name: n.slice(0, 60) }); }
  async function remove() {
    if (!(await confirm(`Delete “${t!.name}”?`, 'Workouts you already did are not affected.', 'Delete', true))) return;
    update((l) => delTemplate(l, t!.id));
    goBack();
  }
  // What Start will plan: at least the template's sets, never fewer than last time.
  const planned = t.exercises.map((e) => planSets(v, e.exerciseId, e.sets).length);
  const sets = planned.reduce((x, y) => x + y, 0);
  // About 45 s a set plus your rest timer (a minute if it's off), to the nearest 5 minutes.
  const mins = Math.max(5, Math.round((sets * (45 + (log.settings.restSecs || 60))) / 60 / 5) * 5);
  // Main muscles, the most-hit first.
  const hits = new Map<Muscle, number>();
  t.exercises.forEach((e, i) => musclesOf(getEx(v, e.exerciseId))?.main.forEach((k) => hits.set(k, (hits.get(k) ?? 0) + planned[i])));
  const worked = [...hits].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => MUSCLE_NAMES[k]);
  const lastLine = (i: number) => {
    const e = t.exercises[i], ex = getEx(v, e.exerciseId), prev = lastEntry(v, e.exerciseId);
    const work = prev?.sets.filter((x) => x.kind !== 'W') ?? [];
    const best = work.length ? bestSet(work) : undefined;
    return `${plural(planned[i], 'set')} · ${best ? `last ${fmtSet(best, ex, v.unit).replace('×', ' × ')}` : 'new for you'}`;
  };
  const stats: [string, string][] = [[String(t.exercises.length), t.exercises.length === 1 ? 'Exercise' : 'Exercises'], [String(sets), sets === 1 ? 'Set' : 'Sets'], [`${mins}`, 'Min, about']];
  const canStart = !editing && t.exercises.length > 0;

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <TopBar title={t.name}>
          <Button title={editing ? 'Done' : 'Edit'} kind="secondary" onPress={() => setEditing(!editing)} style={{ minHeight: 44, paddingHorizontal: space.md }} />
          <IconButton icon="close" label="Close" onPress={goBack} />
        </TopBar>
        {!editing && t.exercises.length > 0 && <>
          <View style={{ flexDirection: 'row', borderTopWidth: 2, borderTopColor: c.text, paddingTop: space.md, marginTop: space.sm }}>
            {stats.map(([n, k], i) => (
              <View key={k} accessible accessibilityLabel={`${n} ${k}`} style={{ flex: 1, paddingLeft: i ? space.md : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}>
                <T style={figure(34)}>{n}</T>
                <T v="label" style={{ marginTop: 4 }}>{k}</T>
              </View>
            ))}
          </View>
          <T v="small" style={{ marginTop: space.md }}>{last ? `Last done ${ago(last.date)}` : 'Not done yet'}{worked.length ? ` · ${worked.join(', ')}` : ''}</T>
        </>}
        <Head title={editing ? 'Exercises and sets' : 'What you’ll do'} top={space.md} />
        {t.exercises.length ? t.exercises.map((e, i) => {
          const ex = getEx(v, e.exerciseId);
          return (
            <View key={e.exerciseId} style={{ paddingVertical: space.sm, borderBottomWidth: i === t.exercises.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name}: form and history`} onPress={() => openExercise(e.exerciseId)}
                style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: pressed ? 0.6 : 1 })}>
                <ExPic id={e.exerciseId} size={editing ? 48 : 76} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <T numberOfLines={2} style={{ fontSize: 18, lineHeight: 22, fontWeight: '800', letterSpacing: -0.3 }}>{ex.name}</T>
                  <T v="small" numberOfLines={1}>{editing ? `${ex.group}${e.sets ? '' : ' · sets as last time'}` : lastLine(i)}</T>
                  {e.alt && <T v="small" numberOfLines={1}>or <T v="small" style={{ fontWeight: '800' }} color={c.text}>{getEx(v, e.alt).name}</T></T>}
                </View>
                {!editing && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
              </Pressable>
              {editing && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.xs }}>
                  <IconButton icon="remove-circle-outline" size={28} label={`Fewer sets of ${ex.name}`} onPress={() => setCount(i, count(i) - 1)} />
                  <View accessible accessibilityLabel={plural(count(i), 'set')} style={{ minWidth: 44, alignItems: 'center' }}>
                    <T v="fig">{count(i)}</T>
                    <T v="label" style={{ fontSize: 11 }}>sets</T>
                  </View>
                  <IconButton icon="add-circle-outline" size={28} label={`More sets of ${ex.name}`} onPress={() => setCount(i, count(i) + 1)} />
                  <View style={{ flex: 1 }} />
                  {e.alt ? <IconButton icon="close-circle-outline" label={`Remove the either-or option for ${ex.name}`} size={22}
                    onPress={() => save({ ...t, exercises: t.exercises.map(({ alt: _a, ...x }, j) => (j === i ? x : t.exercises[j])) })} />
                    : <IconButton icon="swap-horizontal" label={`Add an either-or option for ${ex.name}`} size={22}
                      onPress={() => router.push({ pathname: '/picker', params: { template: t.id, alt: String(i) } })} />}
                  <IconButton icon="chevron-up" label={`Move ${ex.name} up`} size={22} onPress={() => move(i, -1)} />
                  <IconButton icon="trash-outline" label={`Remove ${ex.name}`} size={22} color={c.danger}
                    onPress={() => save({ ...t, exercises: t.exercises.filter((_, j) => j !== i) })} />
                </View>
              )}
            </View>
          );
        }) : <Empty>{editing ? 'No exercises yet. Add the first one below.' : 'No exercises yet. Tap Edit, then “Add exercises”.'}</Empty>}
        {editing && (
          <View style={{ gap: space.sm, marginTop: space.md }}>
            <Button title="Add exercises" icon="add" onPress={() => router.push({ pathname: '/picker', params: { template: t.id } })} />
            <Button title="Rename" kind="secondary" onPress={rename} />
            {t.starter ? <T v="small" center>This one comes with Uplift. Any change saves it as your own template.</T>
              : <><Gap h={space.md} /><Button title="Delete template" kind="danger" onPress={remove} /></>}
          </View>
        )}
      </Screen>
      {canStart && <Dock><Button title="Start workout" icon="play" onPress={() => flow.start(t.id, true)} style={{ minHeight: 60 }} /></Dock>}
    </View>
  );
}
