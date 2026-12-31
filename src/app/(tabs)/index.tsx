import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useLog, useTheme } from '../../store';
import { useWorkoutFlow } from '../../workout';
import { useBackup } from '../../backupActions';
import { cloudAvailable, useCloud } from '../../cloud';
import { addDays, backupFailing, duration, fmtDur, fmtVolume, putProfile, putWorkout, startWorkout, upNext, viewOf, getEx, needsBackupNudge, newsDue, plural, recentExIds, seeNews, today, weekRecap, weekStart, weekVsLast, workoutStats, wt } from '../../model';
import { fmtWeight, trendOf, weighInDue } from '../../body';
import { workoutCalories } from '../../calories';
import { Empty, InstallNudge, wantsInstall } from '../../components';
import { challengeNum, challengeProgress, challengeUnit, daysOff, easeBack, goalStreak, monthName, pastYou, prevMonth, weekProgress, wrapped } from '../../fun';
import { menu } from '../../io';
import { Banner, Button, Gap, IconButton, T } from '../../ui';
import { caps, radius, space } from '../../theme';
import { usePhonePrefs } from '../../phone';
import { useNewRelease } from '../../pwa';
import { LATEST, RELEASES } from '../../whatsNew';
import { BigName, figure, Head, LiftRow, LiveSlab, Notice, SlabBrand, SlabButton, SlabContents, SlabReason, SlabScreen, useSlab } from '../../scoreboard';

const small = { minHeight: 44, paddingHorizontal: space.md };

