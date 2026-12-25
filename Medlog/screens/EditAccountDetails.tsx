import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, Chips, colors, ErrorText, Loaded, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { describeError } from '../services/api';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { hydrateMetrics, saveBloodType, saveMetrics, type SubjectMetrics } from '../services/metricsCache';

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export default function EditHealthScreen() {
  // Opened from the account page, so it is always about the user.
  const page = useSubjectData(async () => {
    const id = await getSelfSubjectIdCached();
    if (!id) throw new Error('No person to load');
    return { id, metrics: await hydrateMetrics(id) };
  });
  return <Screen title="بياناتي الصحية"><Loaded from={page}>{({ id, metrics }) => <Form id={id} metrics={metrics} />}</Loaded></Screen>;
}

function Form({ id, metrics }: { id: string; metrics: SubjectMetrics }) {
  const [height, setHeight] = useState(metrics.heightCm ? String(metrics.heightCm) : '');
  const [weight, setWeight] = useState(metrics.weightKg ? String(metrics.weightKg) : '');
  const [blood, setBlood] = useState(metrics.bloodType);
  const [diabetes, setDiabetes] = useState(!!metrics.hasDiabetes);
  const [pressure, setPressure] = useState(!!metrics.hasHighBp);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const [h, w] = [Number(height), Number(weight)];
    if (height && !(h >= 30 && h <= 300)) return setError('أدخل الطول بالسنتيمتر بين 30 و 300.');
    if (weight && !(w >= 2 && w <= 500)) return setError('أدخل الوزن بالكيلوجرام بين 2 و 500.');
    setBusy(true);
    setError(null);
    try {
      await saveMetrics(id, { heightCm: height ? h : undefined, weightKg: weight ? w : undefined, hasDiabetes: diabetes, hasHighBp: pressure });
      if (blood) await saveBloodType(id, blood);
      if (router.canGoBack()) router.back(); else router.replace('/account');
    } catch (e) {
      setError(describeError(e));
      setBusy(false);
    }
  };

  return (
    <>
      <Card title="القياسات">
        <NumberField label="الطول (سم)" value={height} onChange={setHeight} />
        <NumberField label="الوزن (كجم)" value={weight} onChange={setWeight} />
      </Card>
      <Card title="الحالة الصحية">
        <YesNo label="هل تعاني من داء السكري؟" value={diabetes} onChange={setDiabetes} />
        <YesNo label="هل تعاني من ارتفاع ضغط الدم؟" value={pressure} onChange={setPressure} />
      </Card>
      <Card title="فصيلة الدم"><Chips>{BLOOD_TYPES.map((t) => <Chip key={t} label={t} active={blood === t} onPress={() => setBlood(t)} />)}</Chips></Card>
      {!!error && <ErrorText>{error}</ErrorText>}
      <Button label="حفظ" busy={busy} onPress={save} />
    </>
  );
}

const NumberField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <View style={{ gap: 6 }}><Text style={styles.label}>{label}</Text>
    <TextInput style={styles.input} value={value} onChangeText={onChange} keyboardType="decimal-pad" inputMode="decimal" maxLength={5} accessibilityLabel={label} /></View>
);

const YesNo = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ gap: 8 }}><Text style={styles.label}>{label}</Text><Chips><Chip label="نعم" active={value} onPress={() => onChange(true)} /><Chip label="لا" active={!value} onPress={() => onChange(false)} /></Chips></View>
);

const styles = StyleSheet.create({
  label: { fontSize: 16, color: '#374151', textAlign: 'right' },
  input: { height: 50, borderWidth: 1, borderColor: '#AEBCCB', borderRadius: 12, paddingHorizontal: 14, fontSize: 18, textAlign: 'right', color: colors.text },
});
