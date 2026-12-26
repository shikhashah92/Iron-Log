import { View } from 'react-native';
import { useLog } from '../store';
import { useBackup } from '../backupActions';
import { isAndroid, isIOS, isStandalone, useInstall } from '../pwa';
import { goBack } from '../components';
import { figure, Head, InstallSteps, Outline, SlabScreen, useSlab } from '../board';
import { Banner, Button, Gap, T } from '../ui';
import { space } from '../theme';

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
/** Instagram, Facebook, Gmail… open links in their own browser, which can't add to the Home Screen. */
const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|GSA\/|WhatsApp|Snapchat/.test(ua);

/** How to add Uplift to the Home Screen, for this phone (iPhone or Android), with the one-tap install where offered. */
export default function Install() {
  const { log } = useLog();
  const p = useSlab();
  const { canInstall, install } = useInstall();
  const backup = useBackup();
  const ios = isIOS();
  const hasData = log.workouts.length > 0 || log.weighIns.length > 0;
  const standalone = isStandalone(), oneTap = canInstall && !standalone && !inAppBrowser;
  return (
    <SlabScreen label="Install" onClose={goBack} slab={
      <>
        <View accessibilityRole="header" style={{ marginTop: space.sm }}><T style={figure(28)} color={p.text}>Add to Home Screen</T></View>
        <T style={{ marginTop: space.md, lineHeight: 24 }} color={p.muted}>Uplift then opens like an app: full screen, works offline, and your data is less likely to be cleared by the browser.</T>
        {oneTap && <Button title="Install Uplift" icon="download-outline" onPress={async () => { await install(); goBack(); }} style={{ marginTop: space.xl }} />}
      </>
    }>
      {standalone || inAppBrowser ? <Gap h={space.xl} /> : null}
      {standalone ? <Banner tone="warn" text="You’re already using the Home Screen app." /> : inAppBrowser ? (
        <Banner text={`This is another app’s built-in browser, which can’t add to the Home Screen. Open this page in ${ios ? 'Safari' : 'Chrome'} first (look for “Open in browser” in its menu).`} />
      ) : (
        <>
          <Head title={oneTap ? 'Or do it by hand' : 'How to'} />
          <InstallSteps />
          {!ios && !isAndroid() && <T v="small" style={{ marginTop: space.md }}>On a computer: use the install button at the right of the address bar.</T>}
        </>
      )}
      {ios && hasData && !standalone && (
        <>
          <Head title="Bring your data with you" />
          <T style={{ marginVertical: space.md, lineHeight: 24 }}>On iPhone the Home Screen app keeps its own storage, apart from Safari. Save a backup here first, then open the new app and choose “Restore from a backup”.</T>
          <Outline title="Save a backup first" icon="shield-checkmark-outline" onPress={backup.exportLocked} />
        </>
      )}
      {backup.modal}
    </SlabScreen>
  );
}
