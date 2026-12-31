// PWA glue: service worker (offline + instant start) and the "Install app" prompt.
import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';

/** The Android app (Capacitor), not a browser or a Home Screen web app. */
export const isNative = Capacitor.isNativePlatform();

/** Where the app is served from: "/" on its own domain (a sub-folder only if experiments.baseUrl is set). */
export const BASE = `${process.env.EXPO_BASE_URL ?? ''}/`;

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; emit(); });
  window.addEventListener('appinstalled', () => { deferred = null; emit(); });
  // Dev server rebuilds constantly; caching there would only serve stale bundles.
  // The Android app has every file in the APK: a cache would only keep old ones after an update.
  if (!__DEV__ && !isNative && 'serviceWorker' in navigator) {
    // The bundle often runs after `load` has already fired, so register right away in that case.
    const register = () => navigator.serviceWorker.register(`${BASE}sw.js`).catch(() => {});
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register);
  }
}

/** The bundle a page from the server loads, if it isn't the one running here: a new release. */
export function newBundle(html: string, running: string | null | undefined): string | null {
  const src = /src="([^"]*\/_expo\/static\/[^"]+)"/.exec(html)?.[1];
  return src && running && src !== running ? src : null;
}
/** An installed app that's resumed, not relaunched, keeps running its old code for days. Back on Home after half an hour
 *  away: move to a new release if there is one. Never during a workout, from another screen, or once you've been back a few seconds. */
export function useNewRelease(busy: boolean) {
  const left = useRef(0);
  useEffect(() => {
    if (__DEV__ || isNative) return; // the app updates through its APK
    let off = false;
    const f = async () => {
      const back = Date.now();
      if (document.visibilityState === 'hidden') { left.current = back; return; }
      if (busy || !left.current || back - left.current < 30 * 60_000) return;
      try {
        const running = document.querySelector('script[src*="/_expo/static/"]')?.getAttribute('src');
        const src = newBundle(await (await fetch(BASE, { cache: 'no-store' })).text(), running);
        if (!src || !(await fetch(src)).ok) return; // its code first (the service worker keeps it), so a weak signal can't strand the reload
      } catch { return; } // offline: the next launch or return gets it
      if (!off && location.pathname === BASE && document.visibilityState === 'visible' && Date.now() - back < 3000) location.reload();
    };
    document.addEventListener('visibilitychange', f);
    return () => { off = true; document.removeEventListener('visibilitychange', f); };
  }, [busy]);
}

export const isStandalone = () =>
  isNative || typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
// iPadOS reports itself as a Mac; a Mac with a touch screen is an iPad.
export const isIOS = () => typeof navigator !== 'undefined' && !/Android/.test(navigator.userAgent) && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const isAndroid = () => typeof navigator !== 'undefined' && /Android/.test(navigator.userAgent);

/** canInstall: the browser offered a native install prompt (Chrome/Edge/Android). iOS needs Share → Add to Home Screen. */
export function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  return {
    canInstall: !!deferred,
    async install() {
      if (!deferred) return;
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      emit();
    },
  };
}
