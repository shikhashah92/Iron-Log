import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ACTIVITY_GROUPS, allExercises, following, isCustom, matches, logPastWorkout, newId, putTemplate, today, upNext, type Template } from '../../model';
import { GROUPS, PLANS } from '../../exercises';
import { Empty, ExRow, GroupChips, inGroup } from '../../components';
import { useLog, useTheme } from '../../store';
import { ask } from '../../io';
import { useWorkoutFlow } from '../../workout';
import { Button, Field, Gap, Header, Screen, Segmented, T } from '../../ui';
import { radius, space } from '../../theme';
import { BigName, Head, lastOf, LiveSlab, SlabButton, SlabCard, SlabContents, TemplateRow, useSlab } from '../../scoreboard';

/** Train: the workout to do next (or the one in progress) first, then your templates, the plans folded, and the rest. */
export default function StartWorkout() {
  const { v, update } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const flow = useWorkoutFlow();
  const iso = today();
  const up = upNext(v, iso);
  const next = v.templates.find((t) => t.id === up.templateId);
  // "Next" means something only in the plan you're on. That one is first and open; the others stay folded until tapped.
  const on = following(v, iso);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const byLast = (list: Template[]) => [...list].sort((a, b) => (lastOf(v, b)?.startedAt ?? 0) - (lastOf(v, a)?.startedAt ?? 0));
  const mine = byLast(v.templates.filter((t) => !t.starter));
  // Workouts that belong to a plan are listed under it, not again here.
  const singles = byLast(v.templates.filter((t) => t.starter && !PLANS.some((pl) => pl.templates.includes(t.id))));
  const [all, setAll] = useState(false);
  const [tab, setTab] = useState<'start' | 'library'>('start');
  async function newTemplate() {
    const name = await ask('Template name (e.g. Leg Day)');
    if (!name) return;
    const id = newId('t');
    update((l) => putTemplate(l, { id, name: name.slice(0, 60), exercises: [] }));
    router.push({ pathname: '/template', params: { id, edit: '1' } });
  }
  // The other ways in: an empty workout, an activity, one you forgot to log.
  const quick: [keyof typeof Ionicons.glyphMap, string, string, () => void][] = [
    ['add', 'Empty', 'workout', () => flow.start()],
    ['walk-outline', 'Activity', v.active ? 'add to this one' : 'run, class, match', () => router.push({ pathname: '/picker', params: { activity: '1', ...(v.active ? { workout: v.active.id } : {}) } })],
    ['time-outline', 'Past', 'workout you forgot', () => {
      let id = '';
      update((l) => { const r = logPastWorkout(l, Date.now() - 86_400_000); id = r.id; return r.log; });
      router.push({ pathname: '/edit-workout', params: { id } });
      router.push({ pathname: '/picker', params: { workout: id } }); // it's empty: first, what did you do?
    }],
  ];

  return (
    <Screen>
      <Header title="Train" right={tab === 'library' ? <Button title="Add" icon="add" kind="secondary" onPress={() => router.push('/edit-exercise')} style={{ minHeight: 44, paddingHorizontal: space.md }} /> : undefined} />
      <Segmented value={tab} onChange={setTab} options={[{ id: 'start', label: 'Workouts' }, { id: 'library', label: 'Exercises' }]} />
      <Gap h={space.md} />
      {tab === 'library' ? <Library /> : <>
        <SlabCard>
          {v.active ? <LiveSlab w={v.active} max={64} pad={space.lg} /> : next ? <>
            <T v="label" numberOfLines={2} color={p.mint}>{up.reason}</T>
            <BigName name={next.name} max={56} pad={space.lg} />
            <SlabContents t={next} />
            <Button title={`Start ${next.name}`} icon="play" onPress={() => flow.start(next.id)} style={{ minHeight: 60, marginTop: space.lg }} />
            <SlabButton link title="See what’s in it" onPress={() => router.push({ pathname: '/template', params: { id: next.id } })} />
          </> : <Button title="Start an empty workout" icon="play" onPress={() => flow.start()} style={{ minHeight: 60 }} />}
        </SlabCard>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
          {quick.map(([icon, title, sub, go]) => (
            <Pressable key={title} accessibilityRole="button" accessibilityLabel={`${title}: ${sub}`} onPress={go}
              style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 76, justifyContent: 'center', gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: c.chip, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name={icon} size={18} color={c.text} />
                <T numberOfLines={1} style={{ flexShrink: 1, fontWeight: '800', letterSpacing: -0.3 }}>{title}</T>
              </View>
              <T v="small" numberOfLines={2} style={{ fontSize: 13, lineHeight: 16 }}>{sub}</T>
            </Pressable>
          ))}
        </View>

        <Head title={`My templates${mine.length ? ` · ${mine.length}` : ''}`}>
          <Button title="New" icon="add" kind="secondary" onPress={newTemplate} style={{ minHeight: 44, paddingHorizontal: space.md }} />
        </Head>
        {mine.length ? mine.map((t, i) => <TemplateRow key={t.id} t={t} onStart={() => flow.start(t.id)} last={i === mine.length - 1} />)
          : <Empty>None yet. Make one, or change a ready-made workout and it becomes yours.</Empty>}

        <Head title="Plans" right="Ready-made by Uplift" />
        {[...PLANS].sort((a, b) => Number(b.id === on?.plan.id) - Number(a.id === on?.plan.id)).map((pl, k) => {
          const mineNow = on?.plan.id === pl.id, shown = open[pl.id] ?? mineNow;
          return (
            <View key={pl.id} style={k < PLANS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
              <Pressable accessibilityRole="button" aria-expanded={shown} accessibilityLabel={`${pl.name}, ${pl.days}${mineNow ? ', the plan you’re on' : ''}`} onPress={() => setOpen({ ...open, [pl.id]: !shown })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <T numberOfLines={2} style={{ fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>{pl.name}</T>
                  <T v="small" style={{ fontSize: 13 }}>{mineNow ? <T v="small" style={{ fontSize: 13, fontWeight: '800' }} color={c.text}>Your plan · </T> : null}{pl.days} · {pl.templates.length} workouts</T>
                </View>
                <Ionicons name={shown ? 'chevron-up' : 'chevron-down'} size={20} color={c.muted} />
              </Pressable>
              {shown && <View style={{ paddingBottom: space.sm }}>
                <T v="small" style={{ marginBottom: space.xs }}>{pl.about} Do them in turn, or pick any day.</T>
                {pl.templates.map((id, i) => {
                  const t = v.templates.find((x) => x.id === id);
                  return t ? <TemplateRow key={id} t={t} index={i + 1} tag={mineNow && on.next === id ? 'Next' : undefined} onStart={() => flow.start(id)} last={i === pl.templates.length - 1} /> : null;
                })}
              </View>}
            </View>
          );
        })}

        <Head title="Single workouts" right="Ready-made" />
        {(all ? singles : singles.slice(0, 4)).map((t, i, list) => <TemplateRow key={t.id} t={t} onStart={() => flow.start(t.id)} last={i === list.length - 1} />)}
        {singles.length > 4 && <Button title={all ? 'Show fewer' : `See all ${singles.length}`} kind="ghost" onPress={() => setAll(!all)} style={{ marginTop: space.xs }} />}
      </>}
    </Screen>
  );
}

/** The exercise library: search, filter, and every exercise by group (custom ones last). */
function Library() {
  const { v } = useLog();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('All');
  const all = allExercises(v);
  const query = q.trim().toLowerCase();
  const items = all.filter((e) => inGroup(v, e, group) && matches(e, query)).sort((a, b) => a.name.localeCompare(b.name));
  // Grouped by muscle when browsing everything; a flat list when searching or filtered.
  const sections = query || group !== 'All'
    ? [{ title: '', list: items }]
    : [...[...GROUPS, ...ACTIVITY_GROUPS].map((g) => ({ title: g, list: items.filter((e) => e.group === g && !isCustom(v, e.id)) })),
      { title: 'Custom', list: items.filter((e) => isCustom(v, e.id)) }].filter((x) => x.list.length);
  return (
    <>
      <Field placeholder={`Search ${all.length} exercises…`} value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search exercises" inputMode="search" />
      <GroupChips group={group} onChange={setGroup} />
      {!items.length ? <Empty>No exercises match.</Empty> : sections.map((x) => (
        <View key={x.title} style={{ marginBottom: space.md }}>
          {x.title ? <Head title={x.title} right={String(x.list.length)} top={0} /> : null}
          {x.list.map((e, i) => <ExRow key={e.id} ex={e} last={i === x.list.length - 1} />)}
        </View>
      ))}
    </>
  );
}
