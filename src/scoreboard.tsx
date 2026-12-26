// The Scoreboard look for Home, Train, the template preview and the picker: a top card for the one thing that
// matters now, big figures, and flat rows under small-capital headings instead of a stack of cards.
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { daysAgo, elapsed, estOneRM, bestSet, fmtSet, getEx, hasArt, historyOf, inUnit, isEmptySet, isFav, isTimed, num, plural, shortDate, stopwatch, today, toggleFav, topLoad, type Template, type View as LogView, type Workout } from './model';
import { useLog, useTheme } from './store';
import { useNow } from './timer';
import { useSlab } from './figures';
import { Illustration, openExercise, Thumb } from './components';
import { Button, IconButton, MAX_WIDTH, T } from './ui';
import { caps, font, radius, space } from './theme';

type Icon = keyof typeof Ionicons.glyphMap;

export { useSlab };
/** A figure (or a name) at any size. */
export const figure = (size: number): TextStyle => ({ fontSize: size, lineHeight: Math.round(size * 1.02), fontWeight: '800', letterSpacing: -0.03 * size });
const inner: ViewStyle = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.lg };
/** The width text has to fit in: the content column, less any padding of its own. */
export const useColumn = (pad = 0) => Math.min(MAX_WIDTH, useWindowDimensions().width) - 2 * space.lg - 2 * pad;

/** "2 days ago", or the date once it's months back. */
export function ago(day: string): string {
  const d = daysAgo(day, today());
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 60 ? `${d} days ago` : new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
/** The last time a template was done (matched by name too: a workout logged before the template was saved). */
export const lastOf = (v: LogView, t: Template) => v.workouts.find((w) => !w.active && (w.templateId === t.id || w.name === t.name));
const exerciseNames = (v: LogView, t: Template) => t.exercises.map((e) => getEx(v, e.exerciseId).name).join(', ');

/** A page that opens with a full-width slab. The strip behind the phone's status bar keeps its colour as you scroll. */
export function SlabScreen({ slab, children }: { slab: ReactNode; children: ReactNode }) {
  const { c } = useTheme();
  const p = useSlab();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: p.bg }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 180 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: p.bg, borderBottomWidth: 1, borderBottomColor: p.edge }}><View style={[inner, { paddingTop: p.by(space.xs, space.md), paddingBottom: p.by(space.md, space.lg) }]}>{slab}</View></View>
        <View style={inner}>{children}</View>
      </ScrollView>
    </View>
  );
}
/** The same slab inside a page. */
export function SlabCard({ children }: { children: ReactNode }) {
  const p = useSlab();
  return <View style={{ backgroundColor: p.bg, borderWidth: 1, borderColor: p.edge, borderRadius: radius.lg, padding: space.lg }}>{children}</View>;
}

/** The logo at the top of Home (see BrandMark). */
export function SlabBrand() {
  const p = useSlab();
  const word: TextStyle = { fontSize: 24, fontWeight: '800', letterSpacing: -0.84 };
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Uplift" style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Image source={{ uri: p.mark }} style={{ width: 32, height: 32 }} />
      <T style={word} color={p.text}>up<T style={word} color={p.mint}>lift</T></T>
    </View>
  );
}

/** A workout's name as the headline, smaller only when its longest word wouldn't fit. */
export function BigName({ name, inCard }: { name: string; inCard?: boolean }) {
  const p = useSlab(), w = useColumn(inCard ? space.lg : 0), max = inCard ? p.by(28, 56) : p.by(32, 84);
  const longest = Math.max(1, ...name.split(/\s+/).map((x) => x.length));
  // Bold is in capitals, and a long name wraps, so it steps down with the whole name too.
  const loud = Math.min(max, w / (longest * 0.74), name.length > longest ? Math.max(name.length > 24 ? 34 : 48, w / (name.length * 0.7)) : max);
  return <T numberOfLines={p.by(2, 3)} style={{ ...p.fig(Math.floor(Math.min(max, w / (longest * 0.66))), Math.floor(loud)), ...(p.bold ? { textTransform: 'uppercase' } : {}), marginTop: 4 }} color={p.text}>{name}</T>;
}