export default function Home() {
  const { log, v, saveError } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const backup = useBackup();
  const cloud = useCloud();
  const { safety } = usePhonePrefs();
  // Online backup keeps failing: say so after a day of it, not on every hiccup. Being offline is never a failure (see cloud.ts).
  const cloudFailed = cloud && backupFailing(cloud.lastError) ? cloud.lastError : null;
  useNewRelease(log.workouts.some((w) => w.active));
  const iso = today();
  const todays = v.workouts.filter((w) => w.date === iso && !w.active).reverse();
  const live = v.active;
  const date = new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const flow = useWorkoutFlow();
  const up = upNext(v, iso);
  const next = v.templates.find((t) => t.id === up.templateId);
  // One table of lifts: the ones you starred, then the ones you did most recently, each once.
  const favIds = v.favorites.map((f) => f.exerciseId);
  const lifts = [...favIds, ...recentExIds(v).filter((id) => !favIds.includes(id))].slice(0, 6);
  // Setting up, one card at a time: install, then a weekly goal, then where backups go.
  const [install, setInstall] = useState(wantsInstall);
  const setup = [install && 'install', !v.profile.weeklyGoal && 'goal', cloud === null && !log.settings.backupChoice && log.workouts.some((w) => !w.active) && 'backup']
    .filter(Boolean) as ('install' | 'goal' | 'backup')[];

  return (
    <View style={{ flex: 1 }}>
      <SlabScreen slab={<>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 44 }}>
          <SlabBrand />
          {log.profiles.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={`Profile: ${v.profile.name}. Switch`} onPress={() => router.push('/profiles')}
            style={({ pressed }) => ({ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: p.soft, opacity: pressed ? 0.7 : 1 })}>
            <Ionicons name="person-circle-outline" size={20} color={p.text} />
            <T style={{ flexShrink: 1, fontWeight: '700', fontSize: 15 }} numberOfLines={1} color={p.text}>{v.profile.name}</T>
          </Pressable> : <T v="label" color={p.muted}>{date}</T>}
        </View>
        {log.profiles.length > 1 ? <T v="label" style={{ marginTop: space.sm }} color={p.muted}>{date}</T> : null}
        <Gap h={p.by(space.sm, space.lg)} />
        {live ? <LiveSlab w={live} /> : next ? <>
          <SlabReason text={up.reason} />
          <BigName name={next.name} />
          <SlabContents t={next} />
          <Button title={`Start ${next.name}`} icon="play" onPress={() => flow.start(next.id)} style={{ minHeight: p.by(52, 60), marginTop: p.by(space.md, space.lg) }} />
          <SlabButton link title={todays.length ? 'Something else' : 'Something else today'} onPress={() => router.navigate('/workout')} />
        </> : <>
          <BigName name="Train" />
          <Button title="Start a workout" icon="play" onPress={() => router.navigate('/workout')} style={{ minHeight: p.by(52, 60), marginTop: p.by(space.md, space.lg) }} />
        </>}
      </>}>
        {saveError ? <><Gap h={space.md} /><Banner tone="error" text={saveError} action="Back up" onPress={backup.exportPlain} /></> : null}

        {setup[0] === 'install' && <InstallNudge onLater={() => setInstall(false)} />}
        {setup[0] === 'goal' && <GoalSetup />}
        {/* Backups: a quiet nudge once there's something worth losing, never before. */}
        {setup[0] === 'backup' ? (
          <Notice label="Keep a backup" text={safety ? 'Android’s safety copy leaves out photos, and Uplift can’t check that it ran. Save a locked backup somewhere safe too.' : 'Your workouts live only on this phone. Save a locked backup somewhere safe.'}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <Button title="Save backup" kind="secondary" onPress={backup.exportLocked} style={small} />
              {cloudAvailable ? <Button title="Online" kind="secondary" onPress={() => router.push('/online-backup')} style={small} /> : null}
              <Button title="Device only" kind="ghost" onPress={backup.chooseLocal} style={small} />
            </View>
          </Notice>
        ) : cloudAvailable && log.settings.backupChoice === 'online' && cloud === null ? (
          <><Gap h={space.md} /><Banner text="You’re signed out of online backup, so it isn’t running." action="Sign in" onPress={() => router.push('/online-backup')} /></>
        ) : cloudFailed ? (
          <><Gap h={space.md} /><Banner text={`Online backup hasn’t worked for a day: ${cloudFailed.message}`} action="Open" onPress={() => router.push('/online-backup')} /></>
        ) : cloud === null && needsBackupNudge(log) ? (
          <><Gap h={space.md} /><Banner text="It’s been a week since your last backup." action="Back up" onPress={backup.exportLocked} /></>
        ) : null}
        {setup.length > 1 && <T v="small" center style={{ marginTop: space.sm, fontSize: 13 }}>{plural(setup.length - 1, 'more setup step')} after this</T>}

        <NewsCard />
        <WelcomeBack />
        <WeighInDue />

        {todays.length ? <>
          <Head title="Done today" />
          {todays.map((w, i) => {
            const { sets, volume } = workoutStats(v, w), kcal = workoutCalories(v, w);
            return (
              <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 48, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
                <T numberOfLines={1} style={{ flexShrink: 1, fontWeight: '800', letterSpacing: -0.3 }}>{w.name}</T>
                <T v="small" style={{ flexShrink: 1, textAlign: 'right', fontSize: 13 }}>{[w.endedAt ? duration(w.endedAt - w.startedAt) : '', plural(sets, 'set'), volume ? fmtVolume(volume, v.unit) : '', kcal ? `≈${kcal} kcal` : ''].filter(Boolean).join(' · ')}</T>
              </View>
            );
          })}
        </> : null}

        <Week />
        <WrappedCard />
        <Recap />
        <ChallengeCard />
        <PastYou />

        <Head title="Your lifts" right={lifts.length ? 'Starred first' : undefined} />
        {lifts.length ? lifts.map((id, i) => <LiftRow key={id} id={id} last={i === lifts.length - 1} />)
          : <Empty>The lifts you do, and the ones you star, show here with their trend.</Empty>}
      </SlabScreen>
      {backup.modal}
    </View>
  );
}

/** A weigh-in is due: one strip, with the trend (the Me tab has the rest). */
function WeighInDue() {
  const { log, v } = useLog();
  const units = log.settings.units ?? { weight: 'kg', length: 'cm' };
  const now = trendOf(v.weighIns).at(-1);
  if (!now || !weighInDue(v.weighIns, v.profile.weighEvery ?? '3x', today())) return null;
  return <Notice now label="Weigh-in due" text={`Trend ${fmtWeight(now.trend, units.weight)}. Log today’s weight`} a11y="Weigh-in due. Log it" onPress={() => router.push('/weigh-in')} />;
}

