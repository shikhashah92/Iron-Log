// The app tour: a card over the real screens, one tab at a time, pointing at that tab. Shown once after onboarding;
// Settings > App tour runs it again.
import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { isNative } from './pwa';
import { useTheme } from './store';
import { Outline, Quiet, useSlab } from './board';
import { Button, MAX_WIDTH, T } from './ui';
import { radius, space } from './theme';

type Step = { tab: number; icon: keyof typeof Ionicons.glyphMap; title: string; body: string };
const TAB_PATHS = ['/', '/workout', '/history', '/me'] as const;
export const STEPS: Step[] = [
  { tab: 0, icon: 'lock-closed-outline', title: 'Welcome to Uplift', body: `A quick look around. Everything you log stays on this phone. Nothing is uploaded unless you turn on ${isNative ? 'a backup' : 'Online backup'} in Settings.` },
  { tab: 0, icon: 'home-outline', title: 'Home', body: 'Today at a glance: start your next workout in one tap, see this week’s numbers, and get a nudge when a weigh-in or a backup is due.' },
  { tab: 1, icon: 'barbell-outline', title: 'Train', body: 'Templates, plans and quick starts, plus the exercise library with drawings and how-to steps. During a workout this tab is its clock: tap it to jump back.' },
  { tab: 2, icon: 'stats-chart-outline', title: 'History', body: 'Every workout with its time and estimated calories, and each exercise’s progress over time. Edit, delete, or save one as a template.' },
  { tab: 3, icon: 'person-circle-outline', title: 'Me', body: 'Weigh-ins, your smoothed trend, a target weight with a planned curve, measurements and progress photos.' },
  { tab: 3, icon: 'shield-checkmark-outline', title: 'Keep a backup', body: 'Settings (the gear in Me) saves a backup file to your own Files or Drive, and imports from Strong. You can replay this tour and contact us from there too.' },
];

// One tour at a time, for the whole app: a tiny external store (no provider needed).
let step: number | null = null;
const subs = new Set<() => void>();
const set = (s: number | null) => { step = s; subs.forEach((f) => f()); };
/** Ending the tour (Done or Skip) goes back to Home, where you start your first workout. */
const end = () => { set(null); router.navigate('/'); };
export const startTour = () => set(0);
const useStep = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => step, () => null);

/** Rendered by the tabs layout, over everything. `inset`: the home-indicator space under the 70px tab bar. */
export function TourOverlay({ inset }: { inset: number }) {
  const { c } = useTheme();
  const p = useSlab();
  const i = useStep();
  const s = i === null ? null : STEPS[i];
  useEffect(() => { if (s) router.navigate(TAB_PATHS[s.tab]); }, [s]);
  if (!s || i === null) return null;
  const last = i === STEPS.length - 1;
  const pct = `${((s.tab + 0.5) / TAB_PATHS.length) * 100}%` as const;
  return (
    <View style={{ position: 'absolute', inset: 0 }} accessibilityViewIsModal>
      <Pressable accessible={false} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={end} />
      {/* Ring on the tab this step is about. */}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: inset + 5, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', height: 60 }}>
        <View style={{ position: 'absolute', left: pct, marginLeft: -30, width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: c.accent }} />
      </View>
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: 70 + inset + space.lg, alignItems: 'center' }}>
        <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 520, backgroundColor: p.bg, borderRadius: radius.lg, borderWidth: 1, borderColor: p.soft, padding: space.lg, boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View aria-hidden style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
              {STEPS.map((x, k) => <View key={x.title} style={{ flex: 1, height: 8, borderRadius: 3, backgroundColor: k <= i ? c.brand : p.soft }} />)}
            </View>
            <T v="label" color={p.muted}>{i + 1} of {STEPS.length}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg }}>
            <T style={{ ...p.fig(24, 34), flex: 1 }} color={p.text}>{s.title}</T>
            <Ionicons name={s.icon} size={28} color={p.text} />
          </View>
          <T style={{ marginTop: space.sm, fontSize: 16, lineHeight: 23 }} color={p.text}>{s.body}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
            {last ? null : <View style={{ marginLeft: -space.md }}><Quiet title="Skip" label="Skip the tour" onPress={end} onSlab /></View>}
            <View style={{ flex: 1 }} />
            {i > 0 && <Outline title="Back" onPress={() => set(i - 1)} onSlab style={{ minHeight: 52 }} />}
            <Button title={last ? 'Start logging' : 'Next'} onPress={() => (last ? end() : set(i + 1))} style={{ paddingHorizontal: space.xl }} />
          </View>
        </View>
      </View>
    </View>
  );
}
