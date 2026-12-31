// Rest alerts in the Android app: the phone's own alarms, so the end of a rest sounds with the screen locked, when the
// page itself is paused. The countdown on screen stays src/timer.ts; this mirrors it. On the web nothing here does anything.
import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications as LN } from '@capacitor/local-notifications';
import { choose, confirm, notify } from './io';
import { isNative } from './pwa';

const ASKED = 'uplift.restAlertsAsked';
interface Alert { at: number; title: string; body: string }
/** android/app/.../Countdown.kt: alarms Android can't put off, which the notifications plugin doesn't offer. */
const Countdown = registerPlugin<{ set(o: { alerts: Alert[] }): Promise<{ sounds: boolean }>; seen(): Promise<void> }>('Countdown');
let work: Promise<unknown> = Promise.resolve();
/** Whether the phone says so when a step ends: never in a browser, nor with notifications off or alarms held back. */
export let sounds = false;

/** What will happen, and when: replaces whatever was set. An empty list clears it. In order: +15, +15, Skip must end with nothing set. */
export function setRestAlerts(alerts: Alert[]) {
  if (!isNative) return;
  work = work.then(async () => { sounds = (await Countdown.set({ alerts: alerts.filter((a) => a.at > Date.now()) })).sounds; }).catch((e) => console.warn('Rest alert', e));
}

/** Take down the one showing; any still to come stay. */
export function seenRestAlert() {
  if (isNative) work = work.then(() => Countdown.seen()).catch((e) => console.warn('Rest alert', e));
}

export type AlertState = 'on' | 'late' | 'off';
export async function restAlertState(): Promise<AlertState> {
  if ((await LN.checkPermissions()).display !== 'granted') return 'off';
  return (await LN.checkExactNotificationSetting()).exact_alarm === 'granted' ? 'on' : 'late';
}
/** For reminders. False if Android says no (it only asks twice, ever), after saying where to change it. */
export async function allowNotifications(): Promise<boolean> {
  if ((await LN.requestPermissions()).display === 'granted') return true;
  notify('Notifications are off for Uplift', 'Turn them on in Android’s settings, under Apps › Uplift › Notifications. Then try again.');
  return false;
}
/** Android's two permissions, each explained first: notifications, then alarms on the second. */
export async function turnOnRestAlerts(): Promise<AlertState> {
  if ((await LN.requestPermissions()).display !== 'granted') return 'off';
  if (await restAlertState() === 'late' && await confirm('Right on time?', 'Without “Alarms & reminders”, Android can hold an alert back for minutes. On the next screen, allow it for Uplift, then come back.', 'Open settings'))
    await LN.changeExactNotificationSetting();
  return restAlertState();
}
/** Once, at the first rest. After that it's in Settings. True if alerts were turned on just now. */
export async function offerRestAlerts(): Promise<boolean> {
  if (!isNative) return false;
  try { if (localStorage.getItem(ASKED)) return false; localStorage.setItem(ASKED, '1'); } catch { return false; }
  if (await restAlertState() === 'on') return false;
  const yes = await choose('Hear it when rest is over?', 'Uplift can alert you even with the phone locked, and show your next set on the lock screen with a Done button. It all happens on this phone; nothing is sent anywhere.', 'Turn on alerts', 'Not now');
  return yes && await turnOnRestAlerts() !== 'off';
}

/** For the row in Settings; checked again when you come back from Android's settings. */
export function useRestAlerts() {
  const [state, setState] = useState<AlertState | null>(null);
  useEffect(() => {
    if (!isNative) return;
    const check = () => restAlertState().then(setState, () => {});
    check();
    const sub = App.addListener('resume', check);
    return () => { sub.then((s) => s.remove()); };
  }, []);
  return { state, turnOn: async () => setState(await turnOnRestAlerts()) };
}
