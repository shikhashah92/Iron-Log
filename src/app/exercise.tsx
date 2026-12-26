import { Image, View } from 'react-native';
import { isIOS, isStandalone } from '../pwa';
import { router, useLocalSearchParams } from 'expo-router';
import { shareChallenge } from './challenges';
import { addExercises, dateWithYear, delExercise, estOneRM, getEx, hasArt, historyOf, isCustom, inUnit, isTimed, fmtKg, MUSCLE_NAMES, musclesOf, prOf, putWorkout, startWorkout, viewOf, WEIGHT_TYPES } from '../model';
import { useLog, useTheme } from '../store';
import { BodyMap, mix } from '../bodyMap';
import { confirm, notify, pickImage } from '../io';
import { Empty, goBack, Illustration, ProgressBlock, Star, Tag } from '../components';
import { bestOf } from '../chart';
import { BigFig, fitFig, Head } from '../figures';
import { Button, Gap, IconButton, Screen, T } from '../ui';
import { radius, space } from '../theme';

/** One exercise: its drawing beside your best, your progress on it, then how to do it and what it works. */
/**
 * Open YouTube. In the iPhone Home Screen app, window.open makes a new Safari window that the YouTube app then takes
 * the link from, leaving it blank ("Search or enter website name") when you come back. So there: open the app
 * directly, and only if it isn't installed (Uplift is still showing a moment later) open the site.
 */
