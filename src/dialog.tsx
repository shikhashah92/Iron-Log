// In-app dialogs (confirm / notice / menu / text prompt). The browser's own window.confirm and prompt look out of place
// in an installed app, and some embedded browsers dismiss them without asking. One at a time; extra requests queue.
// Menus, confirmations and notices are sheets at the bottom edge, in thumb reach; a text prompt stays at the top, above
// the keyboard.
import { useState, useSyncExternalStore } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './store';
import { Button, Field, MAX_WIDTH, selectAll, T } from './ui';
import { radius, space } from './theme';

interface Req {
  id: number;
  title: string; message?: string; ok: string; cancel?: string; destructive?: boolean;
  /** A menu: one button per option; resolves to its index (null when closed). */
  options?: { label: string; destructive?: boolean }[];
  input?: { value: string; placeholder?: string };
  done: (v: string | boolean | number | null) => void;
}
let queue: Req[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
function open<T>(r: Omit<Req, 'done' | 'id'>): Promise<T> {
  return new Promise((resolve) => {
    queue = [...queue, { ...r, id: ++seq, done: (v) => resolve(v as T) }];
    listeners.forEach((f) => f());
  });
}
function close(v: string | boolean | number | null) {
  const [head, ...rest] = queue;
  queue = rest;
  listeners.forEach((f) => f());
  head?.done(v);
}

export const confirmDialog = (title: string, message: string, ok = 'OK', destructive = false) =>
  open<boolean>({ title, message, ok, cancel: 'Cancel', destructive });
/** A menu of actions (e.g. an exercise's •••). Resolves to the chosen index, or null if closed. */
export const menuDialog = (title: string, options: { label: string; destructive?: boolean }[]) =>
  open<number | null>({ title, ok: '', cancel: 'Cancel', options });
/** Two answers: resolves true for `a`, false for `b` (closing the dialog counts as `b`). */
export const chooseDialog = (title: string, message: string, a: string, b: string) => open<boolean>({ title, message, ok: a, cancel: b });
/** Several answers plus Cancel: resolves to the chosen index, or null if cancelled or closed (Escape, Android back). */
export const pickDialog = (title: string, message: string, options: string[]) =>
  open<number | null>({ title, message, ok: '', cancel: 'Cancel', options: options.map((label) => ({ label })) });
export const noticeDialog = (title: string, message?: string) => open<boolean>({ title, message, ok: 'OK' }).then(() => {});
/** Resolves to the trimmed text, or null if cancelled or left empty. */
export const askDialog = (title: string, value = '', placeholder?: string) =>
  open<string | null>({ title, ok: 'Save', cancel: 'Cancel', input: { value, placeholder } })
    .then((v) => (typeof v === 'string' && v.trim() ? v.trim() : null));

/** Mounted once at the root. */
export function DialogHost() {
  const r = useSyncExternalStore(subscribe, () => queue[0] ?? null);
  return r ? <Dialog key={r.id} r={r} /> : null;
}

function Dialog({ r }: { r: Req }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets(); // the home-indicator strip in the installed app
  const [text, setText] = useState(r.input?.value ?? '');
  const ok = () => close(r.input ? text : true);
  const cancel = () => close(r.input || r.options ? null : false);
  const dismiss = r.cancel ? cancel : ok; // Escape, Android back
  const sheet = !r.input;
  // A tap outside closes a menu or a notice. Not a question with two answers: closing one picks its second answer
  // (see chooseDialog), and a stray tap must not finish a workout or discard sets.
  const tapOut = sheet && (!!r.options || !r.cancel);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View style={[{ flex: 1, backgroundColor: '#0008' }, sheet ? { justifyContent: 'flex-end' } : { padding: space.lg, paddingTop: 96 }]}>
        {tapOut && <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={dismiss} />}
        <View accessibilityRole="alert" style={[{ width: '100%', alignSelf: 'center', backgroundColor: c.bg, padding: space.xl, gap: space.md },
          sheet ? { maxWidth: MAX_WIDTH, maxHeight: '90%', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: space.lg + bottom } : { maxWidth: 420, borderRadius: radius.lg },
          sheet && !still && st.slideUp]}>
          <T v="title">{r.title}</T>
          {r.message ? <T v="small" style={{ lineHeight: 20, color: c.text }}>{r.message}</T> : null}
          {r.input && (
            <Field value={text} onChangeText={setText} placeholder={r.input.placeholder} autoFocus onFocus={selectAll}
              accessibilityLabel={r.title} onSubmitEditing={ok} returnKeyType="done" />
          )}
          {r.options ? (
            <>
              {/* Rows, not buttons: a menu is a list to read down. It scrolls when it is taller than the screen. */}
              <ScrollView style={{ flexShrink: 1, marginHorizontal: -space.xl }}>
                {r.options.map((o, i) => (
                  <Pressable key={i} accessibilityRole="button" onPress={() => close(i)}
                    style={({ pressed }) => ({ minHeight: 56, justifyContent: 'center', paddingHorizontal: space.xl, paddingVertical: space.sm,
                      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, backgroundColor: pressed ? c.chip : 'transparent' })}>
                    <T style={{ fontWeight: '600' }} color={o.destructive ? c.danger : undefined}>{o.label}</T>
                  </Pressable>
                ))}
              </ScrollView>
              <Button title={r.cancel ?? 'Cancel'} kind="secondary" onPress={cancel} />
            </>
          ) : sheet ? (
            <View style={{ gap: space.sm }}>
              <Button title={r.ok} kind={r.destructive ? 'danger' : 'primary'} onPress={ok} />
              {r.cancel && <Button title={r.cancel} kind="ghost" onPress={cancel} />}
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {r.cancel && <Button title={r.cancel} kind="ghost" onPress={cancel} />}
              <Button title={r.ok} kind="primary" onPress={ok} style={{ minWidth: 96 }} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  // Keyframes are a react-native-web style that React Native's types don't know.
  slideUp: { animationKeyframes: [{ from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } }], animationDuration: '180ms', animationTimingFunction: 'ease-out' } as ViewStyle,
});
