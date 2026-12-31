// Rest alerts in the Android app: the phone's own alarms, so the end of a rest sounds with the screen locked, when the
// page itself is paused. The countdown on screen stays src/timer.ts; this mirrors it. On the web nothing here does anything.
import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { LocalNotifications as LN } from '@capacitor/local-notifications';
import { choose, confirm, notify } from './io';
import { isNative } from './pwa';

const CHANNEL = 'rest';
const ASKED = 'uplift.restAlertsAsked';
const FIRST_ID = 9000;
/** What's scheduled or showing now. At launch: whatever an earlier run, closed mid-rest, may have left. */
let ids: number[] = Array.from({ length: 50 }, (_, i) => FIRST_ID + i);
let work: Promise<unknown> = Promise.resolve();
/** One change at a time, in order: a quick +15, +15, Skip must end with nothing scheduled. */
const next = (f: () => Promise<unknown>) => { work = work.then(f).catch((e) => console.warn('Rest alert', e)); };

async function clear() {
  if (!ids.length) return;
  const old = ids;
  ids = [];
  await LN.cancel({ notifications: old.map((id) => ({ id })) });
  await LN.removeDeliveredNotificationsById({ ids: old }); // one still showing would make the next arrive silently
}

/** What will happen, and when: replaces whatever was scheduled. An empty list clears it. */
export function setRestAlerts(alerts: { at: number; title: string; body: string }[]) {
  if (!isNative) return;
  next(async () => {
    await clear();
    const due = alerts.filter((a) => a.at > Date.now());
    if (!due.length || (await LN.checkPermissions()).display !== 'granted') return;
    // Asking for exact alarms without the permission would throw people into Android's settings mid-set.
    const exact = (await LN.checkExactNotificationSetting()).exact_alarm === 'granted';
    await LN.createChannel({ id: CHANNEL, name: 'Rest timer', description: 'When your rest or hold is over', importance: 4, visibility: 1, vibration: true });
    ids = due.map((_, i) => FIRST_ID + i);
    await LN.schedule({ notifications: due.map((a, i) => ({
      id: ids[i], title: a.title, body: a.body, channelId: CHANNEL, autoCancel: true, isExactNotification: exact, schedule: { at: new Date(a.at), allowWhileIdle: true },
    })) });
  });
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
/** Tapping an alert opens the workout. */
export function useRestAlertTap(open: () => void) {
  useEffect(() => {
    if (!isNative) return;
    const sub = LN.addListener('localNotificationActionPerformed', open);
    return () => { sub.then((s) => s.remove()); };
  }, [open]);
}