/** Why this workout is next. Small capitals only while it's short: a sentence reads better as one. */
export function SlabReason({ text }: { text: string }) {
  const p = useSlab();
  return text.length > 30 ? <T v="small" style={{ fontWeight: '700' }} color={p.mint}>{text}</T> : <T v="label" color={p.mint}>{text}</T>;
}

/** A button on the slab that isn't the main one: quiet grey, or just words (`link`). */
export function SlabButton({ title, onPress, icon, link }: { title: string; onPress: () => void; icon?: Icon; link?: boolean }) {
  const p = useSlab();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed }) => ({ minHeight: link ? 44 : 56, marginTop: link ? 4 : 0, marginBottom: link ? -space.sm : 0, borderRadius: radius.md, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, backgroundColor: link ? 'transparent' : p.soft, opacity: pressed ? 0.7 : 1 })}>
      {icon && <Ionicons name={icon} size={18} color={p.text} />}
      <T center style={{ ...caps, fontSize: link ? 13 : 15, letterSpacing: 0.6 }} color={link ? p.muted : p.text}>{title}</T>
    </Pressable>
  );
}

/** One block per set, mint once it's done. */
function Blocks({ done, total }: { done: number; total: number }) {
  const p = useSlab(), { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: total > 30 ? 1 : 3 }}>
      {Array.from({ length: total }, (_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: i < done ? c.brand : p.soft }} />)}
    </View>
  );
}

/** The workout in progress: its clock, how far along it is, the next set, and Resume. */
export function LiveSlab({ w, inCard }: { w: Workout; inCard?: boolean }) {
  const { v } = useLog();
  const p = useSlab();
  const time = stopwatch(elapsed(w, useNow(!w.pausedAt)));
  const width = useColumn(inCard ? space.lg : 0), max = inCard ? p.by(40, 64) : p.by(44, 84);
  const sets = w.exercises.flatMap((e) => e.sets), done = sets.filter((s) => s.done !== false).length;
  const at = w.exercises.find((e) => e.sets.some((s) => s.done === false));
  const j = at ? at.sets.findIndex((s) => s.done === false) : -1, set = at?.sets[j];
  // The clock shares its line with the set count, which needs about 90 px.
  const size = Math.floor(Math.min(max, (width - 92) / (time.length * 0.6)));
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name={w.pausedAt ? 'pause' : 'ellipse'} size={w.pausedAt ? 12 : 9} color={p.mint} />
        <T v="label" numberOfLines={1} style={{ flex: 1 }} color={p.mint}>{w.pausedAt ? 'Paused' : 'Live'} · {w.name}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 6 }}>
        <T style={p.fig(size, size)} color={p.text}>{time}</T>
        {sets.length ? <View style={{ alignItems: 'flex-end', paddingBottom: 6 }}>
          <T style={p.fig(22, 28)} color={p.text}>{done}<T style={{ ...p.fig(22, 28), fontWeight: '500' }} color={p.muted}>/{sets.length}</T></T>
          <T v="label" color={p.muted}>sets</T>
        </View> : null}
      </View>
      {sets.length ? <View style={{ marginTop: space.md }}><Blocks done={done} total={sets.length} /></View> : null}
      <T style={{ fontSize: 15, marginTop: space.md }} color={p.muted}>
        {!sets.length ? 'Nothing in it yet: add your first exercise.' : !at || !set ? 'All sets done: finish when you’re ready.' : <>
          Next: <T style={{ fontSize: 15, fontWeight: '700' }} color={p.text}>{getEx(v, at.exerciseId).name}</T>, set {j + 1}{isEmptySet(v, at.exerciseId, set) ? '' : ` · ${fmtSet(set, getEx(v, at.exerciseId), v.unit).replace('×', ' × ')}`}
        </>}
      </T>
      <Button title="Resume workout" icon="play" onPress={() => router.push('/active')} style={{ minHeight: p.by(52, 60), marginTop: p.by(space.md, space.lg) }} />
    </>
  );
}

/** What a template holds, for the slab: "6 exercises · Bench Press, Overhead Press, …". */
export function SlabContents({ t }: { t: Template }) {
  const { v } = useLog();
  const p = useSlab();
  return <T numberOfLines={p.by(1, 2)} style={{ fontSize: 15, lineHeight: 21, marginTop: p.by(2, space.sm) }} color={p.muted}>{plural(t.exercises.length, 'exercise')} · {exerciseNames(v, t)}</T>;
}

