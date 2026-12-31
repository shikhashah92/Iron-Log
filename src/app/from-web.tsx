// Android app: bringing a log over from the web app. The app can't see the browser's storage, so it starts empty.
// Reachable from Welcome (no log yet) and Settings.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { useBackup } from '../backupActions';
import { cloudAvailable } from '../cloud';
import { goBack } from '../components';
import { figure, Head, SlabScreen, useSlab } from '../board';
import { useStore } from '../store';
import { Button, Gap, T } from '../ui';
import { space } from '../theme';

const Steps = ({ all }: { all: string[] }) => all.map((text, i) => (
  <View key={i} style={{ flexDirection: 'row', gap: space.md, paddingTop: space.md }}>
    <T style={{ ...figure(28), width: 24 }}>{i + 1}</T>
    <T style={{ flex: 1, lineHeight: 24 }}>{text}</T>
  </View>
));

export default function FromWeb() {
  const { log } = useStore();
  const { restore, modal } = useBackup();
  const p = useSlab();
  const [had] = useState(!!log), focused = useIsFocused();
  // First run: once the log is in, there's nothing left to do here.
  useEffect(() => { if (!had && log && focused) router.replace('/'); }, [had, log, focused]);
  return (
    <>
      <SlabScreen label="From the web app" onBack={goBack} slab={
        <>
          <View accessibilityRole="header" style={{ marginTop: space.sm }}><T style={p.fig(30, 38)} color={p.text}>Bring your log over</T></View>
          <T style={{ marginTop: space.sm, lineHeight: 24 }} color={p.muted}>This app can’t see what you logged in the web app, so it needs a copy.{cloudAvailable ? ' There are two ways; pick one.' : ''} Nothing is removed from the web app.</T>
        </>
      }>
        {cloudAvailable ? <>
          <Head title="With Online backup" right="Without photos" />
          <T style={{ marginTop: space.md, lineHeight: 24 }}>Quickest. It brings everything except photos.</T>
          <Steps all={[
            'In the web app: Settings › Online backup. Sign in with your email, or tap Back up now if it’s already on.',
            'Here: sign in with the same email.',
          ]} />
          <Gap h={space.lg} />
          {/* In place of this page, so Back from Home doesn't return here. */}
          <Button title="Use Online backup" icon="cloud-download-outline" onPress={() => router.replace('/online-backup')} />
        </> : null}
        <Head title="With a backup file" right="With photos" />
        <T style={{ marginTop: space.md, lineHeight: 24 }}>Brings everything, photos too.</T>
        <Steps all={[
          'In the web app: Settings › Back up now (“Save a backup file” if Online backup is on). Choose a passphrase and save the file to this phone or Google Drive.',
          'Here: choose that file and type the passphrase.',
        ]} />
        <Gap h={space.lg} />
        <Button title="Choose a backup file" kind={cloudAvailable ? 'secondary' : 'primary'} icon="document-outline" onPress={restore} />
        <Head title="After that" />
        <T style={{ marginTop: space.md, lineHeight: 24 }}>
          Log only in this app: the two don’t stay in step.{cloudAvailable ? ' If Online backup is on in the web app, sign out of it there, or the two will keep replacing each other’s backup.' : ''}
        </T>
      </SlabScreen>
      {modal}
    </>
  );
}