const GOAL_CHOICES = [2, 3, 4, 5, 6];
/** First, one question: how many workouts a week? */
function GoalSetup() {
  const { v, update } = useLog();
  const { c } = useTheme();
  return (
    <Notice label="Set a weekly goal" text="How many workouts a week? The week fills in as you go, and rest days never break anything.">
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {GOAL_CHOICES.map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} workouts a week`} onPress={() => update((l) => putProfile(l, v.profile.id, { weeklyGoal: n }))}
            style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.brand : c.chip })}>
            <T v="fig">{n}</T>
          </Pressable>
        ))}
      </View>
      <T v="small" center style={{ fontSize: 13 }}>workouts a week · 3 is a great start</T>
    </Notice>
  );
}

/**
 * This week, Monday to Sunday, in one meaning throughout: the seven days, the goal, and the week's figures against the
 * same days of last week.
 */
function Week() {
  const { v, update } = useLog();
  const { c } = useTheme();
  const iso = today(), mon = weekStart(iso);
  const goal = v.profile.weeklyGoal ?? 0;
  const p = weekProgress(v, iso, goal || 1);
  const streak = goal ? goalStreak(v, iso, goal) : 0;
  const { now, before } = weekVsLast(v, iso);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i), ws = v.workouts.filter((w) => w.date === d), done = ws.filter((w) => !w.active);
    return { d, name: new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' }), done, live: !done.length && ws.length > 0, planned: d >= iso && !!v.profile.trainDays?.includes(i) };
  });
  async function change() {
    const pick = await menu('Workouts a week', GOAL_CHOICES.map((n) => ({ label: `${n}${n === goal ? ' (now)' : ''}` })));
    if (pick !== null) update((l) => putProfile(l, v.profile.id, { weeklyGoal: GOAL_CHOICES[pick] }));
  }
  const started = now.workouts > 0;
  const kg = (n: number) => fmtVolume(n, v.unit);
  const stats: [string, string, number, string][] = [
    ['Workouts', String(now.workouts), now.workouts - before.workouts, String(Math.abs(now.workouts - before.workouts))],
    ['Sets', String(now.sets), now.sets - before.sets, String(Math.abs(now.sets - before.sets))],
    ['Volume', kg(now.volume), Math.round(now.volume - before.volume), kg(Math.abs(now.volume - before.volume))],
  ];
  return (
    <>
      <Head title="This week" right={goal ? `${p.done} of ${goal} · ${p.met ? 'goal met' : `${p.left} to go`}` : undefined} onPress={goal ? change : undefined} label={`Weekly goal: ${goal}. Change`} />
      <View accessible accessibilityRole="image" style={{ flexDirection: 'row', gap: 5 }}
        accessibilityLabel={`This week: ${days.filter((d) => d.done.length).map((d) => `${d.name} ${d.done.map((w) => w.name).join(' and ')}`).join(', ') || 'no workouts yet'}`}>
        {days.map((d, i) => {
          const on = d.done.length > 0, fg = on ? c.onFill : d.live ? c.onAccent : d.d === iso ? c.text : c.muted;
          return (
            <View key={d.d} style={{ flex: 1, minWidth: 0, height: 64, borderRadius: 10, padding: 6, justifyContent: 'space-between', backgroundColor: on ? c.fill : d.live ? c.brand : 'transparent',
              borderWidth: on || d.live ? 0 : d.d === iso ? 2 : 1, borderColor: d.d === iso ? c.text : c.border, borderStyle: d.planned && d.d !== iso ? 'dashed' : 'solid' }}>
              <T style={{ ...caps, fontSize: 11 }} color={fg}>{'MTWTFSS'[i]}</T>
              {on ? (d.done.length > 1 ? <T style={{ fontSize: 13, fontWeight: '800' }} color={fg}>×{d.done.length}</T> : <Ionicons name="checkmark-sharp" size={18} color={fg} />)
                : <T style={{ fontSize: 13, fontWeight: '700' }} color={fg}>{Number(d.d.slice(8))}</T>}
            </View>
          );
        })}
      </View>
      {goal ? <T v="small" style={{ marginTop: space.sm }}>
        {p.met ? (p.done > goal ? 'Goal smashed. Everything from here is a bonus.' : 'Weekly goal met. Everything from here is a bonus.') : p.daysLeft ? `${plural(p.daysLeft + 1, 'day')} left this week, today included.` : 'Last day of the week: today counts.'}
        {streak > 1 ? <T v="small" style={{ fontWeight: '800' }} color={c.text}> Goal met {streak} weeks in a row.</T> : null}
      </T> : null}
      {goal && !v.profile.trainDays ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/training')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' }}>
          <Ionicons name="calendar-outline" size={16} color={c.text} />
          <T v="small" style={{ fontWeight: '700', textDecorationLine: 'underline' }} color={c.text}>Remind me on my training days</T>
        </Pressable>
      ) : null}
      {v.entries.length ? (
        <View style={{ flexDirection: 'row', marginTop: space.lg, borderTopWidth: 2, borderTopColor: c.text, paddingTop: space.md }}>
          {stats.map(([k, val, diff, by], i) => (
            <View key={k} accessible accessibilityLabel={`${k} this week: ${val}.${started ? ` ${diff ? `${by} ${diff > 0 ? 'more' : 'less'} than` : 'The same as'} by this day last week` : ''}`}
              style={{ flex: i === 2 ? 1.3 : 1, minWidth: 0, paddingLeft: i ? space.md : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}>
              <T numberOfLines={1} style={{ ...figure(30), lineHeight: 36 }}>{val}</T>
              <T v="label" style={{ marginTop: 4 }}>{k}</T>
              {/* Nothing to compare until the week has begun: a Monday morning isn't a loss. */}
              {started && <T v="small" numberOfLines={1} style={{ fontWeight: '800', marginTop: 2 }} color={diff > 0 ? c.good : c.muted}>{diff ? `${diff > 0 ? '▲' : '▼'} ${by}` : 'Same'}</T>}
            </View>
          ))}
        </View>
      ) : null}
      {started ? <T v="small" style={{ marginTop: space.sm, fontSize: 13 }}>Compared with last week {iso === mon ? 'on Monday' : iso === days[6].d ? 'as a whole' : `up to ${days.find((d) => d.d === iso)!.name}`}.</T> : null}
    </>
  );
}

/** Monday to Wednesday: last week in one strip, with the group that was light and a template for it. Close it for the week. */
function Recap() {
  const { log, v, update } = useLog();
  const iso = today();
  const monday = weekStart(iso);
  if (new Date(`${iso}T12:00:00`).getDay() > 3 || new Date(`${iso}T12:00:00`).getDay() === 0 || log.settings.recapSeen === monday) return null;
  const r = weekRecap(v, iso);
  if (!r) return null;
  const diff = r.last.workouts - r.before.workouts;
  const tpl = r.light && v.templates.find((t) => t.id === `starter-${r.light!.group.toLowerCase()}`);
  return (
    <Notice label="Last week" closeLabel="Hide last week’s recap" onClose={() => update((l) => ({ ...l, settings: { ...l.settings, recapSeen: monday } }))}
      title={`${plural(r.last.workouts, 'workout')}${r.last.minutes ? ` · ${fmtDur(r.last.minutes * 60)}` : ''}${r.last.volume ? ` · ${fmtVolume(r.last.volume, v.unit)}` : ''}`}
      text={!r.last.workouts ? 'A week off. This one’s a fresh start.' : diff > 0 ? `${plural(diff, 'more workout')} than the week before. Nice.` : diff < 0 ? `${plural(-diff, 'fewer workout')} than the week before.` : 'Same as the week before: steady.'}>
      {r.light ? <>
        <T v="small"><T v="small" style={{ fontWeight: '800' }}>{r.light.group} {r.light.group.endsWith('s') ? 'were' : 'was'} light:</T> {plural(r.light.sets, 'set')}, when you usually do about {r.light.usual}.</T>
        {tpl && <Button title={`Try the ${tpl.name} template`} icon="arrow-forward" kind="secondary" onPress={() => router.push({ pathname: '/template', params: { id: tpl.id } })} style={small} />}
      </> : null}
    </Notice>
  );
}

/** After 10 days or more off: no guilt, just an easy way back in (the usual workout, lighter). */
function WelcomeBack() {
  const { v, update } = useLog();
  const iso = today();
  const off = daysOff(v, iso);
  if (v.active || off === null || off < 10) return null;
  const t = v.workouts.find((w) => !w.active && w.templateId)?.templateId ?? upNext(v, iso).templateId;
  const tpl = v.templates.find((x) => x.id === t);
  if (!tpl) return null;
  function ease() {
    update((l) => { const s = startWorkout(l, tpl!.id); const a = viewOf(s).active; return a ? putWorkout(s, easeBack(a, 0.8, viewOf(s).unit)) : s; });
    router.push('/active');
  }
  return (
    <Notice now label={`${off} days off`} title={`Welcome back, ${v.profile.name.split(' ')[0]}`}
      text={`Breaks happen: the best workout is the one you start. Ease back in with ${tpl.name} at about 80% of your usual weights.`}>
      <Button title={`Ease back in: ${tpl.name}`} icon="play" kind="secondary" onPress={ease} />
    </Notice>
  );
}

/** After an update: the newest release, once, until it's opened or closed. */
function NewsCard() {
  const { log, update } = useLog();
  if (!newsDue(log.settings.newsSeen)) return null;
  const r = RELEASES[0];
  return <Notice label="What’s new" title={r.title} text={r.changes.slice(0, 3).map((ch) => ch.title).join(' · ')} a11y={`What’s new: ${r.title}. Open`}
    onPress={() => router.push('/whats-new')} onClose={() => update((l) => seeNews(l, LATEST))} />;
}

/** The first week of a month: last month, wrapped, one tap away. */
function WrappedCard() {
  const { log, v, update } = useLog();
  const p = useSlab();
  const iso = today();
  const month = prevMonth(iso.slice(0, 7));
  if (Number(iso.slice(8)) > 7 || log.settings.wrappedSeen === month) return null;
  const r = wrapped(v, month);
  if (!r) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', backgroundColor: p.bg, borderRadius: radius.lg, marginTop: space.xl }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${monthName(month)}, wrapped: ${plural(r.workouts, 'workout')}. Open`} onPress={() => router.push({ pathname: '/wrapped', params: { month } })}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, padding: space.lg, gap: 4, opacity: pressed ? 0.7 : 1 })}>
        <T v="label" color={p.mint}>{monthName(month)}, wrapped</T>
        <T style={{ ...figure(30), textTransform: 'uppercase' }} color={p.text}>{plural(r.workouts, 'workout')}{r.bests ? `, ${plural(r.bests, 'personal best')}` : ''}</T>
        <T v="small" color={p.muted}>See your month and share it →</T>
      </Pressable>
      <IconButton icon="close" size={20} label="Hide" color={p.muted} onPress={() => update((l) => ({ ...l, settings: { ...l.settings, wrappedSeen: month } }))} />
    </View>
  );
}

