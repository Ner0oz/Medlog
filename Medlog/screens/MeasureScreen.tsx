import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MeasuringTips from '../components/MeasuringTips';
import { Button, Card, Chip, Chips, colors, ErrorText, Quiet, Screen, Tabs } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { describeError } from '../services/api';
import { showMessage } from '../services/dialogs';
import { hydrateMetrics } from '../services/metricsCache';
import { CAN_SAVE_SENSOR_READINGS, measureBloodPressure, measureGlucose, SIMULATED } from '../services/sensors';
import { VitalsService } from '../services/vitals';
import { bloodPressureStatus, glucoseStatus, type GlucoseContext, type VitalType } from '../utils/readings';

type Field = { key: 'value1' | 'value2' | 'value3'; label: string; min: number; max: number; optional?: boolean };
const FIELDS: Record<VitalType, Field[]> = {
  BloodPressure: [
    { key: 'value1', label: 'الانقباضي (العلوي)', min: 50, max: 280 },
    { key: 'value2', label: 'الانبساطي (السفلي)', min: 30, max: 180 },
    { key: 'value3', label: 'النبض (اختياري)', min: 25, max: 250, optional: true },
  ],
  BloodSugar: [{ key: 'value1', label: 'سكر الدم', min: 20, max: 600 }],
};
const CONTEXTS: { value: GlucoseContext; label: string }[] = [
  { value: 'random', label: 'عشوائي' }, { value: 'after_eating', label: 'بعد الأكل بساعتين' }, { value: 'fasting', label: 'صائم' },
];
const TIPS_SEEN = 'blood_pressure_tips_seen';

type Values = { value1: number; value2: number | null; value3: number | null };

