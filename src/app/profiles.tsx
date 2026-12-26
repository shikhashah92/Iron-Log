import { View } from 'react-native';
import { addProfile, delProfile, putProfile, switchProfile } from '../model';
import { useLog, useTheme } from '../store';
import { ask, confirm } from '../io';
import { goBack } from '../components';
import { Outline } from '../board';
import { Header, IconButton, Row, Screen, T } from '../ui';
import { radius, space } from '../theme';

/** Several people on one phone: each has their own exercises, workouts and history. */
export default function Profiles() {
  const { log, update } = useLog();
  const { c } = useTheme();
  const cur = log.settings.currentProfileId;
  async function add() {
    const name = await ask('New profile name (e.g. a family member’s name)');
    if (name) { update((l) => addProfile(l, name.slice(0, 40))); goBack(); }
  }
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Profiles" right={<IconButton icon="close" label="Close" onPress={goBack} />} />
      <T v="small" style={{ marginBottom: space.md }}>Switch between people sharing this phone. Each profile has its own exercises, workouts and history.</T>
      <View style={{ borderTopWidth: 2, borderTopColor: c.text }}>
        {log.profiles.map((p, i) => (
          <Row key={p.id} title={p.name} last={i === log.profiles.length - 1}
            left={
              <View style={{ width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: p.id === cur ? c.fill : c.border, backgroundColor: p.id === cur ? c.fill : 'transparent' }}>
                <T v="fig" color={p.id === cur ? c.onFill : c.muted}>{[...p.name][0]?.toUpperCase()}</T>
              </View>
            }
            subtitle={p.id === cur ? 'Current' : 'Tap to switch'}
            onPress={p.id === cur ? undefined : () => { update((l) => switchProfile(l, p.id)); goBack(); }}
            actions={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <IconButton icon="pencil-outline" label={`Rename ${p.name}`} size={20} onPress={async () => { const n = await ask('Rename profile', p.name); if (n) update((l) => putProfile(l, p.id, { name: n.slice(0, 40) })); }} />
                {log.profiles.length > 1 && (
                  <IconButton icon="trash-outline" label={`Delete ${p.name}`} size={20} onPress={async () => {
                    if (await confirm(`Delete the profile “${p.name}”?`, 'This removes their workouts and history from this device. You can go back from Undo history.', 'Delete', true))
                      update((l) => delProfile(l, p.id));
                  }} />
                )}
              </View>
            } />
        ))}
      </View>
      <Outline title="New profile" icon="add" onPress={add} style={{ marginTop: space.xl }} />
    </Screen>
  );
}
