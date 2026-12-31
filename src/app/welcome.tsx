import { useEffect, useState } from 'react';
import { Animated, Image, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, useTheme } from '../store';
import { router } from 'expo-router';
import { useBackup } from '../backupActions';
import { cloudAvailable } from '../cloud';
import { GOALS, newLog, putProfile, withUnits, type Goal } from '../model';
import { setPhonePrefs } from '../phone';
import { copySummary, useCopyHere } from '../safetyCopy';
import { startTour } from '../tour';
import { isAndroid, isIOS, isNative, isStandalone, useInstall } from '../pwa';
import { Answer, Head, InstallSteps, Outline, Question, Quiet, SlabScreen, useSlab } from '../board';
import { Button, Field, Gap, Segmented, T } from '../ui';
import { sans, space } from '../theme';

type Step = 'install' | 'name' | 'goal';
const QUESTIONS: Step[] = ['name', 'goal'];
const SKIP_INSTALL = 'uplift.skipInstall';
const skipped = () => { try { return localStorage.getItem(SKIP_INSTALL) === '1'; } catch { return false; } };

/**
 * First run. In a phone's browser, installing comes first: on iPhone the Home Screen app keeps its own storage, so
 * anything set up in Safari would be left behind. Then two questions: a name (the only one needed) and what you're here
 * for (skippable), and you're in, with the tour. Birthday, gender, height and weight wait in Me until they matter.
 */
