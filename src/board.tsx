// Scoreboard pieces for the rewards, settings and first-run screens: the graphite slab for the one thing that matters,
// big figures, blocks, and flat sections under a rule.
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from './store';
import { Illustration } from './components';
import { isIOS } from './pwa';
import { blockCount, blockFill } from './rewards';
import { IconButton, MAX_WIDTH, T } from './ui';
import { caps, radius, space } from './theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Colours on the slab: graphite in light mode, darker than the page in dark mode. Always light text; `mint` is 4.5:1 here. */
const slabLight = { bg: '#1D2125', text: '#F7F7F5', muted: '#9AA0A6', soft: '#363D43' };
const slabDark: typeof slabLight = { bg: '#0F1214', text: '#F7F7F5', muted: '#9AA0A6', soft: '#2B3136' };
const MINT = '#16E29A';
export const useSlab = () => ({ ...(useTheme().dark ? slabDark : slabLight), mint: MINT });

/** Heavy figures and headlines, tight as they grow. */
export const figure = (size: number): TextStyle => ({ fontSize: size, lineHeight: Math.round(size * 1.05), fontWeight: '900', letterSpacing: -0.04 * size });

const inner: ViewStyle = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.lg };

/** A screen with the slab at the top, edge to edge, and flat sections under it. `label` names the screen. */
export function SlabScreen({ label, slab, children, onClose, onBack, top }: {
  label: string; slab: ReactNode; children?: ReactNode; onClose?: () => void; onBack?: () => void; /** Instead of the label row. */ top?: ReactNode;
}) {
  const { c } = useTheme();
  const p = useSlab();
  const { top: inset, bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Outside the scroll, so text never slides under the clock in the installed app. */}
      <View style={{ height: inset, backgroundColor: p.bg }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 96 + bottom }}>
        <View style={{ backgroundColor: p.bg }}>
          <View style={[inner, { paddingTop: space.sm, paddingBottom: space.xl }]}>
            {top ?? (
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
                {onBack && <View style={{ marginLeft: -space.md }}><IconButton icon="chevron-back" label="Back" onPress={onBack} color={p.text} /></View>}
                <View accessibilityRole="header" style={{ flex: 1 }}><T style={{ ...caps, fontSize: 13 }} color={p.text}>{label}</T></View>
                {onClose && <View style={{ marginRight: -space.md }}><IconButton icon="close" label="Close" onPress={onClose} color={p.text} /></View>}
              </View>
            )}
            {slab}
          </View>
        </View>
        <View style={inner}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** A section heading: small capitals, with a note at the right, over a rule. */
export function Head({ title, right, rule = true }: { title: string; right?: string; rule?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md, marginTop: 28, paddingBottom: space.sm },
      rule && { borderBottomWidth: 2, borderBottomColor: c.text }]}>
      <View accessibilityRole="header" style={{ flexShrink: 1 }}><T v="label" color={c.text}>{title}</T></View>
      {right ? <T v="label">{right}</T> : null}
    </View>
  );
}

/** Progress as blocks: one for each when they can be counted. Decorative: the figures beside it say the same. */
export function Blocks({ done, target, height = 22, onSlab, spent }: { done: number; target: number; height?: number; onSlab?: boolean; /** Time ran out: no longer a gain. */ spent?: boolean }) {
  const { c } = useTheme();
  const p = useSlab();
  return (
    <View aria-hidden style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: blockCount(target) }, (_, i) => (
        <View key={i} style={{ flex: 1, height, borderRadius: 3, overflow: 'hidden', backgroundColor: onSlab ? p.soft : c.border }}>
          <View style={{ height: '100%', width: `${blockFill(done, target, i) * 100}%`, backgroundColor: spent ? c.muted : MINT }} />
        </View>
      ))}
    </View>
  );
}

/** A few figures side by side, with rules between them (on the slab). */
export function Figures({ items }: { items: [string, string | number][] }) {
  const p = useSlab();
  return (
    <View style={{ flexDirection: 'row', marginTop: space.xl }}>
      {items.map(([k, v], i) => (
        <View key={k} style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, paddingRight: space.sm, paddingLeft: i ? space.md : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.soft }}>
          <T style={figure(28)} color={p.text}>{v}</T>
          <T v="label" color={p.muted} style={{ marginTop: 2 }}>{k}</T>
        </View>
      ))}
    </View>
  );
}

/** The second choice: an outline, so the mint button stays the only one. */
export function Outline({ title, icon, onPress, onSlab, label, style, disabled }: { title: string; icon?: IconName; onPress: () => void; onSlab?: boolean; disabled?: boolean; label?: string; style?: ViewStyle }) {
  const { c } = useTheme();
  const p = useSlab();
  const fg = onSlab ? p.text : c.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} onPress={onPress} disabled={disabled}
      style={({ pressed }) => [{ minHeight: 48, borderRadius: radius.md, borderWidth: 2, borderColor: fg, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }, style]}>
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <T center style={{ ...caps, fontSize: 13, letterSpacing: 0.6 }} color={fg}>{title}</T>
    </Pressable>
  );
}

