import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { googleTrainingURL, trainingFile, trainingICS, trainingStart } from '../body';
import { dayKey, putProfile } from '../model';
import { useLog, useTheme } from '../store';
import { notify, saveFile } from '../io';
import { BASE, isAndroid, isIOS, isNative } from '../pwa';
import { setPhonePrefs, usePhonePrefs } from '../phone';
import { allowNotifications } from '../restAlerts';
import { goBack } from '../components';
import { figure, Head } from '../board';
import { TimeField } from '../DateField';
import { Button, Gap, Header, IconButton, Screen, T } from '../ui';
import { space } from '../theme';

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Sensible days for a weekly goal, spread out with rest between. */
const SPREAD: Record<number, number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

/**
 * Your training days. The Android app reminds you itself (src/reminders.ts); on the web they're a repeating event in your
 * own calendar: the phone reminds you, with no server involved.
 * iPhone: the app's service worker makes the event (Add to Calendar). Android: Google Calendar, pre-filled. Else: a file.
 */
export default function Training() {
  const { v, update } = useLog();
  const { c } = useTheme();
  const on = !!usePhonePrefs().train;
  const p = v.profile;
  const [days, setDays] = useState<number[]>(p.trainDays ?? SPREAD[p.weeklyGoal ?? 3]);
  const [time, setTime] = useState(p.trainTime ?? '07:00');
  const ok = /^([01]?\d|2[0-3])[:.]?[0-5]\d$/.test(time.trim());
  const hhmm = ok ? time.trim().replace(/[:.]/, '').padStart(4, '0') : '';
  const toggle = (d: number) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());

  async function add() {
    if (!days.length) return notify('Pick at least one day');
    if (!ok) return notify('Check the time', 'Pick a time for the reminder.');
    const t = `${hhmm.slice(0, 2)}:${hhmm.slice(2)}`;
    update((l) => putProfile(l, p.id, { trainDays: days, trainTime: t }));
    if (isNative) {
      if (!(await allowNotifications())) return;
      setPhonePrefs({ train: true });
      notify('Training reminders are on', `${days.map((d) => NAMES[d]).join(', ')} at ${t}. Not on a day you’ve already trained.`);
      return goBack();
    }
    const start = trainingStart(days, new Date());
    if (isIOS() && navigator.serviceWorker?.controller) { location.href = new URL(`${BASE}${trainingFile(days, hhmm, start)}`, location.origin).href; return; }
    if (isAndroid()) return void window.open(googleTrainingURL(days, hhmm, start), '_blank');
    try { await saveFile('uplift-training.ics', trainingICS(days, hhmm, dayKey(start).replace(/-/g, '')), 'text/calendar'); }
    catch (e) { notify('Could not create the reminder', (e as Error).message); }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Training reminders" right={<IconButton icon="close" label="Close" onPress={goBack} />} />
      <T v="small">{isNative ? 'A notification on your training days, unless you’ve already trained. Never more than one reminder a day. They stop if you don’t open Uplift for two weeks.'
        : 'Your training days go into your own calendar as one repeating event, so your phone reminds you. Tapping it opens Uplift.'}</T>
      <Head title="Days" rule={false} />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {NAMES.map((n, d) => {
          const on = days.includes(d);
          return (
            <Pressable key={n} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={n} onPress={() => toggle(d)}
              style={{ flex: 1, minHeight: 64, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.fill : 'transparent', borderWidth: 1.5, borderColor: on ? c.fill : c.fieldBorder }}>
              <T style={{ fontWeight: on ? '800' : '600', fontSize: 14, letterSpacing: -0.2 }} color={on ? c.onFill : c.text}>{n}</T>
            </Pressable>
          );
        })}
      </View>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: space.md }}>
        <T style={figure(32)}>{days.length}</T>
        <T>{days.length === 1 ? 'day' : 'days'} a week{p.weeklyGoal && days.length !== p.weeklyGoal ? <T color={c.muted}> · your goal is {p.weeklyGoal}</T> : null}</T>
      </View>
      <Head title="Time" rule={false} />
      <TimeField value={time} onChange={setTime} label="Reminder time" />
      <Gap />
      {isNative ? <>
        <Button title={on ? 'Save' : 'Remind me'} icon="notifications-outline" onPress={add} />
        {on ? <Button title="Turn off" kind="ghost" onPress={() => { setPhonePrefs({ train: undefined }); goBack(); }} /> : null}
      </> : <>
        <Button title="Add to my calendar" icon="calendar-outline" onPress={add} />
        <T v="small" center style={{ marginTop: space.sm, fontSize: 12 }}>Changing your days later? Add it again, then delete the old event in your calendar.</T>
      </>}
    </Screen>
  );
}
