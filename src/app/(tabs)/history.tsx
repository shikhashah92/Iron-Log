import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { monthName as fullMonth, prevMonth, weekProgress, wrappedMonths, yearGrid } from '../../fun';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { addDays, dateWithYear, weekStart, exercisesFor, daysAgo, delWorkout, duration, fmtDur, fmtVolume, getEx, groupSets, longDate, MUSCLE_NAMES, MUSCLES, muscleSets, type Muscle, matches, num, plural, recordsOf, shortDate, templateFrom, today, totals, weekly, weekStreak, workoutStats, type Workout } from '../../model';
import { confirm, menu } from '../../io';
import { useWorkoutFlow } from '../../workout';
import { workoutCalories } from '../../calories';
import { useLog, useTheme } from '../../store';
import { BodyMap, mix } from '../../bodyMap';
import { plotOf, weekLabel } from '../../chart';
import { fig, Figures, Head, MiniLine, SlabScreen, useSlab } from '../../figures';
import { Empty, openExercise, ProgressBlock, Records, SetLines, ShareWorkout, useSaveAsTemplate } from '../../components';
import { Button, Field, Gap, IconButton, Row, Segmented, T } from '../../ui';
import { space } from '../../theme';

type Tab = 'sessions' | 'trends' | 'progress';
const TABS: { id: Tab; label: string }[] = [{ id: 'sessions', label: 'Workouts' }, { id: 'trends', label: 'Trends' }, { id: 'progress', label: 'Progress' }];
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function History() {
  const { v } = useLog();
  const [tab, setTab] = useState<Tab>('sessions');
  const top = <Top tab={tab} onTab={setTab} />;
  if (!v.workouts.some((w) => !w.active)) return <Blank top={top} tab={tab} />;
  return tab === 'sessions' ? <Sessions top={top} /> : tab === 'trends' ? <Trends top={top} /> : <Progress top={top} />;
}

