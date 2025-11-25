import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import TopBar from "../components/TopBar";
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { hydrateMetrics, saveMetrics, saveBloodType } from '../services/metricsCache';

const BLOOD_TYPES = ['O+','O-','A+','A-','B+','B-','AB+','AB-'] as const;
type BloodType = typeof BLOOD_TYPES[number];

export default function EditHealthScreen() {
  const params = useLocalSearchParams<{ subjectId?: string | string[] }>();
  const routeSubjectId = Array.isArray(params.subjectId) ? params.subjectId?.[0] : params.subjectId;

  const [resolvedSid, setResolvedSid] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const [heightCm, setHeightCm] = useState<string>('');
  const [weightKg, setWeightKg] = useState<string>('');
  const [bloodType, setBloodType] = useState<BloodType>('O+');

  // Resolve subjectId once, then hydrate from cache (or API once)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setBusy(true);
        const sid = routeSubjectId || (await getSelfSubjectIdCached());
        if (!sid) {
          Alert.alert('خطأ', 'لا يوجد subjectId صالح.');
          return;
        }
        if (cancelled) return;
        setResolvedSid(sid);

        const m = await hydrateMetrics(sid); // one-time API if cache empty
        if (cancelled) return;

        if (m?.heightCm != null) setHeightCm(String(m.heightCm));
        if (m?.weightKg != null) setWeightKg(String(m.weightKg));
        if (m?.bloodType && BLOOD_TYPES.includes(m.bloodType as BloodType)) {
          setBloodType(m.bloodType as BloodType);
        }
      } catch (e: any) {
        console.warn('hydrate error', e?.message || e);
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [routeSubjectId]);

  const handleSave = async () => {
    const h = Number(heightCm);
    const w = Number(weightKg);

    if (!h || h < 30 || h > 300) {
      Alert.alert('تحقق من الطول', 'أدخل الطول بالسنتيمتر بين 30 و 300.');
      return;
    }
    if (!w || w < 2 || w > 500) {
      Alert.alert('تحقق من الوزن', 'أدخل الوزن بالكيلوجرام بين 2 و 500.');
      return;
    }
    if (!resolvedSid) {
      Alert.alert('خطأ', 'لا يوجد subjectId لنداء الـ API.');
      return;
    }

    try {
      setBusy(true);
      // 1) Save height/weight to API + cache
      await saveMetrics(resolvedSid, { heightCm: h, weightKg: w });
      // 2) Save blood type locally into the same cache blob
      await saveBloodType(resolvedSid, bloodType);
      Alert.alert('تم الحفظ', 'تم حفظ بياناتك.');
      router.back();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'تعذر حفظ البيانات.';
      Alert.alert('خطأ', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <TopBar title="تعديل بياناتي" onBack={() => router.back()} />
      <View style={styles.content}>
        <View style={[styles.form, busy && { opacity: 0.6 }]}>
          <Text style={styles.label}>الطول (سم)</Text>
          <TextInput
            value={heightCm}
            onChangeText={setHeightCm}
            keyboardType="numeric"
            placeholder="مثال: 170"
            style={styles.input}
            textAlign="right"
            editable={!busy}
          />

          <Text style={styles.label}>الوزن (كجم)</Text>
          <TextInput
            value={weightKg}
            onChangeText={setWeightKg}
            keyboardType="numeric"
            placeholder="مثال: 65"
            style={styles.input}
            textAlign="right"
            editable={!busy}
          />

          <Text style={styles.label}>فصيلة الدم</Text>
          <View style={styles.btRow}>
            {BLOOD_TYPES.map(bt => (
              <TouchableOpacity
                key={bt}
                onPress={() => !busy && setBloodType(bt)}
                style={[styles.chip, bloodType === bt && styles.chipSelected]}
                activeOpacity={0.9}
              >
                <Text style={[styles.chipText, bloodType === bt && styles.chipTextSelected]}>
                  {bt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.9} disabled={busy}>
            <Text style={styles.saveBtnText}>حفظ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  content: { flex: 1, padding: 16 },
  form: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, elevation: 2 },
  label: { fontSize: 14, color: '#111827', textAlign: 'right', marginTop: 8, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#FFF', fontSize: 14 },
  btRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: '#FFF' },
  chipSelected: { backgroundColor: '#007AC2', borderColor: '#007AC2' },
  chipText: { fontSize: 13, color: '#111827' },
  chipTextSelected: { color: '#FFF', fontWeight: '700' },
  saveBtn: { backgroundColor: '#007AC2', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 16 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});
