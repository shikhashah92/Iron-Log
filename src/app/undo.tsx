import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { parseBackup } from '../backup';
import { longDate, dayKey, plural } from '../model';
import { listSnapshots, unreadableCopies, type Snapshot, type Unreadable } from '../safety';
import { bringBack } from '../backupActions';
import { useLog } from '../store';
import { goBack } from '../components';
import { confirm, notify, saveFile } from '../io';
import { EmptyArt, figure, Head } from '../board';
import { Header, IconButton, Row, Screen, T } from '../ui';
import { space } from '../theme';

const when = (at: number) => `${longDate(dayKey(new Date(at)))}, ${new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;

export default function Undo() {
  const { log, replace } = useLog();
  const [list, setList] = useState<Snapshot[] | null>(null);
  const [kept, setKept] = useState<Unreadable[]>([]);
  const refresh = useCallback(() => { listSnapshots().then(setList); unreadableCopies().then(setKept).catch(() => {}); }, []);
  useFocusEffect(refresh);

  async function restore(s: Snapshot) {
    const n = s.count;
    if (!(await confirm('Go back to this version?',
      `${when(s.at)}: ${plural(n, 'workout')}. Your current data (${plural(log.workouts.length, 'workout')}) is saved to this history first, so you can undo this too.`, 'Go back'))) return;
    try {
      await replace({ log: parseBackup(s.data).log }, 'Before going back');
      notify('Restored', `Back to ${when(s.at)}.`);
      goBack();
    } catch (e) {
      notify('Could not restore', (e as Error).message);
      refresh();
    }
  }

  return (
    <Screen>
      <Header title="Undo history" left={<IconButton icon="chevron-back" label="Back" onPress={() => goBack()} />} />
      <T v="small">Uplift keeps your last 10 versions on this device: one at the start of each day you make changes, and one before every restore or erase.</T>
      {kept.length ? (
        <>
          <Head title="Data that couldn’t be opened" />
            {kept.map((u, i) => (
              <Row key={u.key} last={i === kept.length - 1}
                title={when(u.at)} subtitle={u.log ? `Set aside by Start fresh · ${plural(u.log.workouts.length, 'workout')} · opens now` : 'Set aside by Start fresh · still can’t be opened'}
                right={<T v="small" style={{ fontWeight: '700' }}>{u.log ? 'Bring back' : 'Download'}</T>}
                onPress={async () => {
                  if (!u.log) { saveFile(`uplift-unreadable-${dayKey(new Date(u.at))}.json`, u.raw, 'application/json').catch((e) => notify('Download failed', e.message)); return; }
                  if (!(await confirm('Bring this data back?', `${plural(u.log.workouts.length, 'workout')}. Your current data (${plural(log.workouts.length, 'workout')}) is saved to Undo history first.`, 'Bring back'))) return;
                  await bringBack(u, replace); refresh();
                }} />
            ))}
        </>
      ) : null}
      {list?.length === 0 ? <EmptyArt id="stretching">No earlier versions yet. They appear after your first day of changes.</EmptyArt> : <Head title="Earlier versions" />}
      {list === null ? <T v="small" style={{ paddingVertical: space.lg }}>Loading…</T> : list.map((s, i) => (
        <Row key={`${s.at}-${i}`} last={i === list.length - 1} title={when(s.at)} subtitle={`${s.reason} · tap to go back`}
          right={<View style={{ alignItems: 'flex-end' }}><T style={figure(26)}>{s.count}</T><T v="label" style={{ fontSize: 11 }}>{s.count === 1 ? 'workout' : 'workouts'}</T></View>} onPress={() => restore(s)} />
      ))}
    </Screen>
  );
}