/** The three views, as the slab's first line: the chosen one is paper with a rule under it. */
function Top({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const p = useSlab();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: space.lg, marginBottom: space.md }}>
      {TABS.map((o) => {
        const on = o.id === tab;
        return (
          <Pressable key={o.id} accessibilityRole="tab" aria-selected={on} onPress={() => onTab(o.id)} style={{ minHeight: 48, minWidth: 44, justifyContent: 'center' }}>
            <View style={{ paddingVertical: 6, borderBottomWidth: 3, borderBottomColor: on ? p.text : 'transparent' }}>
              <T v="label" style={{ fontSize: 13 }} color={on ? p.text : p.muted}>{o.label}</T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Before the first finished workout. */
function Blank({ top, tab }: { top: ReactNode; tab: Tab }) {
  const p = useSlab();
  return (
    <SlabScreen slab={<>
      {top}
      <T v="h1" color={p.text}>Your history starts here</T>
      <T style={{ marginTop: space.sm, marginBottom: space.lg }} color={p.muted}>
        {tab === 'sessions' ? 'Every workout you finish lands in this list.' : tab === 'trends' ? 'Log a few workouts and your month, your weeks and your muscles show up here.' : 'Log a few workouts and each lift gets its own chart here.'}
      </T>
      <Button title="Start a workout" onPress={() => router.navigate('/workout')} />
    </>}>{null}</SlabScreen>
  );
}

const monthName = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
const shiftMonth = (m: string, by: number) => { const d = new Date(`${m}-01T12:00:00`); d.setMonth(d.getMonth() + by); return d.toISOString().slice(0, 7); };

/** This week as the headline and seven days, then every workout as a ledger, a week at a time. */
function Sessions({ top }: { top: ReactNode }) {
  const { v } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(30);
  const [day, setDay] = useState<string | null>(null);
  const [cal, setCal] = useState(false); // the month, under the slab
  const done = v.workouts.filter((w) => !w.active);
  const now = today(), goal = v.profile.weeklyGoal ?? 0;
  const trained = new Set(done.map((w) => w.date));
  const pickDay = (d: string) => setDay(d === day ? null : d);
  const mon = weekStart(now), week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const wp = weekProgress(v, now, goal);
  const before = done.filter((w) => w.date >= addDays(mon, -7) && w.date < mon).length;
  const list = day ? done.filter((w) => w.date === day) : done.slice(0, shown);
  const weeks = [...new Set(list.map((w) => weekStart(w.date)))];
  return (
    <SlabScreen slab={<>
      {top}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T v="label" style={{ flex: 1 }} color={p.muted}>This week</T>
        <Pressable accessibilityRole="button" aria-expanded={cal} accessibilityLabel={cal ? 'Hide the month' : 'Show the month'} onPress={() => setCal(!cal)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingLeft: space.md }}>
          <T v="label" color={p.text}>Month</T>
          <Ionicons name={cal ? 'chevron-up' : 'chevron-down'} size={16} color={p.text} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
        <T style={p.fig(44, 88)} color={p.text}>{wp.done}</T>
        <View style={{ flex: 1, paddingBottom: p.by(4, 13) }}>
          <T style={{ fontSize: 16, fontWeight: '700' }} color={p.text}>{goal ? `of ${goal} workouts` : wp.done === 1 ? 'workout' : 'workouts'}</T>
          <T style={{ fontSize: 14, fontWeight: '700' }} color={goal && wp.met ? p.gain : p.muted}>
            {goal ? (wp.met ? 'Goal met' : `${wp.left} to go · ${wp.daysLeft ? `${plural(wp.daysLeft + 1, 'day')} left` : 'last day'}`) : done.some((w) => w.date < mon) ? `${before} last week` : 'Your first week'}
          </T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, marginTop: space.md }}>
        {week.map((d, i) => {
          const on = trained.has(d), picked = d === day;
          return (
            <Pressable key={d} disabled={!on} onPress={() => pickDay(d)} accessibilityRole="button" accessibilityLabel={`${longDate(d)}${on ? ', trained' : ''}`} aria-pressed={picked} aria-disabled={!on}
              style={{ flex: 1, height: p.by(48, 56), borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? p.text : 'transparent',
                borderWidth: picked ? 4 : 1, borderColor: picked ? p.muted : on || d === now ? p.text : p.soft }}>
              <T v="label" style={{ fontSize: 10 }} color={on ? p.onText : p.muted}>{LETTERS[i]}</T>
              <T style={{ fontSize: 15, fontWeight: '800' }} color={on ? p.onText : d === now ? p.text : p.muted}>{Number(d.slice(8))}</T>
            </Pressable>
          );
        })}
      </View>
    </>}>
      {cal && <Month trained={trained} day={day} onDay={pickDay} />}
      {day && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md }}>
          <T v="label" color={c.text}>{longDate(day)} · {plural(list.length, 'workout')}</T>
          <Button title="Show all" kind="ghost" onPress={() => setDay(null)} style={{ minHeight: 44, paddingHorizontal: space.sm }} />
        </View>
      )}
      {weeks.map((wk) => {
        const t = totals(v, wk, addDays(wk, 6));
        return (
          <View key={wk}>
            {!day && <Head title={weekLabel(wk, now)} right={[goal ? `${t.workouts} of ${goal}` : plural(t.workouts, 'workout'), t.volume ? fmtVolume(t.volume, v.unit) : ''].filter(Boolean).join(' · ')} />}
            <View style={{ borderBottomWidth: 1, borderBottomColor: c.border }}>
              {list.filter((w) => weekStart(w.date) === wk).map((w) => <WorkoutRow key={w.id} w={w} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} />)}
            </View>
          </View>
        );
      })}
      {!day && shown < done.length && <Button title={`Show more (${done.length - shown})`} kind="ghost" onPress={() => setShown(shown + 30)} style={{ marginTop: space.md }} />}
    </SlabScreen>
  );
}