/** A section heading in small capitals. `right` is plain text; with `onPress` it's a button (44 px tall). */
export function Head({ title, right, onPress, label, top = space.xl, children }: { title: string; right?: string; onPress?: () => void; label?: string; top?: number; children?: ReactNode }) {
  const { c } = useTheme();
  const text = right ? <T v="label" numberOfLines={1} color={onPress ? c.text : c.muted}>{right}</T> : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 44, marginTop: top }}>
      <T v="label" numberOfLines={2} style={{ flexShrink: 1 }} color={c.text}>{title}</T>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label ?? right} onPress={onPress} style={({ pressed }) => ({ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, opacity: pressed ? 0.6 : 1 })}>
          {text}<Ionicons name="chevron-forward" size={14} color={c.muted} />
        </Pressable>
      ) : text}
      {children}
    </View>
  );
}

/**
 * Something to know or do, as one flat strip. `now`: the mint edge, for what is due. The close button sits beside the
 * tap area, never inside it.
 */
export function Notice({ label, title, text, now, onPress, a11y, onClose, closeLabel = 'Hide', children }: {
  label: string; title?: string; text?: string; now?: boolean; onPress?: () => void; a11y?: string; onClose?: () => void; closeLabel?: string; children?: ReactNode;
}) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.card, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, borderLeftWidth: 5, borderLeftColor: now ? c.brand : c.fill, marginTop: space.md, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? a11y : undefined}
          style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 56, padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <T v="label" color={title ? c.muted : c.text}>{label}</T>
            {title ? <T style={{ fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>{title}</T> : null}
            {text ? <T v="small" style={{ lineHeight: 19 }}>{text}</T> : null}
          </View>
          {onPress && <Ionicons name="arrow-forward" size={20} color={c.text} />}
        </Pressable>
        {onClose && <IconButton icon="close" size={20} label={closeLabel} color={c.muted} onPress={onClose} />}
      </View>
      {children ? <View style={{ paddingHorizontal: space.md, paddingBottom: space.md, gap: space.sm }}>{children}</View> : null}
    </View>
  );
}

/** A template in a list: tap the row to look inside, the play button to start it straight away. */
export function TemplateRow({ t, onStart, index, tag, last }: { t: Template; onStart: () => void; index?: number; tag?: string; last?: boolean }) {
  const { v } = useLog();
  const { c } = useTheme();
  const done = lastOf(v, t);
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm }, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t.name} template${tag ? `, ${tag.toLowerCase()} up` : ''}`} onPress={() => router.push({ pathname: '/template', params: { id: t.id } })}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 68, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: pressed ? 0.6 : 1 })}>
        {index !== undefined && <T style={{ width: 16, fontSize: 15, fontWeight: '800' }} color={c.muted}>{index}</T>}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <T numberOfLines={2} style={{ flexShrink: 1, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>{t.name}</T>
            {tag ? <View style={{ backgroundColor: c.fill, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 }}><T v="label" color={c.onFill}>{tag}</T></View> : null}
          </View>
          <T v="small" numberOfLines={1}>{exerciseNames(v, t) || 'No exercises yet'}</T>
          <T v="small" style={{ fontSize: 13 }}>{done ? `Last done ${ago(done.date)}` : 'Not done yet'}</T>
        </View>
      </Pressable>
      {t.exercises.length ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Start ${t.name}`} onPress={onStart}
          style={({ pressed }) => ({ width: 48, height: 48, borderRadius: radius.md, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Ionicons name="play" size={20} color={c.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** The top of a modal screen: a title that can wrap, smaller when it's long, and its buttons. */
export function TopBar({ title, children }: { title: string; children: ReactNode }) {
  const size = title.length > 32 ? 19 : title.length > 18 ? 24 : font.h1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 64, paddingTop: space.md, paddingBottom: space.sm }}>
      <T v="h1" numberOfLines={3} style={{ flex: 1, minWidth: 0, fontSize: size, lineHeight: size * 1.1, letterSpacing: -0.035 * size }}>{title}</T>
      {children}
    </View>
  );
}

/** The main button of a modal screen, kept at the thumb. */
export function Dock({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, paddingTop: space.md, paddingBottom: space.md + bottom }}>
      <View style={inner}>{children}</View>
    </View>
  );
}

