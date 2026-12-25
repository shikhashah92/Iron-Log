import { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, useTheme } from '../../store';
import { WorkoutBar } from '../../components';
import { MAX_WIDTH } from '../../ui';
import { TourOverlay } from '../../tour';
import { stopRest, useNow } from '../../timer';
import { backupDue, elapsed, stopwatch, type Workout } from '../../model';
import { useForgottenWorkout } from '../../workout';
import { offerUnreadable } from '../../backupActions';
import { useCloud } from '../../cloud';
import { sans } from '../../theme';

type Icon = keyof typeof Ionicons.glyphMap;
const TABS: { name: string; title: string; icon: Icon; on: Icon }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', on: 'home' },
  { name: 'workout', title: 'Train', icon: 'barbell-outline', on: 'barbell' },
  { name: 'history', title: 'History', icon: 'stats-chart-outline', on: 'stats-chart' },
  { name: 'me', title: 'Me', icon: 'person-circle-outline', on: 'person-circle' },
];

export default function TabsLayout() {
  const { c } = useTheme();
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
  useForgottenWorkout();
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
      tabBarActiveTintColor: c.accent,
      tabBarInactiveTintColor: c.muted,
      // On a wide screen the bar stays as wide as the content column above it.
      tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border, height: 70 + bottom, paddingBottom: bottom, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
      tabBarLabelPosition: 'below-icon',
      tabBarItemStyle: { paddingTop: 6, paddingBottom: 8 },
      tabBarLabelStyle: { fontSize: narrow ? 11 : 13, lineHeight: 18, fontWeight: '600', fontFamily: sans },
      // Tabs you're not on stay mounted (they keep their scroll) but are hidden, so screen readers and Tab skip them.
      // By the selected tab, not isFocused(): that's false under a modal, and a save there re-renders this and hid them all.
      sceneStyle: { backgroundColor: c.bg, display: navigation.getState().routes[navigation.getState().index]?.key === route.key ? 'flex' : 'none' },
    })}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          // A dot on Me when a backup is overdue (Settings, from Me, is where you save one).
          ...(t.name === 'me' && due ? { tabBarBadge: '', tabBarBadgeStyle: { backgroundColor: c.warnText, minWidth: 10, height: 10, borderRadius: 5, top: 4 } } : {}),
          tabBarIcon: ({ color, focused, size }) => (t.name === 'workout' && liveW ? <LiveClock w={liveW} /> : <Ionicons name={focused ? t.on : t.icon} size={size} color={color} />),
          // A workout going: Train is that workout. Its clock is the icon, its name the label, and a tap opens it.
          ...(t.name === 'workout' && liveW ? { title: liveW.name, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.accent } : {}),
        }} listeners={t.name === 'workout' && liveW ? { tabPress: (e) => { e.preventDefault(); router.push('/active'); } } : undefined} />
      ))}
    </Tabs>
    <WorkoutBar bottom={78 + bottom} />
    <TourOverlay inset={bottom} />
    </View>
  );
}

/** The running clock on the Train tab while a workout is in progress. */
function LiveClock({ w }: { w: Workout }) {
  const { c } = useTheme();
  const now = useNow(!w.pausedAt);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.brand, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      {w.pausedAt ? <Ionicons name="pause" size={10} color={c.onAccent} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.onAccent }} />}
      <Text style={{ fontFamily: sans, fontSize: 13, fontWeight: '700', color: c.onAccent, fontVariant: ['tabular-nums'] }}>{stopwatch(elapsed(w, now))}</Text>
    </View>
  );
}