/** A month at a glance (Monday first): training days filled, today ringed. Tap a training day to see just that day. */
function Month({ trained, day, onDay }: { trained: Set<string>; day: string | null; onDay: (d: string) => void }) {
  const { c } = useTheme();
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const first = `${month}-01`;
  const lead = (new Date(`${first}T12:00:00`).getDay() + 6) % 7;
  const count = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  const days = [...trained].filter((d) => d.startsWith(month)).length;
  return (
    <View style={{ marginTop: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} size={20} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>{monthName(month)}</T>
          <T v="small" style={{ fontSize: 12 }}>{days ? `Trained on ${plural(days, 'day')}` : 'No workouts'}</T>
        </View>
        {month < now.slice(0, 7) ? <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} size={20} /> : <View style={{ width: 48 }} />}
      </View>
      <View style={{ flexDirection: 'row', marginTop: space.xs }}>
        {LETTERS.map((d, i) => <T key={i} v="label" center style={{ flex: 1, fontSize: 10 }}>{d}</T>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={{ flex: 1 }} />;
            const on = trained.has(d), picked = d === day;
            return (
              <Pressable key={i} disabled={!on} onPress={() => onDay(d)} accessibilityRole="button" accessibilityLabel={`${longDate(d)}${on ? ', trained' : ''}`} aria-pressed={picked} aria-disabled={!on}
                style={{ flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.fill : 'transparent',
                  borderWidth: picked ? 4 : 1, borderColor: picked ? c.muted : on || d === now ? c.fill : 'transparent' }}>
                <T style={{ fontSize: 15, fontWeight: on ? '800' : '400' }} color={on ? c.onFill : d > now ? c.muted : c.text}>{Number(d.slice(8))}</T>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const mins = (m: number) => (m ? fmtDur(m * 60) : '0m');
const round1 = (n: number) => Math.round(n * 10) / 10;

/** The month against last month, twelve weeks of bars against your goal, sets per muscle with the gap named, the year, and the monthly wraps. */
function Trends({ top }: { top: ReactNode }) {
  const { v } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const [metric, setMetric] = useState<'workouts' | 'minutes' | 'volume'>('workouts');
  const now = today(), goal = v.profile.weeklyGoal ?? 0;
  const first = `${now.slice(0, 7)}-01`;
  const prev = prevMonth(now.slice(0, 7)), prevFirst = `${prev}-01`, prevName = fullMonth(prev).slice(0, 3);
  // Last month is counted up to the same day, so it's a fair comparison.
  const prevTo = addDays(prevFirst, Math.min(daysAgo(first, now), daysAgo(prevFirst, first) - 1));
  const month = totals(v, first, now), before = totals(v, prevFirst, prevTo);
  const streak = weekStreak(v, now);
  const weeks = weekly(v, now, 12);
  const val = (w: (typeof weeks)[number]) => w[metric];
  const kg = (n: number) => fmtVolume(n, v.unit, '');
  const fmt = (n: number) => (metric === 'workouts' ? num(round1(n)) : metric === 'minutes' ? mins(Math.round(n)) : kg(n));
  const short = (n: number) => (metric === 'minutes' && n >= 60 ? `${num(Math.round(n / 6) / 10)}h` : metric === 'volume' ? kg(n).replace(' lb', '').replace(/^\d\d+\.\d/, (x) => String(Math.round(Number(x)))) : fmt(n)); // fits over a bar
  const avg = weeks.slice(0, -1).reduce((t, w) => t + val(w), 0) / 11;
  // The line across the bars: your weekly goal for workouts, otherwise the average of the eleven weeks before this one.
  const toGoal = metric === 'workouts' && goal > 0, line = toGoal ? goal : avg;
  const peak = Math.max(...weeks.map(val)), max = Math.max(1, line, peak);
  const topBar = weeks.findLastIndex((w) => val(w) === peak);
  const hits = weeks.filter((w) => w.workouts >= goal).length;
  const BH = 132;
  // The change on last month: "▲ 2", in mint only when it's up.
  const started = v.workouts.some((w) => !w.active && w.date < first); // your first month has nothing to beat
  const vs = (a: number, b: number, f: (n: number) => string) => (!started || (!a && !b) ? {} : Math.round(a - b) === 0 ? { note: `Same as ${prevName}` } : { note: `${a > b ? '▲' : '▼'} ${f(Math.abs(a - b))}`, gain: a > b });
  const head = vs(month.workouts, before.workouts, num);
  return (
    <SlabScreen slab={<>
      {top}
      <T v="label" color={p.muted}>{fullMonth(now.slice(0, 7))} so far</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
        <T style={p.fig(44, 88)} color={p.text}>{month.workouts}</T>
        <View style={{ flex: 1, paddingBottom: p.by(4, 13) }}>
          <T style={{ fontSize: 16, fontWeight: '700' }} color={p.text}>{month.workouts === 1 ? 'workout' : 'workouts'}</T>
          {head.note ? <T style={{ fontSize: 14, fontWeight: '700' }} color={head.gain ? p.gain : p.muted}>{head.note}<T style={{ fontSize: 14 }} color={p.muted}>{head.gain === undefined ? ', same day' : ` on ${prevName}, same day`}</T></T> : null}
        </View>
      </View>
      <Figures slab style={{ marginTop: space.lg }} items={[
        { k: 'Time', v: month.workouts && !month.minutes ? '<1m' : mins(month.minutes), ...vs(month.minutes, before.minutes, mins) },
        { k: 'Volume', v: kg(month.volume), ...vs(month.volume, before.volume, kg) },
        { k: 'Streak', v: `${streak.current} wk`, note: streak.current ? (streak.best > streak.current ? `best ${streak.best}` : 'your best') : 'train this week' },
      ]} />
    </>}>
      <Head title="Last 12 weeks" right={toGoal ? `Goal ${goal} a week` : avg ? `Average ${fmt(avg)}` : undefined} />
      <Segmented value={metric} onChange={setMetric} options={[{ id: 'workouts', label: 'Workouts' }, { id: 'minutes', label: 'Time' }, { id: 'volume', label: 'Volume' }]} />
      <View accessibilityRole="image" accessibilityLabel={`Per week, oldest first: ${weeks.map((w) => fmt(val(w))).join(', ')}. ${toGoal ? `Goal ${goal}` : `Average ${fmt(avg)}`}.`}
        style={{ height: BH + 20, marginTop: space.md }}>
        {line > 0 && <View style={{ position: 'absolute', left: 0, right: 0, bottom: (line / max) * BH, borderTopWidth: 1.5, borderTopColor: c.text, borderStyle: 'dashed' }} />}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
          {weeks.map((w, i) => {
            const n = val(w), cur = i === weeks.length - 1, hit = !toGoal || n >= goal;
            return (
              <View key={w.start} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
                {n && (metric === 'workouts' || cur || i === topBar) ? <T numberOfLines={1} style={{ fontSize: metric === 'workouts' ? 12 : 10, fontWeight: '800', marginBottom: 2 }} color={hit || cur ? c.text : c.muted}>{short(n)}</T> : null}
                {/* Dark: the goal was met. Grey: it wasn't. Mint: the week still going. The number and the line say the same. */}
                <View style={{ width: '100%', height: Math.max(n ? 4 : 2, (n / max) * BH), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: !n ? c.border : cur ? c.brand : hit ? c.fill : mix(c.bg, c.fill, 0.45) }} />
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, marginTop: 6 }}>
        <T v="small" numberOfLines={1} style={{ fontSize: 12 }}>{shortDate(weeks[0].start)}</T>
        <T v="small" style={{ fontSize: 12, flexShrink: 1 }} center>{toGoal ? `Goal met in ${hits} of 12 weeks` : avg ? 'Dashed: average of the 11 before' : ''}</T>
        <T v="small" numberOfLines={1} style={{ fontSize: 12, fontWeight: '800' }} color={c.text}>This week</T>
      </View>

      <MuscleRank />
      <YearMap />

      <Head title="Monthly wraps" />
      {wrappedMonths(v).slice(0, 12).map((m, i, all) => (
        <Row key={m} title={`${fullMonth(m)} ${m.slice(0, 4)}`} subtitle={m === now.slice(0, 7) ? 'So far this month' : 'The story, and a picture to share'} last={i === all.length - 1}
          right={<Ionicons name="chevron-forward" size={18} color={c.muted} />} onPress={() => router.push({ pathname: '/wrapped', params: { month: m } })} />
      ))}
    </SlabScreen>
  );
}

const PERIODS = [{ id: '7', label: '7 days' }, { id: '30', label: '30 days' }, { id: '90', label: '3 months' }, { id: '365', label: '1 year' }] as const;
type Period = (typeof PERIODS)[number]['id'];

/**
 * Sets per muscle group over a chosen period, most first, with the group you've trained least named as the gap. The
 * body (front and back) shades each muscle by its sets; tap a row or a muscle for its count and exercises for it.
 */
function MuscleRank() {
  const { v } = useLog();
  const { c } = useTheme();
  const [period, setPeriod] = useState<Period>('30');
  const [sel, setSel] = useState<string>(); // a muscle, or a group
  const now = today(), days = Number(period), from = addDays(now, 1 - days);
  const sets = muscleSets(v, from, now), groups = groupSets(v, from, now);
  const max = Math.max(1, ...Object.values(sets)), gmax = Math.max(1, ...groups.map((g) => g.sets));
  const shade = (n: number) => (n ? mix(c.border, c.brand, Math.ceil((n / max) * 4) / 4) : c.border);
  const picked = (k: Muscle) => sel === k || MUSCLES[k] === sel;
  const tap = (k: string) => setSel(sel === k ? undefined : k);
  const inPeriod = days === 7 ? 'in the last 7 days' : `in ${PERIODS.find((x) => x.id === period)!.label}`;
  const weekly = (n: number) => (days > 7 && n ? `, about ${num(round1((n / days) * 7))} a week` : '');
  const ranked = [...groups].sort((a, b) => b.sets - a.sets);
  const any = groups.some((g) => g.sets), gap = any ? ranked[ranked.length - 1] : undefined;
  const missed = groups.filter((g) => !g.sets).map((g) => g.group); // several at none: no single one is the gap
  const starter = gap && v.templates.find((t) => t.id === `starter-${gap.group.toLowerCase()}`);
  const info = sel && Object.hasOwn(MUSCLES, sel)
    ? `${MUSCLE_NAMES[sel as Muscle]}: ${plural(Math.round(sets[sel as Muscle]), 'set')} ${inPeriod}${weekly(sets[sel as Muscle])}. Helper muscles count half a set.`
    : sel ? `${plural(groups.find((g) => g.group === sel)!.sets, 'working set')} of ${sel.toLowerCase()} exercises ${inPeriod}${weekly(groups.find((g) => g.group === sel)!.sets)}.` : '';
  const link = (label: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="link" onPress={onPress} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <T style={{ flex: 1, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{label}</T>
      <Ionicons name="chevron-forward" size={16} color={c.muted} />
    </Pressable>
  );
  const group = !!sel && !Object.hasOwn(MUSCLES, sel);
  // The count and exercises for what's chosen, right under where it was tapped: the list, or the body.
  const detail = sel && (
        <View accessibilityLiveRegion="polite" style={{ borderTopWidth: 2, borderTopColor: c.text, marginTop: space.md, paddingTop: space.sm }}>
          <T v="small" style={{ color: c.text }}>{info}</T>
          <T v="label" style={{ marginTop: space.sm }}>Exercises for it</T>
          {exercisesFor(v, sel).map((ex) => link(ex.name, () => openExercise(ex.id)))}
        </View>
      );
  return (
    <>
      <Head title="Sets by muscle" right={PERIODS.find((x) => x.id === period)!.label} />
      <Segmented value={period} onChange={setPeriod} options={[...PERIODS]} />
      <Gap h={space.md} />
      {!any ? <Empty>No strength sets {inPeriod}.</Empty> : (
        <View style={{ borderLeftWidth: 5, borderLeftColor: c.fill, paddingLeft: space.md, marginBottom: space.sm }}>
          <T style={{ fontSize: 16, fontWeight: '700' }}>{missed.length > 1 ? `${missed.length} groups untrained` : `${gap!.group} is the gap`}</T>
          <T v="small">{missed.length > 1 ? `Nothing for ${missed.slice(0, -1).join(', ').toLowerCase()} or ${missed.at(-1)!.toLowerCase()} ${inPeriod}.` : <>{gap!.sets ? plural(gap!.sets, 'set') : 'No sets'} {inPeriod}, against {ranked[0].sets} for {ranked[0].group.toLowerCase()}.</>}</T>
          {starter && link(`Open the ${starter.name} workout`, () => router.push({ pathname: '/template', params: { id: starter.id } }))}
        </View>
      )}
      <View accessibilityLabel={`Sets ${inPeriod}: ${ranked.map((g) => `${g.group} ${g.sets}`).join(', ')}`}>
        {ranked.map((g) => (
          <Pressable key={g.group} accessibilityRole="button" aria-pressed={sel === g.group} accessibilityLabel={`${g.group}, ${plural(g.sets, 'set')}${g === gap && missed.length < 2 ? ', the gap' : ''}`} onPress={() => tap(g.group)}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm, marginHorizontal: -space.sm, borderRadius: 8, backgroundColor: sel === g.group ? c.chip : 'transparent' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <T style={{ fontSize: 15, fontWeight: '800' }}>{g.group}</T>
              {g === gap && missed.length < 2 && <T v="label" style={{ fontSize: 10 }}>Gap</T>}
              <View style={{ flex: 1 }} />
              <T style={{ fontSize: 15, fontWeight: '900' }} color={g.sets ? c.text : c.muted}>{g.sets || 'none'}</T>
            </View>
            <View style={{ height: 8, borderRadius: 3, backgroundColor: c.border, marginTop: 4 }}>
              <View style={{ width: `${(g.sets / gmax) * 100}%`, height: 8, borderRadius: 3, backgroundColor: c.fill }} />
            </View>
          </Pressable>
        ))}
      </View>
      {group && detail}
      <View style={{ marginTop: space.lg }}>
        <BodyMap fill={(k) => shade(sets[k])} selected={picked} onPress={tap} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.sm }}>
        <T v="small" style={{ fontSize: 12 }}>Fewer sets</T>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <View key={t} style={{ width: 16, height: 10, borderRadius: 3, backgroundColor: mix(c.border, c.brand, t) }} />)}
        <T v="small" style={{ fontSize: 12, flex: 1 }}>More · tap a muscle</T>
      </View>
      {!group && detail}
    </>
  );
}

/** The last year, a square a day: filled where you trained (solid for two workouts in a day). Scrolls back in time. */
function YearMap() {
  const { v } = useLog();
  const { c } = useTheme();
  const now = today();
  const grid = yearGrid(v, now, 52);
  const days = grid.flat().filter((d) => d.n > 0).length;
  const cell = 12, gap = 3;
  return (
    <>
      <Head title="The last year" right={`${plural(days, 'day')} trained`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} ref={(r) => { r?.scrollToEnd({ animated: false }); }}>
        <View style={{ flexDirection: 'row', gap }} accessibilityRole="image" accessibilityLabel={`Trained on ${plural(days, 'day')} in the last year`}>
          {grid.map((week, i) => (
            <View key={i} style={{ gap }}>
              <T style={{ fontSize: 10, height: 13, width: cell }} color={c.muted}>{week[0].day.slice(8) <= '07' ? fullMonth(week[0].day.slice(0, 7)).slice(0, 1) : ''}</T>
              {week.map((d) => (
                <View key={d.day} style={{ width: cell, height: cell, borderRadius: 3, backgroundColor: d.n < 0 ? 'transparent' : d.n === 0 ? c.chip : d.n === 1 ? mix(c.bg, c.fill, 0.55) : c.fill }} />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  );
}

/** One finished workout as a ledger line: the day, its name, how long and how much. Open it for every set, and to share, repeat, edit or delete it. */
function WorkoutRow({ w, open, onToggle }: { w: Workout; open: boolean; onToggle: () => void }) {
  const { v, log, replace, update } = useLog();
  const { c } = useTheme();
  const saveAsTemplate = useSaveAsTemplate();
  const flow = useWorkoutFlow();
  const { sets, volume } = workoutStats(v, w);
  const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const cal = open ? workoutCalories(v, w) : null;
  const recs = recordsOf(v, w);
  const at = new Date(`${w.date}T12:00:00`);
  const when = `${at.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', ...(w.date.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) })}, ${clock(w.startedAt)}${w.endedAt ? `–${clock(w.endedAt)}` : ''}`;
  const line = [w.endedAt ? duration(w.endedAt - w.startedAt) : '', plural(sets, 'set'), volume ? fmtVolume(volume, v.unit) : ''].filter(Boolean).join(' · ');
  async function editIt() {
    try { await replace({ log }, 'Before editing a workout'); } catch { /* the undo copy is best effort here */ }
    router.push({ pathname: '/edit-workout', params: { id: w.id } });
  }
  async function remove() {
    if (await confirm(`Delete “${w.name}”?`, `${longDate(w.date)}, ${plural(sets, 'set')}. You can get it back from Undo history.`, 'Delete', true)) {
      try { await replace({ log: delWorkout(log, w.id) }, 'Before deleting a workout'); } catch { update((l) => delWorkout(l, w.id)); }
    }
  }
  async function more() {
    const pick = await menu(w.name, [{ label: 'Edit workout' }, { label: 'Save as template' }, { label: 'Delete', destructive: true }]);
    if (pick === 0) editIt(); else if (pick === 1) saveAsTemplate(templateFrom(w), w.name); else if (pick === 2) remove();
  }
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable accessibilityRole="button" aria-expanded={open} accessibilityLabel={`${w.name}, ${longDate(w.date)}, ${line}${recs.length ? `, ${plural(recs.length, 'personal best')}` : ''}`} onPress={onToggle}
          style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ width: 36, alignItems: 'center' }}>
            <T v="label" style={{ fontSize: 10 }}>{at.toLocaleDateString(undefined, { weekday: 'short' })}</T>
            <T v="fig">{Number(w.date.slice(8))}</T>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T numberOfLines={open ? 3 : 1} style={{ fontWeight: '800', fontSize: 18 }}>{w.name}</T>
            <T v="small" numberOfLines={1}>{line}</T>
          </View>
          {recs.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.accentSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Ionicons name="trophy" size={12} color={c.accent} />
              <T style={{ fontSize: 12, fontWeight: '800' }} color={c.accent}>{plural(recs.length, 'PB')}</T>
            </View>
          ) : null}
          {!open && <Ionicons name="chevron-down" size={18} color={c.muted} />}
        </Pressable>
        {open && <IconButton icon="ellipsis-horizontal" label={`${w.name}: edit, save as template or delete`} onPress={more} size={22} />}
      </View>
      {open && (
        <View style={{ paddingBottom: space.lg }}>
          <T v="small">{when}{cal ? ` · ≈${cal} kcal` : ''}{w.feeling ? ` · felt ${w.feeling.toLowerCase()}` : ''}</T>
          {w.note ? <T v="small" style={{ fontStyle: 'italic', color: c.text, marginTop: 4 }}>“{w.note}”</T> : null}
          <Gap h={space.sm} />
          <SetLines entries={v.entries.filter((e) => e.workoutId === w.id)} name />
          {w.exercises.filter((e) => e.note).map((e) => (
            <T key={e.exerciseId} v="small" style={{ marginTop: 4 }}><T v="small" style={{ fontWeight: '700', color: c.text }}>{getEx(v, e.exerciseId).name}:</T> {e.note}</T>
          ))}
          {recs.length ? <><Gap h={space.sm} /><Records v={v} w={w} /></> : null}
          <Gap h={space.md} />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}><ShareWorkout w={w} title="Share" /></View>
            <Button title="Do again" icon="repeat" kind="secondary" style={{ minHeight: 44, flex: 1 }} onPress={() => flow.start(undefined, false, w)} />
          </View>
        </View>
      )}
    </View>
  );
}

/** Personal bests this month as the headline, then one small chart per lift. Tap a lift for its figures, full chart and sessions. */
function Progress({ top }: { top: ReactNode }) {
  const { v } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const logged = useMemo(() => [...new Set([...v.entries].reverse().map((e) => e.exerciseId))], [v]); // most recent first
  const [pick, setPick] = useState<string | null>(null);
  const [every, setEvery] = useState(false);
  const [q, setQ] = useState('');
  const from = addDays(today(), -29);
  const recent = v.workouts.filter((w) => !w.active && w.date >= from);
  const recs = useMemo(() => v.workouts.filter((w) => !w.active && w.date >= from).flatMap((w) => recordsOf(v, w)), [v, from]);
  const lifts = new Set(recs.map((r) => r.exerciseId)).size;
  const id = pick && logged.includes(pick) ? pick : null;
  const found = logged.filter((x) => matches(getEx(v, x), q.trim().toLowerCase()));
  const tiles = every || q.trim() ? found.slice(0, 60) : found.slice(0, 12);
  return (
    <SlabScreen slab={<>
      {top}
      <T v="label" color={p.muted}>Personal bests · last 30 days</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
        <T style={p.fig(44, 88)} color={p.text}>{recs.length}</T>
        <View style={{ flex: 1, paddingBottom: p.by(4, 13) }}>
          <T style={{ fontSize: 16, fontWeight: '700' }} color={p.text}>in {plural(recent.length, 'workout')}</T>
          <T style={{ fontSize: 14, fontWeight: '700' }} color={recs.length ? p.gain : p.muted}>{recs.length ? `▲ on ${plural(lifts, 'exercise')}` : 'Beat a lift and it counts here'}</T>
        </View>
      </View>
    </>}>
      {!logged.length ? <><Gap /><Empty>Log a few workouts and each lift gets its own chart here.</Empty></> : id ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="All lifts" onPress={() => setPick(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, marginTop: space.sm, alignSelf: 'flex-start', paddingRight: space.md }}>
            <Ionicons name="chevron-back" size={18} color={c.text} />
            <T v="label" color={c.text}>All lifts</T>
          </Pressable>
          <T v="title">{getEx(v, id).name}</T>
          <Button title="Form notes and drawing" kind="ghost" onPress={() => openExercise(id)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 44 }} />
          <ProgressBlock key={id} v={v} id={id} />
        </>
      ) : (
        <>
          <Head title="Your lifts" right={`${logged.length} logged`} />
          {logged.length > 8 && <><Field placeholder={`Search ${logged.length} exercises`} value={q} onChangeText={setQ} autoCorrect={false} inputMode="search" accessibilityLabel="Search your exercises" /><Gap h={space.md} /></>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 1, borderBottomColor: c.border }}>
            {tiles.map((x, i) => <LiftTile key={x} id={x} right={i % 2 === 1} onPress={() => setPick(x)} />)}
          </View>
          {!found.length && <T v="small" style={{ paddingVertical: space.md }}>None of your logged exercises match.</T>}
          {!q.trim() && found.length > 12 && <Button title={every ? 'Show fewer' : `Show all ${found.length}`} kind="ghost" onPress={() => setEvery(!every)} style={{ marginTop: space.sm }} />}
        </>
      )}
    </SlabScreen>
  );
}

/** One lift in the grid: what you did last time, the change over the last twelve sessions, and their line between its two dates. */
function LiftTile({ id, right, onPress }: { id: string; right: boolean; onPress: () => void }) {
  const { v } = useLog();
  const { c } = useTheme();
  const ex = getEx(v, id), plot = plotOf(v, id), pts = plot.points.slice(-12);
  const a = pts[0], b = pts[pts.length - 1];
  const d = pts.length > 1 ? round1(b.v - a.v) : 0;
  const val = (n: number) => (plot.unit === 's' ? fmtDur(n) : num(round1(n)));
  const unit = plot.unit === 's' ? '' : plot.unit;
  const day = (x: string) => (x.slice(0, 4) === today().slice(0, 4) ? shortDate(x) : dateWithYear(x));
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      accessibilityLabel={`${ex.name}: ${b ? `${val(b.v)} ${unit} last time` : 'nothing to chart yet'}${d ? `, ${d > 0 ? 'up' : 'down'} ${val(Math.abs(d))} over ${pts.length} sessions` : ''}. Open`}
      style={({ pressed }) => [{ width: '50%', paddingVertical: space.md, borderTopWidth: 1, borderTopColor: c.border, opacity: pressed ? 0.6 : 1 },
        right ? { paddingLeft: space.md, borderLeftWidth: 1, borderLeftColor: c.border } : { paddingRight: space.md }]}>
      <T numberOfLines={2} style={{ fontSize: 15, lineHeight: 19, fontWeight: '800', minHeight: 38 }}>{ex.name}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 }}>
        <T style={fig(30)}>{b ? val(b.v) : '—'}</T>
        <T v="small" style={{ fontWeight: '700' }}>{unit}</T>
        {d ? <T style={{ fontSize: 13, fontWeight: '800' }} color={d > 0 ? c.good : c.muted}>{d > 0 ? '▲' : '▼'} {val(Math.abs(d))}</T> : null}
      </View>
      {pts.length > 1 ? <>
        <MiniLine values={pts.map((x) => x.v)} color={c.text} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T v="small" style={{ fontSize: 12 }}>{day(a.date)}</T>
          <T v="small" style={{ fontSize: 12 }}>{day(b.date)}</T>
        </View>
      </> : <T v="small" style={{ fontSize: 12, marginTop: space.sm }}>{b ? `One session, ${day(b.date)}` : 'Nothing to chart yet'}</T>}
    </Pressable>
  );
}