/** An exercise's best estimate per session (its distance, time or reps when it has no weight): the last 12, and the latest set. */
function liftOf(v: LogView, id: string) {
  const ex = getEx(v, id), h = historyOf(v, id), last = h.at(-1), bw = v.bodyweight;
  const est = h.map((e) => inUnit(estOneRM([e], ex, bw), v.unit));
  const byWeight = ex.metric !== 'secs' && est.some((x) => x > 0);
  const byReps = !byWeight && !isTimed(ex);
  const all = byWeight ? est : byReps ? h.map((e) => Math.max(0, ...e.sets.map((s) => s.r))) : h.map((e) => topLoad(e, ex, bw));
  const unit = byWeight ? v.unit : byReps ? (ex.metric === 'secs' ? 'sec' : 'reps')
    : ex.kind === 'cardio' && last?.sets.some((s) => s.w > 0) ? 'km' : ex.yoga === 'hold' ? 'sec' : ex.yoga === 'rounds' ? 'rounds' : 'min';
  const pts = all.filter((x) => x > 0).slice(-12), now = pts.at(-1) ?? 0;
  const working = last?.sets.filter((s) => s.kind !== 'W') ?? [];
  const top = bestSet(working.length ? working : last?.sets ?? []);
  return { ex, pts, value: now ? num(unit === 'km' ? Math.round(now * 10) / 10 : Math.round(now)) : '–', unit: byWeight ? `1RM ${unit}` : unit, last: last && top ? `${fmtSet(top, ex, v.unit).replace('×', ' × ')} · ${shortDate(last.date)}` : 'Not done yet' };
}

/** An exercise's picture in a soft tile: your photo, else its drawing, else just the space, so names still line up. */
export function ExPic({ id, size }: { id: string; size: number }) {
  const { photo } = useLog();
  const { c } = useTheme();
  if (photo(id)) return <Thumb uri={photo(id)} size={size} />;
  return (
    <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: hasArt(id) ? c.chip : undefined, alignItems: 'center', justifyContent: 'center' }}>
      {hasArt(id) ? <Illustration id={id} size={size - 6} /> : null}
    </View>
  );
}

/** A lift in Home's table: its star, the last set, its line, and the figure to beat. The line ends in the gain colour at a new high. */
export function LiftRow({ id, last }: { id: string; last: boolean }) {
  const { v, update } = useLog();
  const { c } = useTheme();
  const l = liftOf(v, id), fav = isFav(v, id);
  const w = 60, h = 28, p = 5, mn = Math.min(...l.pts), rg = Math.max(...l.pts) - mn || 1;
  const xy = l.pts.map((val, i) => [p + (i * (w - 2 * p)) / Math.max(1, l.pts.length - 1), h - p - ((val - mn) / rg) * (h - 2 * p)]);
  const high = l.pts.length > 1 && l.pts.at(-1)! > Math.max(...l.pts.slice(0, -1));
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}>
      <Pressable accessibilityRole="button" aria-pressed={fav} accessibilityLabel={fav ? `Remove ${l.ex.name} from favorites` : `Add ${l.ex.name} to favorites`} onPress={() => update((x) => toggleFav(x, id))}
        style={{ width: 44, minHeight: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={fav ? 'star' : 'star-outline'} size={20} color={fav ? c.text : c.muted} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${l.ex.name}. ${l.value === '–' ? '' : `${l.value} ${l.unit}. `}Last: ${l.last}`} onPress={() => openExercise(id)}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 68, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <T numberOfLines={2} style={{ fontWeight: '800', letterSpacing: -0.3, lineHeight: 20 }}>{l.ex.name}</T>
          <T v="small" numberOfLines={1} style={{ fontSize: 13 }}>{l.last}</T>
        </View>
        {xy.length > 1 && (
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden style={{ flexShrink: 0 }}>
            <polyline points={xy.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ')} fill="none" stroke={c.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={xy.at(-1)![0]} cy={xy.at(-1)![1]} r={3.5} fill={high ? c.good : c.text} />
          </svg>
        )}
        <View style={{ minWidth: 56, alignItems: 'flex-end' }}>
          <T style={figure(22)}>{l.value}</T>
          {l.value === '–' ? null : <T v="small" style={{ fontSize: 12 }}>{l.unit}</T>}
        </View>
      </Pressable>
    </View>
  );
}
