import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  bmi, bmiLabel, fmtLength, fmtWeight, fromKg, healthyRange, planCurve, planRate, planStatus, trendChange, trendOf, weighInDue, type WeighEvery,
} from '../../body';
import { addDays, ageOn, backupDue, dateWithYear, dayKey, daysAgo, GENDERS, GOALS, imgKey, MEASURES, plural, today } from '../../model';
import { useBackup } from '../../backupActions';
import { useCloud } from '../../cloud';
import { useLog, useTheme } from '../../store';
import { notify } from '../../io';
import { RANGES, rangeLabel, rangeStart, TimeChart, type Range } from '../../components';
import { BigFig, Figures, Head, Legend, SlabScreen, useSlab } from '../../figures';
import { milestonesOf } from '../../fun';
import { Banner, Button, Gap, IconButton, Row, Segmented, T } from '../../ui';
import { space } from '../../theme';

/** You: the weight trend as the headline with your plan, the chart, measurements and photos, rewards, and settings. */
export default function Me() {
  const { log, v, images } = useLog();
  const { c } = useTheme();
  const slab = useSlab();
  const [range, setRange] = useState<Range>('3m');
  const units = log.settings.units ?? { weight: 'kg', length: 'cm' };
  const p = v.profile;
  const every: WeighEvery = p.weighEvery ?? '3x';
  const series = trendOf(v.weighIns);
  const now = series.at(-1);
  const iso = today();
  const since = rangeStart(range, iso);
  const shown = series.filter((x) => x.date >= since);
  const w = (kg: number) => Number(fromKg(kg, units.weight).toFixed(1));
  const status = p.target && now ? planStatus(p.target, now.trend, iso) : null;
  // The plan runs ahead of today: all the way to the target in All, a quarter of the window ahead in 3M / 1Y.
  const ahead = range === 'all' ? '9999-12-31' : addDays(iso, range === '3m' ? 23 : 91);
  const plan = p.target ? planCurve(p.target).filter((x) => x.date >= since && x.date <= ahead) : [];
  const b = now && p.height ? bmi(now.trend, p.height) : 0;
  const band = p.height ? healthyRange(p.height) : undefined;
  // The healthy-weight band is on the chart only when the range reaches it.
  const kgs = [...shown.flatMap((x) => [x.weight, x.trend]), ...plan.map((x) => x.weight)];
  const bandShown = !!band && Math.min(...kgs) < band.hi && Math.max(...kgs) > band.lo;
  const change = (days: number) => { const d = trendChange(series, iso, days); return d === null ? '—' : d === 0 ? '0' : `${d > 0 ? '+' : '−'}${w(Math.abs(d))}`; };
  const latest = [...v.weighIns].reverse();
  const measured = (k: 'fat' | (typeof MEASURES)[number]['id']) => latest.find((x) => x[k] !== undefined);
  const photos = latest.filter((x) => x.photo && images[imgKey(p.id, `weigh-${x.id}`)]);

  const due = v.weighIns.length > 0 && weighInDue(v.weighIns, every, iso);
  const chevron = <Ionicons name="chevron-forward" size={20} color={c.muted} />;
  const { earned, upcoming } = milestonesOf(v, p.weeklyGoal ?? 0);
  const nextTrophy = [...upcoming].sort((x, y) => y.progress / y.at - x.progress / x.at)[0];
  const joined = (p.challenges ?? []).length;
  const lastFat = measured('fat'), measures = MEASURES.filter((m) => measured(m.id));
  // Where you stand against the plan, in your own unit.
  const off = status ? w(Math.abs(status.behind)) : 0;
  const standing = !status ? '' : status.label === 'Target reached' || status.label === 'On track' ? status.label : `${off} ${units.weight} ${status.behind > 0 ? 'behind' : 'ahead of'} plan`;
  const toGo = p.target && now ? w(Math.abs(now.trend - p.target.weight)) : 0;
  const good = !!status && (status.label === 'Target reached' || status.label === 'On track' || status.behind < 0);
  const value = (text: string) => <T v="fig" style={{ fontSize: 20 }}>{text}</T>;

  return (
    <SlabScreen slab={
      <>
        {/* Who's logging: details on tap, the profile switcher, and settings. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.xs }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}: about you`} onPress={() => router.push('/about')} style={{ flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: slab.text, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontWeight: '800', fontSize: 18 }} color={slab.onText}>{p.name.slice(0, 1).toUpperCase()}</T>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T numberOfLines={1} style={{ fontWeight: '800', fontSize: 18 }} color={slab.text}>{p.name}</T>
              <T v="small" numberOfLines={2} color={slab.muted}>{[p.dob && `${ageOn(p.dob, iso)} years`, GENDERS.find((g) => g.id === p.gender)?.label, GOALS.find((g) => g.id === p.goal)?.label].filter(Boolean).join(' · ') || 'Add your details'}</T>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Switch profile" onPress={() => router.push('/profiles')} style={{ minHeight: 48, minWidth: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: space.sm }}>
            <T v="label" color={slab.text}>Switch</T>
            <Ionicons name="chevron-down" size={14} color={slab.text} />
          </Pressable>
          <IconButton icon="settings-outline" label="Settings" color={slab.text} onPress={() => router.push('/settings')} />
        </View>
        <BackupDue />
        {now ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T v="label" color={slab.muted}>Weight trend</T>
              <IconButton icon="information-circle-outline" size={18} label="What is the trend?" color={slab.text} onPress={() => notify('Why the trend, not your last weigh-in',
                `Your weight swings ${units.weight === 'kg' ? '1–2 kg' : '2–4 lb'} from day to day on water and food alone, so one weigh-in can mislead. `
                + `The trend is a running average: each weigh-in moves it 10% of the way towards the new number (more if days have passed).\n\n`
                + `Your last weigh-in was ${fmtWeight(now.weight, units.weight)} on ${dateWithYear(now.date)}, and the trend moved towards it, to ${fmtWeight(now.trend, units.weight)}. `
                + 'If the new weight is real, the trend keeps heading there over the next week or two. If it was a one-off, it barely moves.\n\n'
                + 'Your target, BMI and the 1 week / 1 month changes all use the trend.')} />
              <View style={{ flex: 1 }} />
              {due ? <T v="label" color={slab.gain}>Weigh-in due</T> : null}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: space.lg }}>
              <BigFig v={String(w(now.trend))} unit={units.weight} size={slab.by(44, 80)} color={slab.text} quiet={slab.muted} />
              {/* The plan, said beside the figure; tap to change it. */}
              <Pressable accessibilityRole="button" onPress={() => router.push('/target')} style={{ flexGrow: 1, flexBasis: 120, minHeight: 48, justifyContent: 'center' }}>
                {p.target ? <>
                  <T style={{ fontSize: 16, fontWeight: '800' }} color={slab.text}>{status?.label === 'Target reached' ? `Target ${fmtWeight(p.target.weight, units.weight)}` : `${toGo} ${units.weight} to go`}</T>
                  <T style={{ fontSize: 14, fontWeight: '700' }} color={good ? slab.gain : slab.muted}>{standing}</T>
                </> : <T style={{ fontSize: 16, fontWeight: '800', textDecorationLine: 'underline' }} color={slab.text}>Set a target</T>}
              </Pressable>
            </View>
            <Figures slab style={{ marginTop: space.md }} items={[
              { k: '1 week', v: change(7) }, { k: '1 month', v: change(30) },
              ...(b ? [{ k: 'BMI', v: b.toFixed(1), note: bmiLabel(b) }] : []),
            ]} />
          </>
        ) : <>
          <T v="h1" color={slab.text}>Your weight, as a trend</T>
          <T style={{ marginTop: space.sm }} color={slab.muted}>Log your first weigh-in. Weigh at the same time of day, ideally in the morning before breakfast.</T>
        </>}
        {/* Mint only when it's the thing to do now: a weigh-in due, or the first one. */}
        <Button title="Log weigh-in" icon="add" kind={due || !now ? 'primary' : slab.by('secondary', 'ink')} onPress={() => router.push('/weigh-in')}
          style={{ marginTop: space.lg, ...(slab.bold && !due && now ? { backgroundColor: 'transparent', borderWidth: 2, borderColor: slab.text } : {}) }} />
      </>
    }>
      {now && <>
        <Head title="Weight" right={rangeLabel(range)} />
        <Segmented<Range> value={range} onChange={setRange} options={RANGES} />
        <TimeChart height={250} unit={` ${units.weight}`} band={band ? { lo: w(band.lo), hi: w(band.hi), label: 'Healthy BMI' } : undefined} empty={`No weigh-ins in the ${rangeLabel(range).toLowerCase()}.`} series={[
          { points: shown.map((x) => ({ date: x.date, v: w(x.weight) })), style: 'dots', label: 'Weigh-in' },
          { points: shown.map((x) => ({ date: x.date, v: w(x.trend) })), style: 'line', label: 'Trend' },
          ...(plan.length ? [{ points: plan.map((x) => ({ date: x.date, v: fromKg(x.weight, units.weight) })), style: 'dash' as const, color: c.good, label: 'Plan' }] : []),
        ]} />
        {new Set([...shown, ...plan].map((x) => x.date)).size > 1 && <Legend items={[{ kind: 'line', label: 'Trend', color: c.text }, { kind: 'dot', label: 'Weigh-in', color: c.muted },
          ...(plan.length ? [{ kind: 'dash' as const, label: 'Plan', color: c.good }] : []), ...(bandShown ? [{ kind: 'band' as const, label: 'Healthy BMI', color: c.chip }] : [])]} />}
        <Gap h={space.md} />
      </>}
      <View style={{ borderTopWidth: 1, borderTopColor: c.border, marginTop: now ? 0 : space.lg }}>
        {now && <Row title="All weigh-ins" subtitle={`${plural(v.weighIns.length, 'weigh-in')}, last ${fmtWeight(now.weight, units.weight)} on ${dateWithYear(now.date)}`} right={chevron} onPress={() => router.push('/weigh-ins')} />}
        <Row title={p.target ? `Target ${fmtWeight(p.target.weight, units.weight)} by ${dateWithYear(p.target.date)}` : 'Set a target'} right={chevron} onPress={() => router.push('/target')}
          subtitle={p.target ? `${standing ? `${standing} · ` : ''}${Math.abs(planRate(p.target).pctPerWeek).toFixed(2)}% a week` : 'A target weight and date, planned against your trend'} />
      </View>

      {(lastFat || measures.length > 0) && <>
        <Head title="Measurements" />
        {lastFat && <Row title="Body fat" subtitle={dateWithYear(lastFat.date)} right={value(`${lastFat.fat}%`)} last={!measures.length} />}
        {measures.map((m, i) => (
          <Row key={m.id} title={m.label} subtitle={dateWithYear(measured(m.id)!.date)} last={i === measures.length - 1} right={value(fmtLength(measured(m.id)![m.id]!, units.length))} />
        ))}
      </>}

      {photos.length > 0 && <>
        <Head title="Progress photos" right={photos.length > 6 ? `Latest 6 of ${photos.length}` : undefined} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {photos.slice(0, 6).map((x) => (
            <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`Photo, ${dateWithYear(x.date)}`} onPress={() => router.push({ pathname: '/weigh-in', params: { id: x.id } })} style={{ flexBasis: '30%', maxWidth: '32%', flexGrow: 1 }}>
              <Image source={{ uri: images[imgKey(p.id, `weigh-${x.id}`)] }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: c.chip }} />
              <T v="small" style={{ fontSize: 12, marginTop: 2 }}>{dateWithYear(x.date)}</T>
            </Pressable>
          ))}
        </View>
      </>}

      <Head title="Rewards" />
      <Row title="Trophies" right={chevron} onPress={() => router.push('/trophies')}
        subtitle={[`${earned.length} earned`, nextTrophy && `next: ${nextTrophy.title}`].filter(Boolean).join(' · ')} />
      <Row title="Challenges" right={chevron} onPress={() => router.push('/challenges')} last
        subtitle={joined ? `${plural(joined, 'challenge')} joined` : 'Solo challenges, or dare a friend'} />
    </SlabScreen>
  );
}

/** Why Me has a dot on it: a backup is due. One tap saves a locked one. */
function BackupDue() {
  const { log } = useLog();
  const backup = useBackup();
  const cloud = useCloud();
  if (cloud !== null || !backupDue(log)) return null; // with online backup on, Home says so if it stops working
  const days = log.settings.lastBackupAt ? daysAgo(dayKey(new Date(log.settings.lastBackupAt)), today()) : null;
  return (
    <>
      <Banner text={days === null ? 'You haven’t saved a backup yet. If this phone is lost, so are your workouts.' : `Your last backup was ${plural(days, 'day')} ago.`} action="Back up" onPress={backup.exportLocked} />
      {backup.modal}
      <Gap h={space.md} />
    </>
  );
}
