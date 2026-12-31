import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { isNative } from '../pwa';
import { useStore, StoreProvider, useTheme } from '../store';
import { today } from '../model';
import { confirm, notify, saveFile } from '../io';
import { Button, Gap, Screen, T } from '../ui';
import { DialogHost } from '../dialog';
import { useDailyOnlineBackup } from '../backupActions';
import { setPhonePrefs, usePhone } from '../phone';
import { useSafetyCopy } from '../safetyCopy';

/** Shown if stored data fails validation: never a dead end, never silently overwritten. */
function Recovery() {
  const { corrupt, erase } = useStore();
  const download = () => saveFile(`uplift-unreadable-${today()}.json`, corrupt!.raw, 'application/json').catch((e) => notify('Download failed', e.message));
  const fresh = async () => {
    if (await confirm('Start fresh?', 'A copy of the unreadable data is kept on this device. Download it first if you want to keep it safe elsewhere.', 'Start fresh', true)) {
      setPhonePrefs({ safety: undefined }); // the safety copy may be the last good one: stop writing over it (Settings can bring it back)
      await erase();
    }
  };
  return (
    <Screen edges={['top', 'bottom']}>
      <Gap h={48} />
      <T v="h1">We couldn’t read your data</T>
      <Gap h={12} />
      <T>Your data is still on this device. Download a copy first. Then start fresh. You can restore a backup afterwards from Settings.</T>
      <Gap h={8} />
      <T v="small">Details: {corrupt!.error}</T>
      <Gap h={24} />
      <Button title="Download my data" icon="download-outline" onPress={download} />
      <Gap h={12} />
      <Button title="Start fresh" kind="secondary" onPress={fresh} />
    </Screen>
  );
}

// A friend's challenge link opened before Uplift is set up here: keep it, and open it once there's a log (tabs layout).
try {
  if (typeof location !== 'undefined' && /\/challenge$/.test(location.pathname)) {
    const c = new URLSearchParams(location.search).get('c');
    if (c && c.length < 2000) localStorage.setItem('uplift.pendingChallenge', c);
  }
} catch { /* private mode: the link just opens normally */ }

/** Android's back button or gesture: close what's open, go back, and from the first screen leave the app running. */
function useBackButton() {
  useEffect(() => {
    if (!isNative) return;
    const sub = App.addListener('backButton', ({ canGoBack }) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
      else if (canGoBack) history.back();
      else App.minimizeApp();
    });
    return () => { sub.then((s) => s.remove()); };
  }, []);
}

function Root() {
  const { ready, log, corrupt } = useStore();
  const { c, dark } = useTheme();
  useDailyOnlineBackup();
  useBackButton();
  usePhone();
  useSafetyCopy();
  useEffect(() => {
    document.body.style.backgroundColor = c.bg;
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    // Browser/OS chrome (status bar in the installed app) follows the theme.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', c.bg));
    if (isNative) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }, [c.bg, dark]);
  // The splash in index.html plays on every launch. Lift it once its animation has finished and the data has loaded,
  // whichever is later; never hold it longer than that. The animation starts when the image arrives, not when the
  // page does: on a first visit over the network that can be a good half-second later.
  useEffect(() => {
    const el = typeof document !== 'undefined' ? document.getElementById('splash') : null;
    const img = el?.querySelector('img');
    if (!ready || !el || !img) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t: ReturnType<typeof setTimeout> | undefined;
    const lift = (startedAt: number) => {
      t = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, Math.max(0, startedAt + (reduce ? 400 : 2800) - performance.now()));
    };
    const loaded = () => lift((performance.getEntriesByName(img.currentSrc)[0] as PerformanceResourceTiming | undefined)?.responseEnd ?? performance.now());
    if (img.complete) loaded();
    else {
      img.addEventListener('load', loaded, { once: true });
      img.addEventListener('error', () => lift(-Infinity), { once: true }); // no image, nothing to wait for
    }
    return () => { clearTimeout(t); img.removeEventListener('load', loaded); };
  }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.accent} /></View>;
  if (corrupt) return <><Recovery /><DialogHost /></>;
  const modal = { presentation: 'modal' as const };
  return (
    <>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Protected guard={!!log}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="exercise" options={modal} />
        <Stack.Screen name="edit-exercise" options={modal} />
        <Stack.Screen name="picker" options={modal} />
        <Stack.Screen name="template" options={modal} />
        <Stack.Screen name="active" options={modal} />
        <Stack.Screen name="edit-workout" options={modal} />
        <Stack.Screen name="profiles" options={modal} />
        <Stack.Screen name="feeling" options={modal} />
        <Stack.Screen name="undo" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="weigh-in" options={modal} />
        <Stack.Screen name="target" options={modal} />
        <Stack.Screen name="weigh-ins" />
        <Stack.Screen name="about" options={modal} />
        <Stack.Screen name="install" options={modal} />
        <Stack.Screen name="plates" options={modal} />
        <Stack.Screen name="reorder" options={modal} />
        <Stack.Screen name="trophies" options={modal} />
        <Stack.Screen name="whats-new" options={modal} />
        <Stack.Screen name="training" options={modal} />
        <Stack.Screen name="wrapped" options={modal} />
        <Stack.Screen name="challenges" options={modal} />
        <Stack.Screen name="challenge" options={modal} />
      </Stack.Protected>
      <Stack.Protected guard={!log}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Screen name="online-backup" />
      <Stack.Protected guard={isNative}>
        <Stack.Screen name="from-web" />
      </Stack.Protected>
    </Stack>
    <DialogHost />
    </>
  );
}

/** A crash while drawing a screen: say so and offer a reload, instead of a blank page (and lift the splash so it shows). */
export function ErrorBoundary({ error }: ErrorBoundaryProps) {
  useEffect(() => { document.getElementById('splash')?.remove(); }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', color: '#888' }}>Something went wrong</Text>
      <Text style={{ color: '#888', textAlign: 'center' }}>Your data is safe on this device. Details: {error.message}</Text>
      <Pressable accessibilityRole="button" onPress={() => location.reload()} style={{ paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, backgroundColor: '#888' }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>Reload</Text>
      </Pressable>
    </View>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
