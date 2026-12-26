import { useState } from 'react';
import { PanResponder, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getEx, moveExercise } from '../model';
import { useLog, useTheme } from '../store';
import { Empty, goBack } from '../components';
import { useEditWorkout } from '../workout';
import { Button, IconButton, Screen, T } from '../ui';
import { space } from '../theme';
import { ExPic, TopBar } from '../scoreboard';

const ROW = 64; // every row is this tall, so a drag of n × ROW is n places

/** Drag a workout's exercises (`?workout=`) into a new order. Each drop saves straight away. */
export default function Reorder() {
  const { workout: id = '' } = useLocalSearchParams<{ workout: string }>();
  const { v } = useLog();
  const { c } = useTheme();
  const edit = useEditWorkout(id);
  const w = v.workouts.find((x) => x.id === id);
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const n = w?.exercises.length ?? 0;
  const target = drag ? Math.max(0, Math.min(n - 1, drag.from + Math.round(drag.dy / ROW))) : -1;
  const done = <Button title="Done" kind="secondary" onPress={goBack} style={{ minHeight: 44, paddingHorizontal: space.lg }} />;
  if (!w) return <Screen><TopBar title="Reorder">{done}</TopBar><Empty>Workout not found.</Empty></Screen>;
  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar title="Reorder">{done}</TopBar>
      <T v="small" style={{ marginBottom: space.md }}>Drag an exercise by its handle, or use the arrows.</T>
      {w.exercises.map((e, i) => {
        const ex = getEx(v, e.exerciseId);
        const dragging = drag?.from === i;
        // The rows between where it started and where it would land step aside to make room.
        const shift = dragging || !drag ? 0
          : drag.from < i && i <= target ? -ROW
          : target <= i && i < drag.from ? ROW : 0;
        const inSuperset = e.group !== undefined && (w.exercises[i - 1]?.group === e.group || w.exercises[i + 1]?.group === e.group);
        return (
          <View key={`${e.exerciseId}-${i}`} style={{
            height: ROW, flexDirection: 'row', alignItems: 'center', gap: space.sm,
            backgroundColor: dragging ? c.card : c.bg, borderBottomWidth: 1, borderBottomColor: dragging ? c.text : c.border,
            ...(dragging ? { borderTopWidth: 1, borderTopColor: c.text } : {}),
            ...(inSuperset ? { borderLeftWidth: 4, borderLeftColor: c.text, paddingLeft: space.xs } : {}),
            transform: [{ translateY: dragging ? drag.dy : shift }],
            zIndex: dragging ? 1 : 0, opacity: dragging ? 0.95 : 1,
          }}>
            <Handle onMove={(dy) => setDrag(dy === null ? null : { from: i, dy })}
              onDrop={(dy) => edit((x) => moveExercise(x, i, i + Math.round(dy / ROW)))} />
            <ExPic id={e.exerciseId} size={44} />
            <T numberOfLines={2} style={{ flex: 1, minWidth: 0, fontWeight: '800', letterSpacing: -0.3, lineHeight: 20 }}>{ex.name}</T>
            {i > 0 && <IconButton icon="chevron-up" size={20} label={`Move ${ex.name} up`} onPress={() => edit((x) => moveExercise(x, i, i - 1))} />}
            {i < n - 1 && <IconButton icon="chevron-down" size={20} label={`Move ${ex.name} down`} onPress={() => edit((x) => moveExercise(x, i, i + 1))} />}
          </View>
        );
      })}
    </Screen>
  );
}

/** The grip a row is dragged by. Its PanResponder is made once: a new one mid-gesture would lose track of the drag. */
function Handle({ onMove, onDrop }: { onMove: (dy: number | null) => void; onDrop: (dy: number) => void }) {
  const { c } = useTheme();
  const cb = { onMove, onDrop };
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => cb.onMove(0),
    onPanResponderMove: (_, g) => cb.onMove(g.dy),
    onPanResponderRelease: (_, g) => { cb.onMove(null); cb.onDrop(g.dy); }, // moveExercise clamps a drop past either end
    onPanResponderTerminate: () => cb.onMove(null),
  }));
  return (
    <View {...pan.panHandlers} accessible={false}
      style={{ alignSelf: 'stretch', width: 44, alignItems: 'center', justifyContent: 'center', cursor: 'grab', touchAction: 'none' } as object}>
      <Ionicons name="reorder-three" size={26} color={c.muted} />
    </View>
  );
}