function watch(url: string) {
  if (isIOS() && isStandalone()) {
    location.href = url.replace(/^https:\/\//, 'youtube://');
    setTimeout(() => { if (document.visibilityState === 'visible') window.open(url, '_blank'); }, 1500);
    return;
  }
  window.open(url, '_blank', 'noopener');
}

export default function ExerciseDetail() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { v, update, photo, setImage } = useLog();
  const { c } = useTheme();
  const ex = getEx(v, id);
  const custom = isCustom(v, id);
  const pr = prOf(v, id);
  const uri = photo(id);
  const history = historyOf(v, id), logged = history.length > 0;
  const best = bestOf(v, id), oneRM = Math.round(inUnit(estOneRM(history, ex, v.bodyweight), v.unit));
  const drawing = !uri && hasArt(id);
  const muscles = musclesOf(ex);

  async function addPhoto() {
    try { const img = await pickImage(); if (img) setImage(id, img); }
    catch (e) { notify('Could not add the photo', (e as Error).message); }
  }
  /** Into the workout in progress, or a new empty one with this exercise in it. */
  function addToWorkout() {
    update((l) => {
      const started = viewOf(l).active ? l : startWorkout(l);
      const w = viewOf(started).active!;
      return putWorkout(started, addExercises(w, viewOf(started), [id]));
    });
    router.replace('/active');
  }
  async function remove() {
    if (!(await confirm('Delete this custom exercise?', 'Its logged history stays in History.', 'Delete', true))) return;
    update((l) => delExercise(l, id));
    goBack();
  }
  const cue = (title: string, items: string[], color: string) => items.length ? (
    <View style={{ gap: 4 }}>
      <T v="label" color={color}>{title}</T>
      {items.map((x, i) => <T key={i} style={{ fontSize: 15, lineHeight: 21, color: title === 'Avoid' ? c.muted : c.text }}>• {x}</T>)}
    </View>
  ) : null;

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs, paddingTop: space.md }}>
        <View style={{ flex: 1, minWidth: 0, paddingTop: space.xs }}>
          <T v="h1" numberOfLines={4} style={{ fontSize: ex.name.length > 40 ? 24 : 30, lineHeight: ex.name.length > 40 ? 28 : 34 }}>{ex.name}</T>
        </View>
        <Star id={id} />
        <IconButton icon="close" label="Close" onPress={goBack} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: space.xs }}>
        <Tag label={ex.group} />
        {ex.equip ? <Tag label={ex.equip} /> : null}
        {!isTimed(ex) && <Tag label={ex.oneDb ? 'One dumbbell' : WEIGHT_TYPES.find((t) => t.id === ex.weightType)?.unit.replaceAll('kg', v.unit) ?? ex.weightType} />}
        {custom && <Tag label="Custom" tone="accent" />}
      </View>
      <Gap h={space.md} />
      {uri ? (
        <>
          <Image source={{ uri }} accessibilityLabel={`${ex.name} reference photo`} resizeMode="cover"
            style={{ width: '100%', height: 260, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.chip }} />
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs, marginBottom: space.sm }}>
            <Button title="Replace photo" kind="ghost" onPress={addPhoto} style={{ minHeight: 44 }} />
            <Button title="Remove" kind="ghost" onPress={async () => { if (await confirm('Remove this photo?', '', 'Remove', true)) setImage(id, null); }} style={{ minHeight: 44 }} />
          </View>
        </>
      ) : null}
      {/* The drawing and your best, side by side: how it's done, and what you've done. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, borderTopWidth: 2, borderBottomWidth: 1, borderTopColor: c.text, borderBottomColor: c.border, paddingVertical: space.md }}>
        {drawing && <Illustration id={id} size={168} animate label={`${ex.name}, shown step by step`} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="label">Your best</T>
          {best ? <>
            <BigFig v={best.value} unit={best.unit} size={fitFig(best.value, drawing ? 52 : 72, drawing ? 136 : 300)} color={c.text} quiet={c.muted} />
            <T v="small" style={{ marginTop: 4 }}>{dateWithYear(best.date)}</T>
            {oneRM > 0 && pr > 0 ? <T v="small" style={{ fontWeight: '700' }} color={c.text}>Est. 1RM {oneRM} {v.unit}</T> : null}
          </> : <T v="small" style={{ marginTop: 4 }}>Nothing logged yet. Your best lands here after the first set.</T>}
        </View>
      </View>
      {drawing && <T v="small" style={{ fontSize: 12, marginTop: space.xs }}>Illustration: Workout Guide · Everkinetic · CC BY-SA 4.0</T>}
      {/* The main thing to do here, then the extras beside each other. */}
      <Button title={v.active ? `Add to ${v.active.name}` : 'Start a workout with this'} onPress={addToWorkout} style={{ marginTop: space.md }} />
      {(!uri || (ex.kind !== 'cardio' && ex.kind !== 'activity')) && <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
        {/* ponytail: a YouTube search, not picked videos: never a dead link, works for custom exercises too. */}
        {ex.kind !== 'cardio' && ex.kind !== 'activity' && <Button title="Watch how" icon="logo-youtube" kind="secondary" style={{ flex: 1, minHeight: 48, paddingHorizontal: space.sm }}
          onPress={() => watch(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} ${ex.kind === 'yoga' ? 'how to' : 'exercise form'}`)}`)} />}
        {!uri && <Button title="Your photo" icon="camera-outline" kind="secondary" onPress={addPhoto} style={{ flex: 1, minHeight: 48, paddingHorizontal: space.sm }} />}
      </View>}
      {logged && <><Head title="Progress" /><ProgressBlock v={v} id={id} /></>}
      {pr > 0 && !custom && ex.weightType !== 'bodyweight' ? (
        <Button title={`Challenge a friend to match ${fmtKg(pr, v.unit)}`} icon="flag-outline" kind="ghost" style={{ alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 44 }}
          onPress={() => shareChallenge({ name: `Match my ${fmtKg(pr, v.unit)} ${ex.name}`, kind: 'best', exerciseId: id, target: pr, days: 30 }, v.profile.name)} />
      ) : null}
      <Head title="How to do it" />
      {ex.kind === 'cardio' || ex.kind === 'activity' ? (
        <View style={{ gap: space.sm }}>
          <T v="label">Intensity, by the talk test</T>
          {[['Light', 'you could sing'], ['Moderate', 'you can talk, not sing'], ['Vigorous', 'only a few words at a time']].map(([k, d]) => (
            <T key={k} style={{ fontSize: 15 }}>• <T style={{ fontWeight: '600', fontSize: 15 }}>{k}</T>: {d}</T>
          ))}
          <T v="small">{ex.kind === 'cardio' ? 'Log time and distance; pace and calories are worked out for you.' : 'Log the time and how hard it felt; calories are worked out for you.'}</T>
        </View>
      ) : ex.setup.length || ex.exec.length || ex.avoid.length ? (
        <View style={{ gap: space.md }}>
          {cue('Set up', ex.setup, c.text)}
          {cue('Execute', ex.exec, c.text)}
          {cue('Avoid', ex.avoid, c.muted)}
          {ex.kind === 'yoga' && <T v="small">{ex.yoga === 'hold' ? 'Log rounds and how long you held each: a number on its own is seconds (30 = 0:30).' : ex.yoga === 'rounds' ? 'Log the rounds; add the time too for a calorie estimate.' : 'Log the time (a number on its own is minutes), and rounds if you count them.'}</T>}
        </View>
      ) : <Empty>No form notes for this one yet{custom ? '. Tap Edit to add some.' : '.'}</Empty>}
      {muscles && <View style={{ gap: space.sm }}>
        <Head title="Muscles it works" />
        <BodyMap fill={(k) => (muscles.main.includes(k) ? c.fill : muscles.help.includes(k) ? mix(c.border, c.fill, 0.45) : c.border)} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {muscles.main.map((k) => <Tag key={k} label={`${MUSCLE_NAMES[k]} · main`} />)}
          {muscles.help.map((k) => <Tag key={k} label={`${MUSCLE_NAMES[k]} · helper`} />)}
        </View>
        {custom && <T v="small">Not right? Tap Edit to change them.</T>}
      </View>}
      {custom && (
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          <Button title="Edit" kind="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/edit-exercise', params: { id } })} />
          <Button title="Delete" kind="danger" style={{ flex: 1 }} onPress={remove} />
        </View>
      )}

    </Screen>
  );
}
