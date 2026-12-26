// Scoreboard pieces for the screens about your numbers: the top card with the one headline figure, section heads,
// figures side by side under a rule, and a chart's key.
import type { ReactNode } from 'react';
import { ScrollView, View, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from './store';
import { MAX_WIDTH, T } from './ui';
import { radius, space } from './theme';

/**
 * The card at the top of a screen, in the look picked in Settings. Calm: the page's own card colours, so the figure leads
 * and not the block behind it. Bold: graphite in both themes, with figures up to twice the size. `mint` and `gain` are
 * only for a gain or what's due now. `by` picks a value for the look; `fig` a figure's size and weight.
 */
export function useSlab() {
  const { c, dark, bold } = useTheme();
  const by = <X,>(calm: X, loud: X): X => (bold ? loud : calm);
  return {
    ...(bold
      ? { bg: c.slab, edge: c.slab, line: c.slabSoft, text: c.onSlab, muted: c.slabMuted, soft: c.slabSoft, mint: c.brand, gain: c.brand, danger: '#FF8A8D', warn: '#F2B233' }
      : { bg: c.card, edge: c.border, line: c.border, text: c.text, muted: c.muted, soft: c.chip, mint: c.accent, gain: c.good, danger: c.danger, warn: c.warnText }),
    onText: by(c.card, c.slab), mark: dark || bold ? 'brand/mark-reversed.svg' : 'brand/mark.svg',
    bold, by, fig: (calm: number, loud: number): TextStyle => (bold ? { ...fig(loud), fontWeight: '900', letterSpacing: -0.045 * loud } : fig(calm)),
  };
}

/** A figure in a heavy weight, as tall as its line. */
export const fig = (size: number): TextStyle => ({ fontSize: size, lineHeight: Math.round(size * 1.05), fontWeight: '800', letterSpacing: -0.03 * size });
/** The biggest size (up to `max`) at which `text` fits `width`: heavy figures run about 0.62 em each. */
export const fitFig = (text: string, max: number, width: number) => Math.min(max, Math.floor(width / (Math.max(1, text.length) * 0.62)));

/** A big figure with its unit small beside it. */
export function BigFig({ v, unit, size, color, quiet }: { v: string; unit?: string; size: number; color: string; quiet: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 }}>
      <T style={fig(size)} color={color}>{v}</T>
      {unit ? <T style={{ fontSize: Math.max(16, Math.round(size * (size > 60 ? 0.28 : 0.4))), fontWeight: '800' }} color={quiet}>{unit}</T> : null}
    </View>
  );
}

/** A scrolling screen led by a full-width slab. */
export function SlabScreen({ slab, children, edges = [] }: { slab: ReactNode; children: ReactNode; edges?: 'bottom'[] }) {
  const { c } = useTheme();
  const p = useSlab();
  const column: ViewStyle = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.lg };
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: p.bg }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 180 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: p.bg, borderBottomWidth: 1, borderBottomColor: p.edge }}><View style={[column, { paddingTop: p.by(space.xs, space.sm), paddingBottom: p.by(space.lg, space.xl) }]}>{slab}</View></View>
        <View style={column}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** The same slab as a block inside a page. */
export function SlabPanel({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const p = useSlab();
  return <View style={[{ backgroundColor: p.bg, borderRadius: radius.lg, padding: space.lg }, style]}>{children}</View>;
}

/** A section's heading: small capitals, with a quiet note or a link on the right. */
export function Head({ title, right }: { title: string; right?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, marginTop: space.xl, marginBottom: space.sm, minHeight: 24 }}>
      <T v="label" color={c.text} style={{ flexShrink: 1 }}>{title}</T>
      {typeof right === 'string' ? <T v="small" style={{ flexShrink: 1, textAlign: 'right', fontSize: 13, fontWeight: '700' }}>{right}</T> : right}
    </View>
  );
}

export interface Figure { k: string; v: string; note?: string; gain?: boolean }
/** Two to four figures in a row, split by rules: value, label, and how it compares. */
export function Figures({ items, slab, style }: { items: Figure[]; slab?: boolean; style?: ViewStyle }) {
  const { c } = useTheme();
  const p = useSlab();
  const [ink, quiet, rule, gain] = slab ? [p.text, p.muted, p.line, p.gain] : [c.text, c.muted, c.border, c.good];
  const size = Math.max(...items.map((x) => x.v.length)) > 6 ? 20 : 24;
  return (
    <View style={[{ flexDirection: 'row', borderTopWidth: slab ? 1 : 2, borderTopColor: slab ? rule : ink, paddingTop: space.md }, style]}>
      {items.map((x, i) => (
        <View key={x.k} style={{ flex: 1, minWidth: 0, paddingLeft: i ? space.md : 0, paddingRight: space.xs, borderLeftWidth: i ? 1 : 0, borderLeftColor: rule }}>
          <T numberOfLines={1} style={fig(size)} color={ink}>{x.v}</T>
          <T v="label" style={{ marginTop: 4, letterSpacing: 0.6 }} color={quiet}>{x.k}</T>
          {x.note ? <T style={{ fontSize: 12, fontWeight: '700', marginTop: 2 }} color={x.gain ? gain : quiet}>{x.note}</T> : null}
        </View>
      ))}
    </View>
  );
}

/** What each mark on a chart means, drawn as it's drawn there. */
export function Legend({ items }: { items: { kind: 'dot' | 'line' | 'dash' | 'band' | 'best'; label: string; color: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: 4 }}>
      {items.map((x) => (
        <View key={x.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <svg width={18} height={10} aria-hidden>
            {x.kind === 'dot' || x.kind === 'best' ? <circle cx={9} cy={5} r={x.kind === 'best' ? 4.5 : 3} fill={x.color} />
              : x.kind === 'band' ? <rect width={18} height={10} rx={2} fill={x.color} />
              : <line x1={1} x2={17} y1={5} y2={5} stroke={x.color} strokeWidth={x.kind === 'dash' ? 2 : 3} strokeDasharray={x.kind === 'dash' ? '4 3' : undefined} />}
          </svg>
          <T v="small" style={{ fontSize: 12 }}>{x.label}</T>
        </View>
      ))}
    </View>
  );
}

/** A small line of the last few values, the latest as a dot: the shape of a lift's progress. Nothing for a single value. */
export function MiniLine({ values, color }: { values: number[]; color: string }) {
  const W = 140, H = 44, pad = 5;
  if (values.length < 2) return null;
  const mn = Math.min(...values), rg = Math.max(...values) - mn || 1;
  const xy = values.map((val, i) => [pad + (i * (W - 2 * pad)) / (values.length - 1), H - pad - ((val - mn) / rg) * (H - 2 * pad)]);
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden style={{ width: '100%', height: 'auto', display: 'block' }}>
      <polyline points={xy.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r={4} fill={color} />
    </svg>
  );
}
