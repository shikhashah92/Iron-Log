import { Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { longDate, shortDate } from '../model';
import { wall, type Tile } from '../rewards';
import { useLog, useTheme } from '../store';
import { notify } from '../io';
import { goBack } from '../components';
import { Blocks, figure, Head, SlabScreen, useSlab } from '../board';
import { T } from '../ui';
import { radius, space } from '../theme';

/** Every milestone as a wall: earned ones solid (the newest in mint), the rest an outline filling up. */
export default function Trophies() {
  const { v } = useLog();
  const p = useSlab();
  const goal = v.profile.weeklyGoal ?? 0;
  const { tracks, total, got, latest, next } = wall(v, goal);
  return (
    <SlabScreen label="Trophies" onClose={goBack} slab={
      <>
        <T style={{ ...p.fig(44, 88), marginTop: space.sm }} color={p.text}>{got}<T style={{ ...p.fig(24, 40), fontWeight: '500' }} color={p.muted}> / {total}</T></T>
        <T style={{ fontSize: 16 }} color={p.muted}>earned. Worked out from your log, on this phone.</T>
        {next ? (
          <View style={{ marginTop: p.by(space.lg, space.xl), gap: space.sm }}>
            <T v="label" color={p.mint}>{got ? 'Closest' : 'First up'}</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: space.md }}>
              <T style={p.fig(20, 24)} color={p.text}>{next.title}</T>
              <T style={{ fontSize: 15 }} color={p.muted}>{next.label}</T>
            </View>
            <Blocks done={next.done * next.at} target={next.at} onSlab />
          </View>
        ) : null}
      </>
    }>
      {tracks.map((t) => (
        <View key={t.track}>
          <Head title={t.label} right={t.got === t.tiles.length ? 'All done' : `${t.got} of ${t.tiles.length}`} rule={false} />
          <Wall tiles={t.tiles} latest={latest} />
        </View>
      ))}
      {!goal ? <T v="small" style={{ marginTop: space.xl }}>Set a weekly goal on Home to unlock the weekly-goal trophies.</T> : null}
    </SlabScreen>
  );
}

/** Trophies three across. A tap says what it's for. */
export function Wall({ tiles, latest }: { tiles: Tile[]; latest?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {tiles.map((t) => {
        const newest = t.id === latest;
        const bg = !t.date ? 'transparent' : newest ? c.brand : c.fill;
        const fg = !t.date ? c.muted : newest ? c.onAccent : c.onFill;
        const about = t.date ? `Earned ${longDate(t.date)}` : `Not yet: ${t.label}`;
        return (
          <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.title}. ${t.detail} ${about}`} onPress={() => notify(t.title, `${t.detail}\n\n${about}`)}
            style={({ pressed }) => ({ width: `calc((100% - ${2 * space.sm}px) / 3)` as `${number}%`, minHeight: 128, borderRadius: radius.md, padding: space.sm + 2, justifyContent: 'space-between', opacity: pressed ? 0.7 : 1,
              backgroundColor: bg, borderWidth: 1.5, borderColor: t.date ? bg : c.border })}>
            <Ionicons name={t.icon as keyof typeof Ionicons.glyphMap} size={20} color={fg} />
            <View>
              <T numberOfLines={1} style={figure(t.figure.length < 4 ? 32 : t.figure.length < 6 ? 24 : 19)} color={fg}>{t.figure}</T>
              <T numberOfLines={1} style={{ fontSize: 13, fontWeight: '700' }} color={fg}>{t.unit}</T>
              {t.date ? <T numberOfLines={1} style={{ fontSize: 12, marginTop: 4 }} color={fg}>{shortDate(t.date)}</T> : (
                <View style={{ height: 6, borderRadius: 2, backgroundColor: c.border, marginTop: 10, marginBottom: 4, overflow: 'hidden' }}>
                  <View style={{ width: `${t.done * 100}%`, height: '100%', backgroundColor: c.brand }} />
                </View>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
