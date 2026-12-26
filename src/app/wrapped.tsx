import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { fmtDur, fmtKg, fmtVolume, getEx, longDate, num, plural, today } from '../model';
import { monthName, prevMonth, wrapped } from '../fun';
import { drawWrapped, shareWrapped } from '../share';
import { useLog } from '../store';
import { notify } from '../io';
import { Confetti, goBack, Illustration } from '../components';
import { EmptyArt, figure, Figures, Head, SlabScreen, useSlab } from '../board';
import { wall } from '../rewards';
import { Wall } from './trophies';
import { Button, Gap, T } from '../ui';
import { space } from '../theme';

/** A month, wrapped (`?month=2026-09`, else last month): the story of it, and a picture to share. */
export default function WrappedScreen() {
  const { month: q } = useLocalSearchParams<{ month?: string }>();
  const { v, update } = useLog();
  const p = useSlab();
  const [now] = useState(() => today().slice(0, 7));
  const month = q && /^\d{4}-\d{2}$/.test(q) ? q : prevMonth(now);
  const r = wrapped(v, month);
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    let on = true;
    if (r) drawWrapped(v, r).then((b) => { if (on) setBlob(b); }, () => {});
    return () => { on = false; };
  }, [v, r?.month, r?.workouts]); // eslint-disable-line react-hooks/exhaustive-deps
  // Seen: the Home card for this month goes away.
  useEffect(() => { update((l) => (l.settings.wrappedSeen === month ? l : { ...l, settings: { ...l.settings, wrappedSeen: month } })); }, [month, update]);
  const label = `${monthName(month)}, wrapped`;
  if (!r) {
    return (
      <SlabScreen label={label} onClose={goBack} slab={<T style={{ ...p.fig(56, 128), marginTop: space.sm }} color={p.text}>0</T>}>
        <EmptyArt id="balasana">No workouts that month.</EmptyArt>
      </SlabScreen>
    );
  }
  const share = () => shareWrapped(v, r, blob ?? undefined).catch(() => notify('Couldn’t make the picture', 'Try again in a moment.'));
  // Only what the month had: no empty figures.
  const figs: [string, string | number][] = [];
  if (r.minutes) figs.push(['Time', fmtDur(r.minutes * 60)]);
  if (r.volume) figs.push(['Lifted', fmtVolume(r.volume, v.unit, ' ')]); else if (r.km) figs.push(['Distance', `${num(r.km)} km`]); else if (r.yoga) figs.push(['Yoga', `${r.yoga} min`]);
  if (r.bests) figs.push(['Bests', r.bests]);
  const { tracks, latest } = wall(v, v.profile.weeklyGoal ?? 0);
  const won = tracks.flatMap((t) => t.tiles).filter((t) => r.milestones.some((x) => x.id === t.id));
  return (
    <View style={{ flex: 1 }}>
      <SlabScreen label={label} onClose={goBack} slab={
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md, marginTop: space.sm }}>
            <T style={p.fig(56, 128)} color={p.text}>{r.workouts}</T>
            <View style={{ paddingBottom: p.by(4, 18), flexShrink: 1 }}>
              <T style={{ fontSize: p.by(18, 22), fontWeight: '700', letterSpacing: -0.5 }} color={p.text}>{r.workouts === 1 ? 'workout' : 'workouts'}</T>
              <T style={{ fontSize: 16 }} color={p.muted}>on {plural(r.days, 'day')}</T>
            </View>
          </View>
          {figs.length ? <Figures items={figs} /> : null}
          <Gap h={space.lg} />
          <Button title="Share my month" icon="share-social-outline" onPress={share} />
        </>
      }>
        {r.top && (
          <>
            <Head title="Most done" right={plural(r.top.sets, 'set')} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.md }}>
              <T style={{ ...figure(30), flex: 1 }}>{getEx(v, r.top.exerciseId).name}</T>
              <Illustration id={r.top.exerciseId} size={140} animate />
            </View>
          </>
        )}
        {r.heaviest && <Line k="Heaviest lift" v={getEx(v, r.heaviest.exerciseId).name} fig={fmtKg(r.heaviest.kg, v.unit)} />}
        <Line k="Best week" v={`Week of ${longDate(r.bestWeek.start)}`} fig={plural(r.bestWeek.workouts, 'workout')} />
        {r.km && r.volume ? <Line k="Distance" v="Run, walked or ridden" fig={`${num(r.km)} km`} /> : null}
        {r.yoga ? <Line k="On the mat" v="Yoga" fig={fmtDur(r.yoga * 60)} /> : null}
        {won.length ? (
          <>
            <Head title="Milestones this month" rule={false} />
            <Wall tiles={won} latest={latest} />
          </>
        ) : null}
      </SlabScreen>
      <Confetti on />
    </View>
  );
}

/** What it was on the left, how much on the right. */
function Line({ k, v, fig }: { k: string; v: string; fig: string }) {
  return (
    <>
      <Head title={k} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: space.md, paddingTop: space.md }}>
        <T style={{ fontWeight: '700', flexShrink: 1 }}>{v}</T>
        <T style={figure(28)}>{fig}</T>
      </View>
    </>
  );
}
