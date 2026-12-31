import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { longDate, num, plural, putProfile, today, type ChallengeDef, type JoinedChallenge } from '../model';
import { CHALLENGES, challengeLink, challengeNum, challengeProgress, challengeUnit, readChallenge } from '../fun';
import { useLog, useTheme } from '../store';
import { confirm, notify } from '../io';
import { Share } from '@capacitor/share';
import { isNative } from '../pwa';
import { goBack } from '../components';
import { Blocks, EmptyArt, figure, Head, Outline, Quiet, SlabScreen, useSlab } from '../board';
import { Button, Field, T } from '../ui';
import { space } from '../theme';

/** Share a challenge as a link: the whole challenge is in it (and who sent it), so it needs no account or server. */
export async function shareChallenge(d: ChallengeDef, from: string) {
  const url = challengeLink({ ...d, from });
  const text = `${from} challenges you on Uplift: ${d.name}. Up for it?`;
  if (isNative) return void Share.share({ title: d.name, text, url }).catch(() => {}); // closed without sending
  try { if (navigator.share) { await navigator.share({ title: d.name, text, url }); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); notify('Link copied', 'Paste it into WhatsApp or a message.'); }
  catch { notify('Here’s the link', url); }
}

/** Your challenges (progress, days left), ones to join, and a friend's link or code to add. */
export default function Challenges() {
  const { v, update } = useLog();
  const { c } = useTheme();
  const p = useSlab();
  const iso = today();
  const joined = v.profile.challenges ?? [];
  const [code, setCode] = useState('');
  const save = (list: JoinedChallenge[]) => update((l) => putProfile(l, v.profile.id, { challenges: list }));
  const join = (id: string, def?: ChallengeDef) => { save([...joined.filter((x) => x.id !== id), { id, start: iso, ...(def ? { def } : {}) }]); };
  async function leave(j: JoinedChallenge, name: string) {
    if (await confirm(`Leave “${name}”?`, 'Your workouts stay as they are. You can join again any time (it starts over).', 'Leave', true)) save(joined.filter((x) => x.id !== j.id));
  }
  function add() {
    const d = readChallenge(code);
    if (!d) return notify('That isn’t a challenge link', 'Paste the whole link your friend sent, or its code.');
    setCode('');
    router.push({ pathname: '/challenge', params: { c: challengeLink(d).split('c=')[1] } });
  }
  const mine = joined.map((j) => ({ j, p: challengeProgress(v, j, iso)! })).filter((x) => x.p);
  const open = CHALLENGES.filter((x) => !joined.some((j) => j.id === x.id));
  // On the slab: the one running out first. The rest, finished ones included, follow.
  const now = mine.filter((x) => !x.p.completedOn && !x.p.over).sort((a, b) => a.p.daysLeft - b.p.daysLeft)[0];
  const rest = mine.filter((x) => x !== now);
  const board = ({ j, p }: (typeof mine)[number], onSlab?: boolean) =>
    <Board key={j.id} p={p} onSlab={onSlab} onShare={() => shareChallenge(p.def, v.profile.name)} onLeave={() => leave(j, p.def.name)} />;
  return (
    <SlabScreen label="Challenges" onClose={goBack} slab={now ? board(now, true) : (
      <>
        <View accessibilityRole="header" style={{ marginTop: space.sm }}><T style={p.fig(28, 38)} color={p.text}>You against the clock</T></View>
        <T style={{ marginTop: space.sm, fontSize: 16, lineHeight: 22 }} color={p.muted}>Pick one below. Your workouts count toward it automatically.</T>
      </>
    )}>
      {!mine.length ? <EmptyArt id="push-up">No challenge on the go. Join one and it shows here, a block at a time.</EmptyArt> : null}
      {rest.length ? <Head title={now ? 'Also yours' : 'Yours'} /> : null}
      {rest.map((x) => <View key={x.j.id} style={{ paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>{board(x)}</View>)}
      {open.length ? <Head title="Join one" /> : null}
      {open.map((x) => {
        const weeks = x.days % 7 === 0;
        return (
          <View key={x.id} style={{ paddingVertical: space.lg, gap: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T style={{ fontSize: 19, fontWeight: '800', letterSpacing: -0.4 }}>{x.name}</T>
                <T v="small" style={{ lineHeight: 20 }}>{x.about}</T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T style={figure(32)}>{weeks ? x.days / 7 : x.days}</T>
                <T v="label">{weeks ? (x.days === 7 ? 'week' : 'weeks') : 'days'}</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs }}>
              <Outline title="Join" icon="flag-outline" label={`Join ${x.name}`} onPress={() => join(x.id)} />
              <Quiet title="Challenge a friend" label={`Challenge a friend: ${x.name}`} onPress={() => shareChallenge(x, v.profile.name)} />
            </View>
          </View>
        );
      })}
      <Head title="Got a challenge from a friend?" rule={false} />
      <View style={{ gap: space.sm }}>
        <Field placeholder="Paste the link or code" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Challenge link or code" />
        <Button title="Add it" kind="secondary" onPress={add} disabled={!code.trim()} />
      </View>
    </SlabScreen>
  );
}

/** One of your challenges: the count as a figure, a block for each step, and the days left. */
function Board({ p, onSlab, onShare, onLeave }: { p: NonNullable<ReturnType<typeof challengeProgress>>; onSlab?: boolean; onShare: () => void; onLeave: () => void }) {
  const { v } = useLog();
  const { c } = useTheme();
  const s = useSlab();
  const fg = onSlab ? s.text : c.text, muted = onSlab ? s.muted : c.muted;
  const best = p.def.kind === 'best', size = onSlab ? s.by(40, 72) : 32;
  const show = (n: number) => (best ? challengeNum(p.def, v, n) : num(n));
  const gain = onSlab ? s.mint : c.good;
  return (
    <View style={{ gap: space.sm }}>
      <T style={onSlab ? s.fig(22, 28) : figure(20)} color={fg}>{p.def.name}</T>
      {p.def.from ? <T v="small" color={muted}>From {p.def.from}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: space.md }}>
        <T style={onSlab ? s.fig(size, size) : figure(size)} color={fg}>{show(p.done)}<T style={{ ...figure(size / (size > 60 ? 2 : 1.6)), fontWeight: '500' }} color={muted}> / {show(p.target)}</T></T>
        <T v="label" color={muted} style={{ paddingBottom: size / 9 }}>{best ? 'best so far, ' : ''}{challengeUnit(p.def, v)}</T>
      </View>
      <Blocks done={p.done} target={p.target} onSlab={onSlab} spent={p.over} />
      <T style={{ fontSize: 15, fontWeight: '700' }} color={p.completedOn ? gain : fg}>
        {p.completedOn ? `Done on ${longDate(p.completedOn)}` : p.over ? 'Time ran out' : `${plural(p.daysLeft + 1, 'day')} left`}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs, marginTop: space.xs }}>
        <Outline title="Challenge a friend" icon="share-social-outline" onPress={onShare} onSlab={onSlab} />
        <Quiet title={p.completedOn || p.over ? 'Remove' : 'Leave'} label={`${p.completedOn || p.over ? 'Remove' : 'Leave'} ${p.def.name}`} onPress={onLeave} onSlab={onSlab} />
      </View>
    </View>
  );
}