/** A quiet command in small capitals (Leave, Skip): 44 px to tap, nothing drawn round it. */
export function Quiet({ title, onPress, onSlab, label, disabled }: { title: string; onPress: () => void; onSlab?: boolean; label?: string; disabled?: boolean }) {
  const { c } = useTheme();
  const p = useSlab();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} onPress={onPress} disabled={disabled}
      style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
      <T center style={{ ...caps, fontSize: 13, letterSpacing: 0.6 }} color={onSlab ? p.muted : c.muted}>{title}</T>
    </Pressable>
  );
}

/** Nothing here yet: an exercise drawing at size, and a sentence saying what will fill it. */
export function EmptyArt({ id, children }: { id: string; children: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
      <Illustration id={id} size={160} animate />
      <T center style={{ maxWidth: 320 }}>{children}</T>
    </View>
  );
}

/** One answer in a flat list (onboarding): tap to choose and move on. */
export function Answer({ label, icon, onPress, disabled, on }: { label: string; icon: IconName; onPress: () => void; disabled?: boolean; /** Set for a radio list. */ on?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole={on === undefined ? 'button' : 'radio'} aria-checked={on} accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, marginHorizontal: -space.lg, paddingHorizontal: space.lg,
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border, backgroundColor: on ? c.fill : pressed ? c.chip : 'transparent' })}>
      <Ionicons name={icon} size={24} color={on ? c.onFill : c.text} />
      <T style={{ flex: 1, fontSize: 19, fontWeight: '800', letterSpacing: -0.4 }} color={on ? c.onFill : c.text}>{label}</T>
      <Ionicons name={on ? 'checkmark' : 'arrow-forward'} size={20} color={on ? c.onFill : c.muted} />
    </Pressable>
  );
}

/** One question at a time, on the slab: how far along you are, the question, and why it's asked. */
export function Question({ step, total, title, hint, onBack, right, brand, children }: {
  step: number; total: number; title: string; hint: string; onBack?: () => void; right?: ReactNode; brand?: ReactNode; children: ReactNode;
}) {
  const p = useSlab();
  return (
    <SlabScreen label="" top={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48 }}>
        {onBack && <View style={{ marginLeft: -space.md }}><IconButton icon="chevron-back" label="Back" onPress={onBack} color={p.text} /></View>}
        <View style={{ flex: 1, flexDirection: 'row', gap: 4 }} accessibilityRole="progressbar" accessibilityLabel={`Question ${step} of ${total}`} accessibilityValue={{ min: 1, max: total, now: step }}>
          {Array.from({ length: total }, (_, k) => <View key={k} style={{ flex: 1, height: 8, borderRadius: 3, backgroundColor: k < step ? MINT : p.soft }} />)}
        </View>
        {right ?? <T v="label" color={p.muted} style={{ marginLeft: space.sm }}>{step} of {total}</T>}
      </View>
    } slab={
      <>
        {brand}
        <View accessibilityRole="header" style={{ marginTop: space.lg }}><T style={figure(38)} color={p.text}>{title}</T></View>
        <T style={{ marginTop: space.sm, fontSize: 16, lineHeight: 22 }} color={p.muted}>{hint}</T>
      </>
    }>{children}</SlabScreen>
  );
}

/** The Add to Home Screen steps for this phone (iPhone: Safari's Share menu; otherwise Chrome's ⋮ menu). */
export function InstallSteps() {
  const { c } = useTheme();
  const steps: [IconName, string][] = isIOS()
    ? [['ellipsis-horizontal', 'In Safari, tap ••• next to the address bar (on some iPhones it’s ≡), then Share. On older iPhones: the Share button, a square with an arrow.'],
      ['add-circle-outline', 'Scroll down or tap “View More”, then “Add to Home Screen”.'],
      ['checkmark-circle-outline', 'Leave “Open as Web App” on, then tap Add.'],
      ['apps-outline', 'Open Uplift from your Home Screen from now on.']]
    : [['ellipsis-vertical', 'Tap the ⋮ menu at the top right of Chrome.'],
      ['add-circle-outline', 'Tap “Add to Home screen” (or “Install app”).'],
      ['checkmark-circle-outline', 'Tap Install.'],
      ['apps-outline', 'Open Uplift from your Home Screen from now on.']];
  return steps.map(([icon, text], i) => (
    <View key={i} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
      <T style={{ ...figure(34), width: 28 }}>{i + 1}</T>
      <T style={{ flex: 1, lineHeight: 23 }}>{text}</T>
      <Ionicons name={icon} size={24} color={c.text} />
    </View>
  ));
}
