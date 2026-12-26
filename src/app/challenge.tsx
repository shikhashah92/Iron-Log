import { useEffect } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getEx, num, plural, putProfile, today } from '../model';
import { challengeId, challengeNum, challengeUnit, readChallenge } from '../fun';
import { useLog } from '../store';
import { goBack } from '../components';
import { EmptyArt, figure, Figures, Outline, SlabScreen, useSlab } from '../board';
import { Button, Gap, T } from '../ui';
import { space } from '../theme';

export const PENDING = 'uplift.pendingChallenge';

/** A friend's challenge from a link (`?c=`): what it asks, and Accept. Nothing is sent back: it only lives on this phone. */
export default function ChallengeInvite() {
  const { c: code = '' } = useLocalSearchParams<{ c?: string }>();
  const { v, update } = useLog();
  const p = useSlab();
  useEffect(() => { try { localStorage.removeItem(PENDING); } catch { /* fine */ } }, []);
  const d = readChallenge(`?c=${code}`);
  if (!d) {
    return (
      <SlabScreen label="Challenge" onClose={goBack} slab={<View accessibilityRole="header" style={{ marginTop: space.sm }}><T style={figure(28)} color={p.text}>That link didn’t open</T></View>}>
        <EmptyArt id="stretching">This link doesn’t hold a challenge Uplift can read. Ask your friend to send it again.</EmptyArt>
      </SlabScreen>
    );
  }
  const id = challengeId(d);
  const already = v.profile.challenges?.some((x) => x.id === id);
  const unit = challengeUnit(d, v);
  const what = d.kind === 'workouts' ? `${num(d.target)} workouts of any kind`
    : d.kind === 'days' ? `${getEx(v, d.exerciseId!).name} on ${plural(d.target, 'day')}`
    : d.kind === 'daily' ? `${num(d.perDay!)} ${unit} of ${getEx(v, d.exerciseId!).name} a day, on ${plural(d.target, 'day')}`
    : d.kind === 'total' ? `${num(d.target)} ${unit} of ${getEx(v, d.exerciseId!).name} in all`
    : `one set of ${getEx(v, d.exerciseId!).name} at ${challengeNum(d, v, d.target)} ${unit} or more`;
  function accept() {
    update((l) => putProfile(l, v.profile.id, { challenges: [...(v.profile.challenges ?? []).filter((x) => x.id !== id), { id, start: today(), def: d! }] }));
    router.replace('/challenges');
  }
  return (
    <SlabScreen label="A challenge for you" onClose={goBack} slab={
      <>
        {d.from ? <T v="label" color={p.mint} style={{ marginTop: space.md }}>From {d.from}</T> : null}
        <View accessibilityRole="header" style={{ marginTop: space.sm }}><T style={figure(28)} color={p.text}>{d.name}</T></View>
        <Figures items={[[unit, challengeNum(d, v, d.target)], [d.days === 1 ? 'day to do it' : 'days to do it', d.days]]} />
        <T style={{ marginTop: space.lg, marginBottom: space.xl, lineHeight: 24 }} color={p.muted}>The task: {what}, within {plural(d.days, 'day')} of accepting.</T>
        {already ? <Outline title="See my challenges" onSlab onPress={() => router.replace('/challenges')} /> : <Button title="Accept the challenge" icon="checkmark" onPress={accept} />}
      </>
    }>
      <Gap />
      {already ? <T center>You’ve already accepted this one.</T> : <Button title="Not now" kind="ghost" onPress={goBack} />}
      <T v="small" center style={{ marginTop: space.md }}>It stays on this phone. {d.from ?? 'Your friend'} won’t see your progress unless you share it.</T>
    </SlabScreen>
  );
}
