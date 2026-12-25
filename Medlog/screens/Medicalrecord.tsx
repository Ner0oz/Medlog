import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, colors, Loaded, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { hydrateMetrics } from '../services/metricsCache';
import { getPeople } from '../services/subjectNames';

export default function MedicalRecordScreen() {
  const page = useSubjectData(async (subjectId) => {
    const [metrics, people] = await Promise.all([hydrateMetrics(subjectId), getPeople()]);
    const person = people.find((p) => p.id === subjectId);
    return { metrics, name: person?.relation ? person.name : null };
  });
  const open = (pathname: string) => router.push({ pathname, params: page.subjectId ? { subjectId: page.subjectId } : {} } as Href);

  return (
    <Screen title="السجل الطبي">
      <Loaded from={page}>
        {({ metrics: m, name }) => (
          <>
            {!!name && <Text style={styles.name}>{name}</Text>}
            <Card>
              <Fact label="الطول" value={m.heightCm ? `${m.heightCm} سم` : 'غير مسجل'} />
              <Fact label="الوزن" value={m.weightKg ? `${m.weightKg} كجم` : 'غير مسجل'} />
              <Fact label="فصيلة الدم" value={m.bloodType ?? 'غير مسجلة'} />
              <Fact label="داء السكري" value={m.hasDiabetes ? 'نعم' : 'لا'} />
              <Fact label="ارتفاع ضغط الدم" value={m.hasHighBp ? 'نعم' : 'لا'} last />
            </Card>
            <View style={styles.links}>
              <BigLink label="المؤشرات الحيوية" icon="heart-pulse" onPress={() => open('/vitals')} />
              <BigLink label="الأدوية" icon="pill" onPress={() => open('/meds')} />
            </View>
          </>
        )}
      </Loaded>
    </Screen>
  );
}

const Fact = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <View style={[styles.fact, !last && styles.factLine]}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View>
);

const BigLink = ({ label, icon, onPress }: { label: string; icon: 'heart-pulse' | 'pill'; onPress: () => void }) => (
  <Pressable style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]} onPress={onPress} accessibilityRole="button">
    <MaterialCommunityIcons name={icon} size={42} color={colors.primary} /><Text style={styles.linkText}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  name: { fontSize: 22, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  fact: { flexDirection: 'row-reverse', justifyContent: 'space-between', paddingBottom: 12 },
  factLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
  label: { fontSize: 16, color: colors.quiet },
  value: { fontSize: 16, fontWeight: '700', color: colors.text },
  links: { flexDirection: 'row-reverse', gap: 14 },
  link: { flex: 1, alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingVertical: 26 },
  linkText: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
