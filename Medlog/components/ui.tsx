import React, { type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import TopBar from './TopBar';

export const colors = { primary: '#007AC2', link: '#00629C', ink: '#0F2644', text: '#111827', quiet: '#4B5563', line: '#E1E7EE', bg: '#F3F6FA', danger: '#B91C1C' };

/** The two blue circles in the bottom corner of every screen. */
export const Corner = () => (
  <View style={styles.corner}><View style={styles.cornerLight} /><View style={styles.cornerDark} /></View>
);

export function Screen({ title, children, back = true, top }: { title: string; children: ReactNode; back?: boolean; top?: ReactNode }) {
  return (
    <View style={styles.screen}>
      <TopBar title={title} back={back} />
      {top}
      <View style={{ flex: 1 }}>
        <Corner />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </View>
    </View>
  );
}

export const Card = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View style={styles.card}>{!!title && <Text style={styles.cardTitle}>{title}</Text>}{children}</View>
);

export function Button({ label, onPress, busy, disabled, kind = 'primary' }: {
  label: string; onPress: () => void; busy?: boolean; disabled?: boolean; kind?: 'primary' | 'plain' | 'danger';
}) {
  const off = busy || disabled;
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={({ pressed }) => [styles.button, kind === 'plain' && styles.plain, kind === 'danger' && styles.danger, (off || pressed) && { opacity: 0.6 }]}>
      {busy ? <ActivityIndicator color={kind === 'plain' ? colors.primary : '#fff'} /> : <Text style={[styles.buttonText, kind === 'plain' && { color: colors.ink }]}>{label}</Text>}
    </Pressable>
  );
}

export const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[styles.chip, active && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: active }}>
    <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
  </Pressable>
);

export const Chips = ({ children }: { children: ReactNode }) => <View style={styles.chips}>{children}</View>;

export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <View style={styles.tabs}>
      {options.map((o) => (
        <Pressable key={o.value} style={styles.tab} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }}>
          <Text style={[styles.tabText, o.value === value && styles.tabOn]}>{o.label}</Text>
          {o.value === value && <View style={styles.tabLine} />}
        </Pressable>
      ))}
    </View>
  );
}

/** Loading, an error with a way to retry, or the content. */
export function Loaded<T>({ from, children }: { from: { data?: T; error?: string; reload: () => void }; children: (data: T) => ReactNode }) {
  if (from.data !== undefined) return <>{!!from.error && <ErrorText>{from.error}</ErrorText>}{children(from.data)}</>;
  if (from.error) return <View style={{ gap: 12 }}><ErrorText>{from.error}</ErrorText><Button kind="plain" label="حاول مرة أخرى" onPress={from.reload} /></View>;
  return <ActivityIndicator color={colors.primary} style={{ paddingVertical: 32 }} />;
}

export const ErrorText = ({ children }: { children: ReactNode }) => <Text style={styles.error} accessibilityRole="alert">{children}</Text>;
export const Quiet = ({ children }: { children: ReactNode }) => <Text style={styles.quiet}>{children}</Text>;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 48, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  // Without hiding the overflow, a browser would let the page scroll to the rest of the circles.
  corner: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', pointerEvents: 'none' },
  cornerLight: { position: 'absolute', right: -20, bottom: -140, width: 200, height: 200, borderRadius: 100, backgroundColor: '#007bc287' },
  cornerDark: { position: 'absolute', right: -90, bottom: -90, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.primary },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  plain: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#C5D0DC' },
  danger: { backgroundColor: colors.danger },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#C5D0DC', backgroundColor: '#fff' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, color: '#374151' },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  tabs: { flexDirection: 'row-reverse', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, height: 50, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 15, color: '#374151', fontWeight: '600' },
  tabOn: { color: colors.link, fontWeight: '700' },
  tabLine: { position: 'absolute', bottom: 0, height: 3, width: '46%', borderRadius: 2, backgroundColor: colors.primary },
  error: { color: colors.danger, fontSize: 15, lineHeight: 23, textAlign: 'right' },
  quiet: { color: colors.quiet, fontSize: 15, lineHeight: 23, textAlign: 'right' },
});
