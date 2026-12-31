// The safety copy (Android app, off until the person says yes): the log without photos, in the one file Android's own backup
// may take (res/xml/data_extraction_rules.xml). Android sends it to the person's Google account, encrypted with their screen
// lock, about once a day; a new phone has it before Uplift first opens. Whether Android really did, an app can't find out.
import { useEffect, useRef, useState } from 'react';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { parseBackup, toBackupJSON } from './backup';
import { useCloud } from './cloud';
import { choose, confirm, notify } from './io';
import { dayKey, longDate, plural, type Log } from './model';
import { canCopy, getPhonePrefs, hasScreenLock, setPhonePrefs, usePhonePrefs } from './phone';
import { isNative } from './pwa';
import { useStore } from './store';

const FILE = 'safety/log.json', directory = Directory.Data;
let work: Promise<unknown> = Promise.resolve();
let dropping = false; // being emptied: don't write a new one behind it
/** Written beside it first, then swapped in, so Android never picks up half a file. */
function write(data: string) {
  const job = work.then(async () => {
    await Filesystem.writeFile({ path: 'safety/next.json', data, directory, encoding: Encoding.UTF8, recursive: true });
    await Filesystem.rename({ from: 'safety/next.json', to: FILE, directory, toDirectory: directory });
  });
  work = job.catch((e) => console.warn('Safety copy', e));
  return job;
}

export interface Copy { log: Log; at: number }
export const copySummary = (c: Copy) => `${plural(c.log.workouts.length, 'workout')}, saved ${longDate(dayKey(new Date(c.at)))}`;
/** The copy on this phone, if there's one with anything in it. */
export async function readCopy(): Promise<Copy | null> {
  if (!isNative) return null;
  await work; // it may be on its way out
  try {
    const text = (await Filesystem.readFile({ path: FILE, directory, encoding: Encoding.UTF8 })).data as string;
    const { log } = parseBackup(text);
    return hasData(log) ? { log, at: Date.parse(JSON.parse(text).exportedAt) || 0 } : null;
  } catch { return null; } // none, or emptied when it was turned off
}
const hasData = (l: Log) => l.workouts.length > 0 || l.weighIns.length > 0;

/** Mounted once, at the root: a fresh copy each time the app is left, and after changes made behind the lock screen. */
export function useSafetyCopy() {
  const { log } = useStore();
  const on = !!usePhonePrefs().safety;
  const written = useRef<Log | null>(null);
  useEffect(() => {
    // An empty log never replaces a full copy.
    if (!isNative || !on || !log || !hasData(log)) return;
    const save = () => {
      if (document.visibilityState === 'visible' || dropping || written.current === log) return;
      written.current = log;
      write(toBackupJSON(log, {})).catch(() => { written.current = null; });
    };
    save();
    document.addEventListener('visibilitychange', save);
    return () => document.removeEventListener('visibilitychange', save);
  }, [log, on]);
}

const WHAT = 'If this phone is lost or reset, your log comes back when you install Uplift on the next one.\n\n'
  + 'Android puts a copy in your own Google account, about once a day on Wi-Fi, encrypted with your screen lock. '
  + 'It has everything except photos. We never see it, and you can turn it off any time in Settings.';
/** The question. Nothing is written, so nothing can be backed up, until the answer is yes. */
export async function offerSafetyCopy(log: Log) {
  const yes = await choose('Keep a copy in your Google backup?', WHAT, 'Keep a copy', 'No thanks');
  setPhonePrefs({ safetyAsked: true }); // once answered: if the app closes first, it asks again
  if (!yes) return;
  await turnOn(log);
}
async function turnOn(log: Log) {
  try { if (hasData(log)) await write(toBackupJSON(log, {})); }
  catch (e) { return notify('Could not turn it on', (e as Error).message); }
  setPhonePrefs({ safety: true });
  notify('Safety copy is on', (await hasScreenLock() ? '' : 'This phone has no screen lock, so Android won’t make the copy until you set one.\n\n')
    + 'It also needs backup turned on in Android’s settings, under System › Backup. Uplift can’t check that for you.');
}
/** Off: the copy is emptied rather than deleted, so Android's next backup replaces the one in the Google account too. */
export async function dropSafetyCopy() {
  if (!getPhonePrefs().safety) return;
  dropping = true;
  try { await write('{}'); setPhonePrefs({ safety: undefined }); } finally { dropping = false; } // if it fails, it's still on, and says so
}
export async function toggleSafetyCopy(log: Log) {
  if (!getPhonePrefs().safety) return await canCopy() ? offerSafetyCopy(log) : notify('Not on this phone', 'It needs Android 9 or later. Save a locked backup file instead, or turn on Online backup.');
  if (!(await confirm('Turn off the safety copy?', 'The copy on this phone is removed now. The one in your Google account goes the next time Android backs up, or straight away if you delete it in Google Drive, under Backups.', 'Turn off', true))) return;
  try { await dropSafetyCopy(); } catch (e) { notify('The copy wasn’t removed', (e as Error).message); }
}

/** Ask once, after the first finished workout, on a screen where it interrupts nothing. Not if Online backup already keeps one. */
export function useSafetyQuestion(free: boolean) {
  const { log } = useStore();
  const cloud = useCloud(), prefs = usePhonePrefs();
  const due = isNative && free && cloud === null && !prefs.safety && !prefs.safetyAsked && !!log?.workouts.some((w) => !w.active) && !log.workouts.some((w) => w.active);
  const latest = useRef(log);
  useEffect(() => { latest.current = log; });
  useEffect(() => {
    if (!due) return;
    const t = setTimeout(async () => { if (await canCopy() && latest.current) offerSafetyCopy(latest.current); }, 800); // after "Backup restored" and the like
    return () => clearTimeout(t);
  }, [due]);
}
/** A copy that came with a new phone, for Welcome; or one kept from before, for Settings. */
export function useCopyHere(look = true) {
  const [copy, setCopy] = useState<Copy | null>(null);
  useEffect(() => { if (look) readCopy().then(setCopy); }, [look]);
  return look ? copy : null;
}
