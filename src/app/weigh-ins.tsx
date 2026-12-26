import { View } from 'react-native';
import { router } from 'expo-router';
import { fmtLength, fmtWeight, fromKg, trendOf } from '../body';
import { dateWithYear, longDate, plural } from '../model';
import { useLog, useTheme } from '../store';
import { goBack } from '../components';
import { BigFig, Head, SlabScreen, useSlab } from '../figures';
import { IconButton, Row, T } from '../ui';
import { space } from '../theme';

const monthName = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** Every weigh-in, newest first, by month, each with its change on the one before; tap one to edit it. The headline is the trend's change since the first. */
export default function WeighIns() {
  const { log, v } = useLog();
  const { c } = useTheme();
  const slab = useSlab();
  const unit = log.settings.units?.weight ?? 'kg', length = log.settings.units?.length ?? 'cm';
  const asc = v.weighIns, trend = trendOf(asc);
  const list = [...asc].reverse();
  const months = [...new Set(list.map((w) => w.date.slice(0, 7)))];
  const diff = (a: number, b: number) => Math.round(fromKg(b - a, unit) * 10) / 10;
  const signed = (d: number) => (d > 0 ? `+${d}` : d === 0 ? '±0' : `−${Math.abs(d)}`);
  const change = (id: string) => { const i = asc.findIndex((x) => x.id === id); return i < 1 ? null : diff(asc[i - 1].weight, asc[i].weight); };
  // A month's change: the trend at its end against the end of the month before (or its own first weigh-in).
  const monthChange = (m: string) => {
    const end = trend.findLast((x) => x.date.slice(0, 7) === m), start = trend.findLast((x) => x.date.slice(0, 7) < m) ?? trend.find((x) => x.date.slice(0, 7) === m);
    return end && start && end !== start ? `Trend ${signed(diff(start.trend, end.trend))} ${unit}` : undefined;
  };
  const first = trend[0], last = trend[trend.length - 1];
  return (
    <SlabScreen slab={<>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -space.md }}>
        <IconButton icon="chevron-back" label="Back" color={slab.text} onPress={goBack} />
        <T v="title" color={slab.text}>Weigh-ins</T>
      </View>
      {trend.length > 1 ? <>
        <T v="label" style={{ marginTop: space.sm }} color={slab.muted}>Trend since {dateWithYear(first.date)}</T>
        <BigFig v={signed(diff(first.trend, last.trend))} unit={unit} size={slab.by(40, 72)} color={slab.text} quiet={slab.muted} />
        <T style={{ fontSize: 15, fontWeight: '700' }} color={slab.muted}>{fmtWeight(first.trend, unit)} to {fmtWeight(last.trend, unit)}</T>
      </> : null}
      <T v="small" style={{ marginTop: space.sm }} color={slab.muted}>{list.length ? `${plural(list.length, 'weigh-in')}. Tap one to change or delete it.` : 'None yet. Log your first from Me.'}</T>
    </>}>
      {months.map((m) => {
        const rows = list.filter((w) => w.date.startsWith(m));
        return (
          <View key={m}>
            <Head title={monthName(m)} right={monthChange(m)} />
            <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border }}>
              {rows.map((w, i) => {
                const d = change(w.id);
                return (
                  <Row key={w.id} title={fmtWeight(w.weight, unit)} last={i === rows.length - 1}
                    subtitle={[longDate(w.date), w.fat !== undefined ? `${w.fat}% fat` : '', w.waist ? `waist ${fmtLength(w.waist, length)}` : '', w.photo ? 'photo' : ''].filter(Boolean).join(' · ')}
                    right={d === null ? undefined : <T style={{ fontWeight: '800' }} color={d === 0 ? c.muted : c.text}>{signed(d)}</T>}
                    onPress={() => router.push({ pathname: '/weigh-in', params: { id: w.id } })} />
                );
              })}
            </View>
          </View>
        );
      })}
    </SlabScreen>
  );
}
