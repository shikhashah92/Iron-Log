import type { CapacitorConfig } from '@capacitor/cli';

// The Android app: the same web build (dist/), bundled in the APK. People's data belongs to the app id and to
// https://localhost, where Capacitor serves it. Changing either leaves everyone's log behind.
const config: CapacitorConfig = {
  appId: 'pro.getuplift.app',
  appName: 'Uplift',
  webDir: 'dist',
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_uplift', iconColor: '#12B981' } },
};
export default config;