/** "Three months ago your best squat was 60 kg. Now: 85 kg." Only when you've clearly got stronger. */
function PastYou() {
  const { v } = useLog();
  const { c } = useTheme();
  const p = pastYou(v, today());
  if (!p) return null;
  const name = getEx(v, p.exerciseId).name;
  return (
    <>
      <Head title="Then and now" />
      <View accessible accessibilityLabel={`${p.label}, your best ${name} was ${wt(p.was, v.unit)} ${v.unit}. Now it’s ${wt(p.now, v.unit)} ${v.unit}.`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: space.md, rowGap: space.xs }}>
        <T style={{ ...figure(40), fontWeight: '500' }} color={c.muted}>{wt(p.was, v.unit)}</T>
        <Ionicons name="arrow-forward" size={24} color={c.muted} style={{ marginBottom: 6 }} />
        <T style={figure(40)}>{wt(p.now, v.unit)}</T>
        <T v="small" style={{ fontWeight: '800', marginLeft: -6, marginBottom: 6 }}>{v.unit}</T>
        <View style={{ backgroundColor: c.brand, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6 }}>
          <T style={{ fontSize: 14, fontWeight: '900' }} color={c.onAccent}>+{Math.round((p.gain / p.was) * 100)}%</T>
        </View>
      </View>
      <T v="small" style={{ marginTop: 4 }}>{name} · {p.label.toLowerCase()} against your best lately</T>
    </>
  );
}

