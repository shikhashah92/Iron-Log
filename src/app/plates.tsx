import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BAR, inUnit, num, PLATES, platesFor } from '../model';
import { useLog, useTheme } from '../store';
import { goBack } from '../components';
import { figure, SlabScreen, useSlab } from '../board';
import { Field, Gap, Segmented, selectAll, T } from '../ui';
import { space } from '../theme';

// Competition plate colours, so the picture matches the plates on the rack. A lb plate looks like its nearest kg one (45 lb ≈ 20 kg).
const COLOUR = ['#D93A3A', '#2F6FDB', '#E8C12E', '#2FA35B', '#F2F2F2', '#3A3A3A', '#B8BCC2'];
const HEIGHT = [150, 150, 132, 112, 84, 70, 58];
const look = (u: 'kg' | 'lb', p: number) => PLATES[u].indexOf(p as never) + (u === 'lb' ? 1 : 0);
const BARS = { kg: ['20', '15', '10'], lb: ['45', '35', '15'] } as const;

/** Which plates to load on each side for a barbell weight (`?kg=`, in kg), in the person's unit and on the bar they pick. */
export default function Plates() {
  const { kg } = useLocalSearchParams<{ kg?: string }>();
  const p = useSlab(), { c } = useTheme();
  const u = useLog().v.unit;
  const [text, setText] = useState(kg && Number(kg) > 0 ? num(inUnit(Number(kg), u)) : u === 'lb' ? '135' : '60');
  const [bar, setBar] = useState<string>(String(BAR[u]));
  const total = parseFloat(text.replace(',', '.'));
  const b = Number(bar);
  const ok = Number.isFinite(total) && total > 0;
  const { side, left } = ok ? platesFor(total, b, PLATES[u]) : { side: [], left: 0 };
  const smallest = PLATES[u].at(-1)!;
  const problem = !ok ? 'Enter a weight.' : total < b ? `That’s less than the bar (${b} ${u}) on its own.` : '';
  return (
    <SlabScreen label="Plate calculator" onClose={goBack} slab={
      // The answer, above the keyboard. A fixed height, so nothing jumps as you type.
      <View style={{ minHeight: 312 }}>
        {problem ? <View style={{ flex: 1, justifyContent: 'center' }}><T style={figure(28)} color={p.text}>{problem}</T></View> : (
          <>
            <T v="label" color={p.mint} style={{ marginTop: space.sm }}>Each side</T>
            {/* One end of the bar: the sleeve, its plates (heaviest on the inside), the collar, then the bar towards the middle. */}
            <View accessibilityRole="image" accessibilityLabel={side.length ? `Each side: ${side.map((x) => `${num(x)} ${u}`).join(', ')}` : 'Just the bar'}
              style={{ flexDirection: 'row', alignItems: 'center', height: 170, marginVertical: space.sm, marginRight: -space.lg, overflow: 'hidden' }}>
              <View style={{ width: 24, height: 22, backgroundColor: p.muted, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
              {[...side].reverse().map((x, i) => (
                <View key={i} style={{ width: look(u, x) <= 3 ? 26 : 18, flexShrink: 1, minWidth: 4, height: HEIGHT[look(u, x)], marginLeft: i ? 2 : 0, borderRadius: 4, backgroundColor: COLOUR[look(u, x)], borderWidth: 1, borderColor: 'rgba(127,127,127,0.6)' }} />
              ))}
              <View style={{ width: 12, height: 44, backgroundColor: p.muted, borderRadius: 3, marginLeft: 2 }} />
              <View style={{ flex: 1, minWidth: 24, height: 14, backgroundColor: p.muted }} />
            </View>
            <T style={figure(side.length > 4 ? 24 : 28)} color={p.text}>{side.length ? side.map((x) => num(x)).join(' + ') : 'Just the bar'}</T>
            {side.length ? <T style={{ marginTop: space.xs, fontSize: 15 }} color={p.muted}>{u} on each side, heaviest first, on a {b} {u} bar.</T> : null}
            {left > 0 ? <T style={{ marginTop: space.sm, fontSize: 15, fontWeight: '600' }} color={c.warnText}>{num(left)} {u} can’t be made with standard plates (the smallest is {smallest} {u} a side). The nearest is {num(total - left)} {u}.</T> : null}
          </>
        )}
      </View>
    }>
      <Gap h={space.xl} />
      <Field label={`Total on the bar (${u})`} value={text} onChangeText={setText} inputMode="decimal" onFocus={selectAll} style={{ ...figure(34), minHeight: 68 }} />
      <Gap h={space.md} />
      <Segmented value={bar} onChange={setBar} options={BARS[u].map((x, i) => ({ id: x, label: i ? `${x} ${u}` : `${x} ${u} bar` }))} />
      <T v="small" style={{ marginTop: space.lg }}>{u === 'kg' ? 'Plates: 25 red · 20 blue · 15 yellow · 10 green · 5 · 2.5 · 1.25 kg.' : 'Plates: 45 · 35 · 25 · 10 · 5 · 2.5 lb.'} Clips aren’t counted.</T>
    </SlabScreen>
  );
}