export default function MeasureScreen({ type }: { type: VitalType }) {
  const pressure = type === 'BloodPressure';
  const { subjectId: forPerson } = useLocalSearchParams<{ subjectId?: string }>();
  const person = useSubjectData(hydrateMetrics);

  const [mode, setMode] = useState<'manual' | 'auto'>('manual');
  const [context, setContext] = useState<GlucoseContext>('random');
  const [text, setText] = useState<Partial<Record<Field['key'], string>>>({});
  const [reading, setReading] = useState<Values | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tips, setTips] = useState(false);
  const open = useRef(true);

  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);
  useEffect(() => {
    if (pressure) AsyncStorage.getItem(TIPS_SEEN).then((seen) => { if (!seen) setTips(true); }).catch(() => {});
  }, [pressure]);

  const status = pressure
    ? bloodPressureStatus(reading?.value1, reading?.value2)
    : glucoseStatus(reading?.value1, context, !!person.data?.hasDiabetes);

  const save = async (values: Values) => {
    // Always the person this screen is for. Saving to the signed-in user would mix up two health records.
    if (!person.subjectId) throw new Error('The person is not loaded');
    await VitalsService.create(person.subjectId, {
      type, ...values, subtype: pressure ? undefined : context, unit: pressure ? 'mmHg' : 'mg/dL', recordedAt: new Date().toISOString(),
    });
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      if (open.current) setError(describeError(e));
    } finally {
      if (open.current) setBusy(false);
    }
  };

  const saveManual = () => run(async () => {
    const values: Values = { value1: 0, value2: null, value3: null };
    for (const field of FIELDS[type]) {
      const entered = toNumber(text[field.key] ?? '');
      if (entered === null && field.optional) continue;
      if (entered === null || entered < field.min || entered > field.max) {
        setError(`${field.label}: أدخل رقمًا بين ${field.min} و ${field.max}.`);
        return;
      }
      values[field.key] = entered;
    }
    if (values.value2 !== null && values.value2 >= values.value1) {
      setError('يجب أن يكون الرقم العلوي أكبر من الرقم السفلي.');
      return;
    }
    await save(values);
    setReading(values);
    setText({});
    showMessage('تم الحفظ', 'أُضيفت القراءة إلى السجل.');
  });

  const measure = () => run(async () => {
    setReading(null);
    let values: Values;
    if (pressure) {
      const { systolic, diastolic, pulse } = await measureBloodPressure();
      values = { value1: systolic, value2: diastolic, value3: pulse };
    } else {
      values = { value1: await measureGlucose(), value2: null, value3: null };
    }
    // Leaving the screen cancels the measurement.
    if (!open.current) return;
    setReading(values);
    if (CAN_SAVE_SENSOR_READINGS) await save(values);
  });

  const measuring = busy && mode === 'auto';

  return (
    <Screen title="تسجيل قراءة"
      top={<Tabs value={type} options={[{ value: 'BloodPressure', label: 'ضغط الدم' }, { value: 'BloodSugar', label: 'سكر الدم' }]}
        onChange={(next) => next !== type && router.replace({ pathname: next === 'BloodPressure' ? '/vitals-bloodpressure' : '/vitals-glucose', params: forPerson ? { subjectId: forPerson } : {} })} />}>
      <Gauge active={measuring} color={status.color}>
        <Text style={styles.value}>{measuring ? '…' : reading ? (pressure ? `${reading.value1}/${reading.value2}` : reading.value1) : pressure ? '--/--' : '--'}</Text>
        <Text style={styles.unit}>{pressure ? 'mmHg' : 'mg/dL'}</Text>
        <Text style={[styles.status, { color: measuring ? colors.quiet : status.color }]}>{measuring ? 'جارٍ القياس' : status.label}</Text>
      </Gauge>

      {!!person.error && !person.subjectId && <ErrorText>{person.error}</ErrorText>}

      <View style={{ alignItems: 'center' }}>
        <Chips>
          <Chip label="إدخال يدوي" active={mode === 'manual'} onPress={() => { if (!busy) { setMode('manual'); setError(null); } }} />
          <Chip label="قياس تلقائي" active={mode === 'auto'} onPress={() => { if (!busy) { setMode('auto'); setError(null); } }} />
        </Chips>
      </View>

      {!pressure && (
        <Card title="توقيت القياس">
          <Chips>{CONTEXTS.map((c) => <Chip key={c.value} label={c.label} active={context === c.value} onPress={() => setContext(c.value)} />)}</Chips>
        </Card>
      )}

      {mode === 'manual' ? (
        <Card>
          {FIELDS[type].map((field) => (
            <View key={field.key} style={{ gap: 6 }}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput style={styles.input} keyboardType="number-pad" inputMode="numeric" maxLength={3} value={text[field.key] ?? ''} accessibilityLabel={field.label}
                onChangeText={(value) => { setText((all) => ({ ...all, [field.key]: value })); setError(null); }} />
            </View>
          ))}
          {!!error && <ErrorText>{error}</ErrorText>}
          <Button label="حفظ القراءة" busy={busy} disabled={!person.subjectId} onPress={saveManual} />
        </Card>
      ) : (
        <Card>
          {SIMULATED && <Quiet>{CAN_SAVE_SENSOR_READINGS
            ? 'لا يوجد جهاز متصل بعد. هذه أرقام تجريبية للاختبار، وتُحفظ في السجل.'
            : 'لا يوجد جهاز متصل بعد. هذه أرقام تجريبية ولا تُحفظ في السجل.'}</Quiet>}
          {!!error && <ErrorText>{error}</ErrorText>}
          <Button label={reading ? 'إعادة القياس' : 'بدء القياس'} busy={busy} disabled={!person.subjectId} onPress={measure} />
        </Card>
      )}
      {pressure && <Button kind="plain" label="كيف أقيس الضغط بدقة؟" onPress={() => setTips(true)} />}
      {tips && <MeasuringTips onClose={() => { setTips(false); AsyncStorage.setItem(TIPS_SEEN, '1').catch(() => {}); }} />}
    </Screen>
  );
}

/** Accepts Arabic and Western digits. */
function toNumber(text: string): number | null {
  const western = text.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  return /^\d+$/.test(western) ? Number(western) : null;
}

function Gauge({ active, color, children }: { active: boolean; color: string; children: React.ReactNode }) {
  const size = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) { size.setValue(1); return; }
    const step = (toValue: number) => Animated.timing(size, { toValue, duration: 600, easing: Easing.ease, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1.06), step(1)]));
    loop.start();
    return () => loop.stop();
  }, [active, size]);
  return <Animated.View style={[styles.gauge, { borderColor: active ? colors.primary : color, transform: [{ scale: size }] }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  gauge: { alignSelf: 'center', marginTop: 8, width: 210, height: 210, borderRadius: 105, borderWidth: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 14 },
  value: { fontSize: 38, fontWeight: '700', color: colors.text },
  unit: { fontSize: 14, color: colors.quiet },
  status: { fontSize: 16, fontWeight: '700', marginTop: 6, textAlign: 'center' },
  label: { fontSize: 15, color: '#374151', textAlign: 'right' },
  input: { height: 50, borderWidth: 1, borderColor: '#AEBCCB', borderRadius: 12, paddingHorizontal: 14, fontSize: 18, textAlign: 'right', color: colors.text, backgroundColor: '#fff' },
});
