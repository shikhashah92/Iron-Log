import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { dateWithYear, seeNews } from '../model';
import { LATEST, RELEASES, type ChangeKind, type Release } from '../whatsNew';
import { useLog, useTheme } from '../store';
import { goBack } from '../components';
import { figure, SlabScreen, useSlab } from '../board';
import { T } from '../ui';
import { space } from '../theme';

/** Every release, newest first: the latest on the slab, the rest under it, a flat row per change. */
export default function WhatsNew() {
  const { c } = useTheme();
  const p = useSlab();
  const { update } = useLog();
  useEffect(() => { update((l) => seeNews(l, LATEST)); }, [update]);
  const KIND: Record<ChangeKind, { label: string; bg: string; fg: string }> = {
    new: { label: 'New', bg: c.fill, fg: c.onFill },
    better: { label: 'Better', bg: c.chip, fg: c.text },
    fixed: { label: 'Fixed', bg: c.warnBg, fg: c.warnText },
  };
  const [latest, ...older] = RELEASES;
  const changes = (r: Release) => r.changes.map((ch) => {
    const k = KIND[ch.kind];
    return (
      <View key={ch.title} style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
        <Ionicons name={ch.icon} size={24} color={c.text} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <T style={{ flex: 1, fontWeight: '800', letterSpacing: -0.3 }}>{ch.title}</T>
            <View style={{ backgroundColor: k.bg, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 }}><T v="label" style={{ fontSize: 11 }} color={k.fg}>{k.label}</T></View>
          </View>
          <T style={{ fontSize: 15, lineHeight: 21 }} color={c.muted}>{ch.text}</T>
        </View>
      </View>
    );
  });
  return (
    <SlabScreen label="What’s new" onClose={goBack} slab={
      <>
        <T v="label" color={p.mint} style={{ marginTop: space.md }}>Latest · {dateWithYear(latest.date)}</T>
        <View accessibilityRole="header" style={{ marginTop: space.xs }}><T style={p.fig(28, 42)} color={p.text}>{latest.title}</T></View>
        <T style={{ marginTop: space.sm, fontSize: 16 }} color={p.muted}>Everything that’s changed in Uplift, newest first.</T>
      </>
    }>
      {changes(latest)}
      {older.map((r) => (
        <View key={r.date} style={{ marginTop: 36 }}>
          <T v="label">{dateWithYear(r.date)}</T>
          <View accessibilityRole="header" style={{ marginTop: 2, paddingBottom: space.sm, borderBottomWidth: 2, borderBottomColor: c.text }}><T style={figure(22)}>{r.title}</T></View>
          {changes(r)}
        </View>
      ))}
    </SlabScreen>
  );
}
