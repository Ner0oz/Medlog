import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, colors, Loaded, Quiet, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { getMedicationsSummary, type MedicationSummaryItem } from '../services/medications';
import { formatDate, parseYmd } from '../utils/dates';
import { inArabic } from '../utils/sampleTexts';

const day = (text: string) => formatDate(parseYmd(text));

export default function MedicationsScreen() {
  const page = useSubjectData((subjectId) => getMedicationsSummary({ subjectId }));
  return (
    <Screen title="الأدوية">
      <Loaded from={page}>
        {({ current, completed }) => (
          <>
            <Card title="الأدوية الحالية">
              {current.length === 0 && <Quiet>لا توجد أدوية حالية.</Quiet>}
              {current.map((m) => <Medicine key={m.scheduleItemId} item={m} when={m.endDate ? `حتى ${day(m.endDate)}` : 'مستمر'} />)}
            </Card>
            {completed.length > 0 && (
              <Card title="الأدوية المنتهية">
                {completed.map((m) => <Medicine key={m.scheduleItemId} item={m} when={[m.startDate && day(m.startDate), m.endDate && day(m.endDate)].filter(Boolean).join(' – ')} />)}
              </Card>
            )}
          </>
        )}
      </Loaded>
      <Button label="إضافة دواء" disabled={!page.subjectId} onPress={() => router.push({ pathname: '/drug-calendar', params: { subjectId: page.subjectId } })} />
    </Screen>
  );
}

function Medicine({ item, when }: { item: MedicationSummaryItem; when: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}><MaterialCommunityIcons name="pill" size={24} color={colors.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        {!!item.dosage && <Text style={styles.line}>{item.dosage}</Text>}
        {!!item.prescribedBy && <Text style={styles.line}>وصفه الطبيب: {inArabic(item.prescribedBy)}</Text>}
      </View>
      <Text style={styles.when}>{when}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E6F3FA', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'right' },
  line: { fontSize: 14, color: colors.quiet, textAlign: 'right' },
  when: { fontSize: 14, color: colors.quiet, maxWidth: '34%', textAlign: 'left' },
});
