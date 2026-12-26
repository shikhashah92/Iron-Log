import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { duration, FEELINGS, fmtVolume, getEx, recordLabel, recordsOf, weekStart, workoutStats } from '../model';
import { challengeProgress, newMilestones } from '../fun';
import { Confetti, MilestoneCard, ShareWorkout } from '../components';
import { useLog, useTheme } from '../store';
import { useEditWorkout } from '../workout';
import { Button, IconButton, MAX_WIDTH, T } from '../ui';
import { radius, space } from '../theme';

const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 0 → 1 over 0.6 s, for figures that count up as the screen opens. Straight to 1 when the phone asks for less motion. */
function useCountUp() {
  const [p, setP] = useState(STILL ? 1 : 0);
  useEffect(() => {
    if (STILL) return;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      const x = Math.min(1, (t - t0) / 600);
      setP(1 - (1 - x) ** 3);
      if (x < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return p;
}
// Keyframes are a react-native-web style that React Native's types don't know.
const motion = StyleSheet.create({
  rise: { animationKeyframes: [{ from: { opacity: 0, transform: 'translateY(24px)' }, to: { opacity: 1, transform: 'translateY(0)' } }], animationDuration: '320ms', animationDelay: '500ms', animationFillMode: 'backwards', animationTimingFunction: 'ease-out' } as object,
  stamp: { animationKeyframes: [{ from: { transform: 'scale(1.5)' }, to: { transform: 'scale(1)' } }], animationDuration: '220ms', animationDelay: '700ms', animationFillMode: 'backwards', animationTimingFunction: 'ease-out' } as object,
});

/** After Finish, the result as a scoreboard: the figures, any new personal bests, the week, then how did it feel? (optional) and a picture to share. */
export default function Feeling() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const edit = useEditWorkout(id);
  const { v } = useLog();
  const { c } = useTheme();
  const w = v.workouts.find((x) => x.id === id && !x.active);
  const goal = v.profile.weeklyGoal ?? 0;
  const ms = w ? newMilestones(v, w, goal) : [];
  // This workout closed the ring: it's the goal-th of its week.
  const nth = w ? v.workouts.filter((x) => !x.active && weekStart(x.date) === weekStart(w.date) && x.startedAt <= w.startedAt).length : 0;
  const closed = !!goal && nth === goal;
  // Challenges this workout finished off.
  const won = w ? (v.profile.challenges ?? []).map((j) => challengeProgress(v, j, w.date)).filter((p) => p?.completedOn === w.date).map((p) => p!.def.name) : [];
  const recs = w ? recordsOf(v, w) : [];
  const party = !!w && (closed || ms.length > 0 || won.length > 0 || recs.length > 0);
  // Done: land on History, where the workout just saved sits on top.
  const close = () => router.dismissTo('/history');
  // Tapping a feeling saves it (tap again to clear); Done closes.
  const pick = (feeling: string) => edit((x) => { const { feeling: _f, ...rest } = x; return x.feeling === feeling ? rest : { ...rest, feeling }; });
  const stats = w ? workoutStats(v, w) : null;
  // Against the last time you did this workout (same template, or the same name).
  const before = w ? v.workouts.find((x) => !x.active && x.id !== w.id && x.startedAt < w.startedAt && (w.templateId ? x.templateId === w.templateId : x.name === w.name)) : undefined;
  const prevVol = before ? workoutStats(v, before).volume : 0;
  const change = stats && prevVol && stats.volume ? Math.round(((stats.volume - prevVol) / prevVol) * 100) : null;
  const up = useCountUp();
  const figure = (k: string, val: string, flex: number, first?: boolean, note?: string) => (
    <View style={{ flex, paddingLeft: first ? 0 : space.md, borderLeftWidth: first ? 0 : 1, borderLeftColor: c.slabSoft }}>
      <T numberOfLines={1} style={{ fontSize: 32, lineHeight: 34, fontWeight: '900', letterSpacing: -1.3 }} color={c.onSlab}>{val}</T>
      <T v="label" style={{ fontSize: 11, marginTop: 4 }} color={c.slabMuted}>{k}</T>
      {note ? <T style={{ fontSize: 12, fontWeight: '700', marginTop: 2 }} color={change! > 0 ? c.brand : c.slabMuted}>{note}</T> : null}
    </View>
  );
  const head = (title: string, right?: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: space.xl, marginBottom: space.sm }}>
      <T v="label" color={c.text}>{title}</T>
      {right ? <T v="small">{right}</T> : null}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView style={{ flex: 1 }}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: c.slab, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
          <View style={[st.col, { padding: space.lg, paddingTop: space.sm }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -space.sm }}>
              <T v="label" color={c.brand}>Workout complete</T>
              <IconButton icon="close" label="Close" color={c.onSlab} onPress={close} />
            </View>
            {w && stats && (
              <>
                <T numberOfLines={3} style={{ fontSize: w.name.length > 14 ? 40 : 56, lineHeight: w.name.length > 14 ? 42 : 56, fontWeight: '900', letterSpacing: -2, textTransform: 'uppercase', marginTop: space.sm }} color={c.onSlab}>{w.name}</T>
                <View style={{ flexDirection: 'row', marginTop: space.lg }}>
                  {figure('Time', w.endedAt ? duration(w.endedAt - w.startedAt) : '—', 1, true)}
                  {figure('Sets', String(Math.round(stats.sets * up)), 0.7)}
                  {stats.volume ? figure('Volume', fmtVolume(stats.volume * up, v.unit), 1.5, false, change !== null ? `${change > 0 ? '▲ +' : change < 0 ? '▼ ' : ''}${change}% on last time` : undefined) : null}
                </View>
                {recs.length > 0 && (
                  <View style={[{ backgroundColor: c.brand, borderRadius: radius.lg, padding: space.lg, marginTop: space.lg, gap: 4 }, !STILL && motion.rise]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                      <Ionicons name="trophy" size={18} color={c.onAccent} />
                      <T v="label" color={c.onAccent}>{recs.length === 1 ? 'New personal best' : `${recs.length} new personal bests`}</T>
                    </View>
                    {[...new Set(recs.map((r) => r.exerciseId))].map((x) => (
                      <View key={x} style={{ marginTop: 4 }}>
                        <T style={{ fontSize: 22, lineHeight: 26, fontWeight: '900', letterSpacing: -0.7 }} color={c.onAccent}>{getEx(v, x).name}</T>
                        <T style={{ fontSize: 15, fontWeight: '600' }} color={c.onAccent}>{recs.filter((r) => r.exerciseId === x).map((r) => recordLabel(r, v.unit)).join(' · ')}</T>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        </SafeAreaView>
        <View style={[st.col, { paddingHorizontal: space.lg, paddingBottom: space.xl }]}>
          {w && goal > 0 && (
            <>
              {head('This week', closed ? 'Goal met. Everything else is a bonus.' : nth > goal ? `${nth} of ${goal} · bonus` : `${nth} of ${goal} · ${goal - nth} to go`)}
              {/* One box a workout towards the goal: this one in mint. */}
              <View accessibilityRole="image" accessibilityLabel={`${nth} of ${goal} workouts this week`} style={{ flexDirection: 'row', gap: 6 }}>
                {Array.from({ length: goal }, (_, k) => (
                  <View key={k} style={[st.box, k < nth - 1 ? { backgroundColor: c.fill } : k === nth - 1 ? { backgroundColor: c.brand } : { borderWidth: 1.5, borderColor: c.fieldBorder }, k === nth - 1 && !STILL && motion.stamp]}>
                    {k < nth && <Ionicons name="checkmark" size={22} color={k === nth - 1 ? c.onAccent : c.onFill} />}
                  </View>
                ))}
              </View>
            </>
          )}
          {ms.length || won.length ? head('Earned') : null}
          {won.map((name) => <MilestoneCard key={name} icon="flag" title="Challenge complete" detail={name} />)}
          {ms.map((x) => <MilestoneCard key={x.id} icon={x.icon} title={x.title} detail={x.detail} />)}
          {head('How did it feel?', 'Optional')}
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6 }}>
            {FEELINGS.map((f) => {
              const on = w?.feeling === f.id;
              return (
                <Pressable key={f.id} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${f.id}: ${f.hint}`} onPress={() => pick(f.id)}
                  style={({ pressed }) => [st.box, { height: 60 }, on ? { backgroundColor: c.fill } : { borderWidth: 1.5, borderColor: c.fieldBorder }, { opacity: pressed ? 0.7 : 1 }]}>
                  <T style={{ fontSize: 14, fontWeight: '800' }} color={on ? c.onFill : c.text}>{f.id.replace(' effort', '')}</T>
                </Pressable>
              );
            })}
          </View>
          <T v="small" style={{ marginTop: space.sm }}>{FEELINGS.find((f) => f.id === w?.feeling)?.hint ?? 'Helps you spot when you’re overreaching or coasting.'}</T>
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']}>
        <View style={[st.col, { flexDirection: 'row', gap: space.sm, padding: space.lg }]}>
          {w && <ShareWorkout w={w} title="Share" />}
          <Button title="Done" icon="checkmark" onPress={close} style={{ flex: 1 }} />
        </View>
      </SafeAreaView>
      <Confetti on={party} />
    </View>
  );
}

const st = StyleSheet.create({
  col: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  box: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
