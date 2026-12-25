import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, colors, Loaded, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { hydrateMetrics } from '../services/metricsCache';
import { VitalsService } from '../services/vitals';
import { formatDate } from '../utils/dates';
import { bloodPressureStatus, glucoseStatus, newest, readContext, type Status } from '../utils/readings';

export default function VitalsScreen() {
  const page = useSubjectData(async (subjectId) => {
    const [metrics, vitals] = await Promise.all([hydrateMetrics(subjectId), VitalsService.list(subjectId)]);
    return { metrics, pressure: newest(vitals, 'BloodPressure'), sugar: newest(vitals, 'BloodSugar') };
  });
  const params = page.subjectId ? { subjectId: page.subjectId } : {};

  return (
    <Screen title="المؤشرات الحيوية">
      <Loaded from={page}>
        {({ metrics, pressure, sugar }) => (
          <>
            <Reading title="ضغط الدم" unit="mmHg" icon="heart-pulse" value={pressure && `${pressure.value1}/${pressure.value2}`} at={pressure?.recordedAt}
              status={bloodPressureStatus(pressure?.value1, pressure?.value2)} onPress={() => router.push({ pathname: '/vitals-bloodpressuregraph', params })} />
            <Reading title="سكر الدم" unit="mg/dL" icon="water" value={sugar && String(sugar.value1)} at={sugar?.recordedAt}
              status={glucoseStatus(sugar?.value1, readContext(sugar?.subtype), !!metrics.hasDiabetes)} onPress={() => router.push({ pathname: '/vitals-glucosegraph', params })} />
          </>
        )}
      </Loaded>
      <Button label="تسجيل قراءة جديدة" disabled={!page.subjectId} onPress={() => router.push({ pathname: '/vitals-bloodpressure', params })} />
    </Screen>
  );
}

function Reading({ title, unit, icon, value, at, status, onPress }: {
  title: string; unit: string; icon: 'heart-pulse' | 'water'; value?: string; at?: string; status: Status; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]} accessibilityRole="button">
      <View style={styles.top}>
        <MaterialCommunityIcons name={icon} size={26} color={colors.primary} />
        <Text style={styles.title}>{title}</Text>
        <Ionicons name="chevron-back" size={20} color="#5B6675" />
      </View>
      <Text style={styles.value}>{value ?? '--'} <Text style={styles.unit}>{unit}</Text></Text>
      <View style={styles.bottom}>
        <View style={styles.status}><View style={[styles.dot, { backgroundColor: status.color }]} /><Text style={styles.statusText}>{status.label}</Text></View>
        {!!at && <Text style={styles.date}>{formatDate(new Date(at))}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 8 },
  top: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  value: { fontSize: 34, fontWeight: '700', color: colors.text, textAlign: 'right' },
  unit: { fontSize: 15, fontWeight: '400', color: colors.quiet },
  bottom: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  status: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, flexShrink: 1 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  statusText: { fontSize: 15, fontWeight: '700', color: colors.text },
  date: { fontSize: 14, color: colors.quiet },
});
