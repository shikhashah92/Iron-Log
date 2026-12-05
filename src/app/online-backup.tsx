// Online backup (opt-in): sign in with a 6-digit email code, then a daily backup of everything except photos.
// Reachable from Settings, Home and Welcome (no data yet: a new phone restoring), so it works with or without a log.
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { parseBackup } from '../backup';
import { backupOnline } from '../backupActions';
import { backupHistory, cloudAvailable, deleteOnlineBackup, finishSetup, latestBackup, sendCode, signOut, useCloud, verifyCode, type LogRow } from '../cloud';
import { dayKey, longDate, plural, type Log } from '../model';
import { useStore, useTheme } from '../store';
import { goBack } from '../components';
import { confirm, notify } from '../io';
import { pickDialog } from '../dialog';
import { Button, Card, Field, Gap, Header, IconButton, Row, Screen, T } from '../ui';
import { space } from '../theme';

const when = (at: number) => `${longDate(dayKey(new Date(at)))}, ${new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const workouts = (l: Log) => plural(l.workouts.filter((w) => !w.active).length, 'workout');
const WHAT = 'Your profiles, workouts, exercises, templates, weigh-ins, challenges and settings. Not photos: they stay on this phone.';

export default function OnlineBackup() {
  const { log, update, start, replace } = useStore();
  const { c } = useTheme();
  const cloud = useCloud();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<LogRow[] | null>(null);

  const refresh = useCallback(() => { if (cloud) backupHistory().then(setHistory, () => setHistory([])); }, [cloud]);
  useFocusEffect(refresh);

  const run = async (fn: () => Promise<unknown>, failTitle: string) => {
    setBusy(true);
    try { await fn(); } catch (e) { notify(failTitle, (e as Error).message); } finally { setBusy(false); }
  };

  const backupNow = () => run(async () => {
    if (!log) return;
    await backupOnline(log, update);
    refresh();
    notify('Backed up', `${workouts(log)} saved online.`);
  }, 'Backup didn’t work');

  /** After signing in: restore, keep this phone's data, or make the first backup. False if the person backed out of choosing. */
  async function afterSignIn(): Promise<boolean> {
    const remote = await latestBackup();
    if (!remote) {
      if (log) { await backupOnline(log, update); notify('Online backup is on', `${workouts(log)} backed up. Uplift backs up once a day when you open it.`); }
      else notify('Signed in', 'There’s no online backup for this email yet. Set up Uplift, and it’ll back up from then on.');
      return true;
    }
    const next = parseBackup(remote.text).log;
    if (!log) {
      await start({ log: next, images: {} });
      notify('Restored', `${workouts(next)} from your online backup of ${when(remote.at)}.`);
      router.replace('/');
      return true;
    }
    const pick = await pickDialog('You already have an online backup',
      `Online, saved ${when(remote.at)}: ${workouts(next)}. On this phone: ${workouts(log)}. Which do you want to keep?`,
      ['Use online backup', 'Keep this phone’s data (replaces the online copy)']);
    if (pick === null) return false; // closed or cancelled: change nothing
    if (pick === 0) {
      await replace({ log: next }, 'Before restoring online backup');
      notify('Restored', `${workouts(next)} on this phone now. What was here before is in Undo history. Photos on this phone were kept.`);
    } else {
      await backupOnline(log, update);
      notify('Online backup is on', `This phone’s ${workouts(log)} replaced the online copy.`);
    }
    return true;
  }

  const send = () => run(async () => { await sendCode(email.trim().toLowerCase()); setSent(true); setCode(''); }, 'Couldn’t send the code');
  const verify = () => run(async () => {
    try { await verifyCode(email.trim().toLowerCase(), code.trim()); }
    catch (e) { throw new Error(/expired|invalid/i.test((e as Error).message) ? 'That code is wrong or has expired. Check it, or send a new one.' : (e as Error).message); }
    // Until the restore-or-keep choice is done, no automatic backup runs. If it fails, sign out rather than leave it half set up.
    let done: boolean;
    try { done = await afterSignIn(); } catch (e) { await signOut(); throw e; }
    if (!done) { await signOut(); return notify('Nothing changed', 'Neither copy was touched. Sign in again when you’re ready to choose.'); }
    await finishSetup();
    refresh();
  }, 'Couldn’t sign in');

  const restoreLatest = () => run(async () => {
    const remote = await latestBackup();
    if (!remote) return notify('No online backup yet', 'Back up first.');
    const next = parseBackup(remote.text).log;
    const here = log ? ` It replaces what’s on this phone now (${workouts(log)}), which is kept in Undo history. Photos on this phone are kept.` : '';
    if (!(await confirm('Restore your online backup?', `Saved ${when(remote.at)}: ${workouts(next)}.${here}`, 'Restore', !!log))) return;
    if (log) await replace({ log: next }, 'Before restoring online backup'); else { await start({ log: next, images: {} }); router.replace('/'); }
    notify('Restored', `${workouts(next)} on this phone now.`);
  }, 'Couldn’t restore');

  const stopUsing = () => update((l) => ({ ...l, settings: { ...l.settings, backupChoice: undefined } }));
  const out = async () => {
    if (!(await confirm('Sign out of online backup?', 'Uplift stops backing up from this phone. Your online backup stays, and you can sign in again any time.', 'Sign out'))) return;
    await signOut();
    if (log) stopUsing();
  };
  const del = () => run(async () => {
    if (!(await confirm('Delete your online backup?', 'This removes your backup and its history from our server, and signs you out. Your data on this phone isn’t touched. This can’t be undone.', 'Delete', true))) return;
    await deleteOnlineBackup(); // signs out too
    if (log) stopUsing();
    notify('Deleted', 'Your online backup and its history are gone from our server.');
  }, 'Couldn’t delete');

  const header = <Header title="Online backup" left={<IconButton icon="chevron-back" label="Back" onPress={goBack} />} />;
  if (!cloudAvailable) return <Screen>{header}<T>Online backup isn’t available yet.</T></Screen>;
  if (cloud === undefined) return <Screen>{header}<T v="small">Loading…</T></Screen>;

  if (!cloud) {
    return (
      <Screen>
        {header}
        <T>Keep a copy of your data online, so a lost or reset phone doesn’t lose it. It’s optional: without it, everything stays on this phone.</T>
        <Gap h={space.md} />
        <Card style={{ gap: space.sm }}>
          <T style={{ fontWeight: '600' }}>What’s backed up</T>
          <T v="small">{WHAT}</T>
          <T v="small">It’s tied to your email and backed up once a day when you open Uplift. Only you can get to it from the app. You can delete it any time.</T>
        </Card>
        <Gap />
        {!sent ? (
          <>
            <Field label="Email" value={email} onChangeText={setEmail} inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect={false}
              placeholder="you@example.com" onSubmitEditing={() => isEmail(email.trim()) && send()} returnKeyType="send" />
            <Gap h={space.md} />
            <Button title={busy ? 'Sending…' : 'Send code'} icon="mail-outline" onPress={send} disabled={busy || !isEmail(email.trim())} />
          </>
        ) : (
          <>
            <T>We sent a 6-digit code to <T style={{ fontWeight: '600' }}>{email.trim()}</T>. It’s valid for 10 minutes.</T>
            <Gap h={space.md} />
            <Field label="Code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code"
              autoFocus maxLength={6} placeholder="123456" style={{ fontSize: 24, letterSpacing: 6 }} onSubmitEditing={() => code.length === 6 && verify()} />
            <Gap h={space.md} />
            <Button title={busy ? 'Checking…' : 'Sign in'} icon="checkmark" onPress={verify} disabled={busy || code.length !== 6} />
            <Gap h={space.sm} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>
              <Button title="Send a new code" kind="ghost" onPress={send} disabled={busy} />
              <Button title="Change email" kind="ghost" onPress={() => setSent(false)} disabled={busy} />
            </View>
          </>
        )}
      </Screen>
    );
  }

  const failed = cloud.lastError && (!cloud.lastAt || cloud.lastError.at > cloud.lastAt) ? cloud.lastError : null;
  return (
    <Screen>
      {header}
      <Card style={{ gap: space.xs }}>
        <T style={{ fontWeight: '600' }}>On · {cloud.email}</T>
        <T v="small">Last backup from this phone: {cloud.lastAt ? when(cloud.lastAt) : 'not yet'}</T>
        {failed ? <T v="small" color={c.danger}>Last try didn’t work ({when(failed.at)}): {failed.message}</T> : null}
        <T v="small">{WHAT}</T>
      </Card>
      <Gap h={space.md} />
      {log ? <Button title={busy ? 'Backing up…' : 'Back up now'} icon="cloud-upload-outline" onPress={backupNow} disabled={busy} /> : null}
      <Gap h={space.sm} />
      <Button title="Restore latest backup" kind="secondary" icon="cloud-download-outline" onPress={restoreLatest} disabled={busy} />
      <T v="label" style={{ marginTop: space.lg, marginBottom: space.sm }}>Backup history</T>
      <Card pad={false} style={{ paddingHorizontal: space.lg }}>
        {history === null ? <View style={{ paddingVertical: space.lg }}><T v="small">Loading…</T></View>
          : history.length === 0 ? <View style={{ paddingVertical: space.lg }}><T v="small">No backups yet.</T></View>
          : history.map((h, i) => <Row key={h.at} title={when(h.at)} subtitle={`${Math.max(1, Math.round(h.size / 1024))} KB`} last={i === history.length - 1} />)}
      </Card>
      <T v="small" style={{ marginTop: space.sm }}>Only the latest backup is kept online. Restoring brings that one back.</T>
      <Gap />
      <Card pad={false} style={{ paddingHorizontal: space.lg }}>
        <Row title="Sign out" subtitle="Stop backing up from this phone. Your online backup stays." onPress={out} />
        <Row title="Delete online backup" subtitle="Remove it and its history from our server" onPress={del} last />
      </Card>
    </Screen>
  );
}