/** Challenges you're in (the ones still running): how far along, as a figure and a bar. */
function ChallengeCard() {
  const { v } = useLog();
  const { c } = useTheme();
  const iso = today();
  const live = (v.profile.challenges ?? []).map((j) => challengeProgress(v, j, iso)).filter((p): p is NonNullable<typeof p> => !!p && !p.completedOn && !p.over);
  if (!live.length) return null;
  return (
    <>
      <Head title={live.length === 1 ? 'Your challenge' : 'Your challenges'} right="Open" onPress={() => router.push('/challenges')} label="Your challenges" />
      {live.slice(0, 2).map((p, i) => {
        const blocks = Number.isInteger(p.target) && p.target <= 31 ? p.target : 0;
        return (
          <View key={p.def.name} style={{ marginTop: i ? space.lg : 0, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
              <T style={figure(40)}>{challengeNum(p.def, v, p.done)}<T style={{ ...figure(40), fontWeight: '500' }} color={c.muted}>/{challengeNum(p.def, v, p.target)}</T></T>
              <View style={{ flex: 1, flexDirection: 'row', gap: 3, height: 20, marginBottom: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: blocks ? undefined : c.chip }}>
                {blocks ? Array.from({ length: blocks }, (_, k) => <View key={k} style={{ flex: 1, borderRadius: 3, backgroundColor: k < p.done ? c.brand : c.chip }} />)
                  : <View style={{ width: `${Math.min(1, p.done / p.target) * 100}%`, backgroundColor: c.brand }} />}
              </View>
            </View>
            <T v="small" numberOfLines={2}><T v="small" style={{ fontWeight: '800' }} color={c.text}>{p.def.name}</T>{p.def.name.toLowerCase().includes(challengeUnit(p.def, v)) ? '' : ` · ${challengeUnit(p.def, v)}`} · {plural(p.daysLeft + 1, 'day')} left</T>
          </View>
        );
      })}
    </>
  );
}
