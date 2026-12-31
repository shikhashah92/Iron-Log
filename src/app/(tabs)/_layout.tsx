import { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { router, Tabs, usePathname } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, useTheme } from '../../store';
import { WorkoutBar } from '../../components';
import { MAX_WIDTH, T } from '../../ui';
import { TourOverlay } from '../../tour';
import { useOpenedAt } from '../../phone';
import { useRestAlertTap } from '../../restAlerts';
import { stopRest, useNow, useRest } from '../../timer';
import { backupDue, elapsed, stopwatch, today, upNext, viewOf, type Workout } from '../../model';
import { useForgottenWorkout, useWorkoutFlow } from '../../workout';
import { offerUnreadable } from '../../backupActions';
import { useSafetyQuestion } from '../../safetyCopy';
import { useCloud } from '../../cloud';
import { caps, sans } from '../../theme';

type Icon = keyof typeof Ionicons.glyphMap;
const TABS: { name: string; title: string; icon: Icon; on: Icon }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', on: 'home' },
  { name: 'workout', title: 'Train', icon: 'barbell-outline', on: 'barbell' },
  { name: 'history', title: 'History', icon: 'stats-chart-outline', on: 'stats-chart' },
  { name: 'me', title: 'Me', icon: 'person-circle-outline', on: 'person-circle' },
];

const openLive = () => { if (!location.pathname.endsWith('/active')) router.push('/active'); };

/** From a notification or the icon's shortcuts: the screen it's about. */
const openAt = (screen: string) => {
  if (screen === 'active') openLive();
  else if (screen === 'home') router.dismissTo('/');
  else if ((screen === 'weigh-in' || screen === 'weigh-ins') && !location.pathname.endsWith(`/${screen}`)) router.push(`/${screen}`);
};

export default function TabsLayout() {
  const { c } = useTheme();
  const p = { bg: c.slab, soft: c.slabSoft, text: c.onSlab, muted: c.slabMuted, mint: c.brand };
  const narrow = useWindowDimensions().width < 360; // e.g. iPhone SE: smaller labels so "Exercises" fits
  const { bottom } = useSafeAreaInsets(); // home-indicator space in the installed app; 0 in a browser tab
  const { log, replace } = useStore();
  const liveW = log?.workouts.find((w) => w.active && w.profileId === log.settings.currentProfileId);
  const live = !!liveW;
  // A new person: onboarding's second step (optional), then the tour.
  const pending = !!log?.settings.setupPending;
  const due = useCloud() === null && !!log && backupDue(log); // as in Me
  useEffect(() => { if (pending) router.push({ pathname: '/about', params: { first: '1' } }); }, [pending]);
  // The rest timer belongs to the workout in progress: once it's saved, discarded or deleted, the timer goes too.
  useEffect(() => { if (!live) stopRest(); }, [live]);
  useRestAlertTap(openLive);
  const { start } = useWorkoutFlow();
  useOpenedAt((screen) => {
    if (pending) return; // setup comes first
    if (screen !== 'start') openAt(screen);
    else if (live) openLive();
    else start(upNext(viewOf(log!), today()).templateId);
  });
  useForgottenWorkout();
  useSafetyQuestion(['/', '/workout', '/history', '/me'].includes(usePathname()) && !pending);
  // Data "Start fresh" set aside because it wouldn't open: offer it back once this version can read it.
  useEffect(() => { if (!pending) offerUnreadable(replace).catch(() => {}); }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  // A challenge link that arrived before setup (see the root layout): open it now.
  useEffect(() => {
    if (pending) return;
    let c: string | null = null;
    try { c = localStorage.getItem('uplift.pendingChallenge'); } catch { /* fine */ }
    if (c && !location.pathname.endsWith('/challenge')) router.push({ pathname: '/challenge', params: { c } });
  }, [pending]);
  return (
    <View style={{ flex: 1 }}>
    <Tabs screenOptions={({ navigation, route }) => ({
      headerShown: false,
      // A graphite bar, light and dark. The tab you're on is white (chosen, not "do this"); mint is the workout in progress.
      tabBarActiveTintColor: p.text,
      tabBarInactiveTintColor: p.muted,
      // On a wide screen the bar stays as wide as the content column above it.
      tabBarStyle: { backgroundColor: p.bg, borderTopColor: p.soft, height: 70 + bottom, paddingBottom: bottom, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
      tabBarLabelPosition: 'below-icon',
      tabBarItemStyle: { paddingTop: 6, paddingBottom: 8 },
      tabBarLabelStyle: { ...caps, fontSize: 11, letterSpacing: narrow ? 0.4 : 0.9, lineHeight: 18, fontFamily: sans },
      // Tabs you're not on stay mounted (they keep their scroll) but are hidden, so screen readers and Tab skip them.
      // By the selected tab, not isFocused(): that's false under a modal, and a save there re-renders this and hid them all.
      sceneStyle: { backgroundColor: c.bg, display: navigation.getState().routes[navigation.getState().index]?.key === route.key ? 'flex' : 'none' },
    })}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          // A dot on Me when a backup is overdue (Settings, from Me, is where you save one).
          ...(t.name === 'me' && due ? { tabBarBadge: '', tabBarBadgeStyle: { backgroundColor: '#F2B233', minWidth: 10, height: 10, borderRadius: 5, top: 4 } } : {}),
          tabBarIcon: ({ color, focused, size }) => (t.name === 'workout' && liveW ? <LiveClock w={liveW} /> : <Ionicons name={focused ? t.on : t.icon} size={size} color={color} />),
          // A workout going: Train is that workout. Its clock is the icon, its name the label, and a tap opens it.
          // The label colours itself: a tint set here would colour every tab while Train is open.
          ...(t.name === 'workout' && liveW ? { title: liveW.name, tabBarLabel: () => <T v="label" numberOfLines={1} style={{ fontSize: 11, lineHeight: 18, letterSpacing: narrow ? 0.4 : 0.9 }} color={p.mint}>{liveW.name}</T> } : {}),
        }} listeners={t.name === 'workout' && liveW ? { tabPress: (e) => { e.preventDefault(); router.push('/active'); } } : undefined} />
      ))}
    </Tabs>
    <NextBar bottom={78 + bottom} />
    <TourOverlay inset={bottom} />
    </View>
  );
}

/** What's next in the workout. Home's slab already says it, so there it shows only for the rest countdown. */
function NextBar({ bottom }: { bottom: number }) {
  const home = usePathname() === '/', resting = useRest() !== null;
  return home && !resting ? null : <WorkoutBar bottom={bottom} />;
}

/** The running clock on the Train tab while a workout is in progress. */
function LiveClock({ w }: { w: Workout }) {
  const { c } = useTheme();
  const now = useNow(!w.pausedAt);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.brand, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      {w.pausedAt ? <Ionicons name="pause" size={10} color={c.onAccent} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.onAccent }} />}
      <Text style={{ fontFamily: sans, fontSize: 13, fontWeight: '900', color: c.onAccent, fontVariant: ['tabular-nums'] }}>{stopwatch(elapsed(w, now))}</Text>
    </View>
  );
}