export default function Welcome() {
  const { start } = useStore();
  const { restore, bringIn, modal } = useBackup();
  const copy = useCopyHere(); // this phone was set up from a Google backup that had one
  const p = useSlab();
  const { c } = useTheme();
  const { canInstall, install } = useInstall();
  const phoneBrowser = (isIOS() || isAndroid()) && !isStandalone();
  const [step, setStep] = useState<Step>(phoneBrowser && !skipped() ? 'install' : 'name');
  const [name, setName] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [busy, setBusy] = useState(false);

  // Under the question, each step slides in from the right and fades up (a quick, springy settle).
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return enter.setValue(1);
    enter.setValue(0);
    Animated.spring(enter, { toValue: 1, useNativeDriver: false, damping: 18, stiffness: 160, mass: 0.8 }).start();
  }, [step, enter]);
  const anim = { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] };

  async function finish(goal?: Goal) {
    if (busy) return;
    setBusy(true);
    const fresh = newLog(name.trim().slice(0, 40));
    const log = withUnits(putProfile(fresh, fresh.profiles[0].id, { goal }), { weight: weightUnit, length: weightUnit === 'lb' ? 'in' : 'cm' });
    try { await start({ log, images: {} }); startTour(); } finally { setBusy(false); }
  }
  const inBrowser = () => { try { localStorage.setItem(SKIP_INSTALL, '1'); } catch { /* private mode: just go on */ } setStep('name'); };

  /** The logo on the slab: the mark and the wordmark. */
  const logo = (
    <View accessible accessibilityRole="header" accessibilityLabel="Uplift" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
      <Image source={{ uri: p.mark }} style={{ width: 36, height: 36 }} />
      <Text style={{ fontFamily: sans, fontWeight: '900', fontSize: 26, letterSpacing: -1, color: p.text }}>up<Text style={{ color: p.mint }}>lift</Text></Text>
    </View>
  );
  const kept = (text: string) => (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start', marginTop: space.xl }}>
      <Ionicons name="lock-closed" size={20} color={c.text} />
      <T style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{text}</T>
    </View>
  );

  if (step === 'install') {
    return (
      <>
        <SlabScreen label="" top={logo} slab={
          <>
            <T v="label" color={p.mint} style={{ marginTop: space.lg }}>Step 1 · before anything else</T>
            <View accessibilityRole="header" style={{ marginTop: space.xs }}><T style={p.fig(32, 44)} color={p.text}>Add Uplift to your Home Screen</T></View>
            <T style={{ marginTop: space.md, lineHeight: 24 }} color={p.muted}>
              It then opens full screen like an app, works offline at the gym, and keeps your log safe.
              {isIOS() ? ' On iPhone the Home Screen app has its own storage, so start there: what you set up here in Safari stays in Safari.' : ''}
            </T>
            {canInstall && <Button title="Install Uplift" icon="download-outline" onPress={install} style={{ marginTop: space.xl }} />}
          </>
        }>
          <Head title={canInstall ? 'Or add it by hand' : 'How to'} />
          <InstallSteps />
          {kept('No account, no sign-up. Everything you log stays on your phone.')}
          <Gap h={space.lg} />
          <Quiet title="Continue in the browser instead" onPress={inBrowser} />
          <T v="small" center>You can add it to your Home Screen later from Settings.</T>
        </SlabScreen>
        {modal}
      </>
    );
  }

  const i = QUESTIONS.indexOf(step);
  const back = () => setStep(i > 0 ? QUESTIONS[i - 1] : 'install');
  const Q = { name: 'What should we call you?', goal: 'What are you here for?' }[step];
  const hint = {
    name: 'Just a first name is fine. It’s only ever shown to you.',
    goal: 'It shapes what Uplift suggests. Change it any time in Me.',
  }[step];

  return (
    <>
      <Question step={i + 1} total={QUESTIONS.length} title={Q} hint={hint} onBack={i > 0 || phoneBrowser ? back : undefined} brand={step === 'name' ? <View style={{ marginTop: space.sm }}>{logo}</View> : undefined}>
        <Animated.View style={anim}>
          {step === 'name' && (
            <>
              {copy ? <>
                <Head title="Welcome back" rule={false} />
                <T style={{ marginBottom: space.sm }}>Your Google backup had a copy of your log: {copySummary(copy)}. Photos aren’t in it. Bringing it back also keeps the safety copy on for this phone; you can turn it off in Settings.</T>
                <Button title="Bring my log back" icon="refresh" style={{ minHeight: 60 }} onPress={async () => {
                  setPhonePrefs({ safety: true, safetyAsked: true }); // first: the question would come up as soon as the log is in
                  let done = false;
                  try { done = await bringIn({ log: copy.log }, 'Bring your log back?', 'Welcome back'); }
                  finally { if (!done) setPhonePrefs({ safety: undefined, safetyAsked: undefined }); }
                }} />
              </> : null}
              <Gap h={space.xl} />
              <Field placeholder="Your name" value={name} onChangeText={setName} autoCapitalize="words" autoFocus={!isNative} accessibilityLabel="Your name"
                onSubmitEditing={() => name.trim() && setStep('goal')} style={{ fontSize: 24, fontWeight: '800', minHeight: 64 }} returnKeyType="next" />
              <Gap h={space.md} />
              <Button title="Next" icon="arrow-forward" onPress={() => setStep('goal')} disabled={!name.trim()} style={{ minHeight: 60 }} />
              {kept(`Only on this phone. No account needed: nothing is uploaded unless you turn on ${isNative ? 'a backup' : 'Online backup'} later.`)}
              <Head title="Used Uplift before?" rule={false} />
              {isNative ? <Outline title="Bring my log from the web app" icon="swap-horizontal-outline" onPress={() => router.push('/from-web')} style={{ marginBottom: space.sm }} /> : null}
              <Outline title="Restore from a backup" onPress={restore} />
              {cloudAvailable ? <Outline title="Restore from online backup" onPress={() => router.push('/online-backup')} style={{ marginTop: space.sm }} /> : null}
            </>
          )}

          {step === 'goal' && (
            <>
              {/* Units first: tapping a goal is the last step. */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginVertical: space.lg }}>
                <T v="label">Weights in</T>
                <View style={{ flex: 1 }}><Segmented value={weightUnit} onChange={setWeightUnit} options={[{ id: 'kg', label: 'kg' }, { id: 'lb', label: 'lb' }]} /></View>
              </View>
              {GOALS.map((g) => <Answer key={g.id} icon={g.icon as keyof typeof Ionicons.glyphMap} label={g.label} disabled={busy} onPress={() => finish(g.id)} />)}
              <Gap h={space.lg} />
              <Quiet title="Skip" onPress={() => finish()} disabled={busy} />
            </>
          )}
        </Animated.View>
      </Question>
      {modal}
    </>
  );
}
