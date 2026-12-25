import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReadingsChart from '../components/ReadingsChart';
import { Button, Card, colors, Loaded, Quiet, Screen, Tabs } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { VitalsService } from '../services/vitals';
import { addDays, formatDate, formatDay, formatTime, monthName } from '../utils/dates';
import { averages, movePeriod, newest, periodAround, type Range, type VitalType } from '../utils/readings';

const heading = (date: Date, range: Range) => {
  const { start, end } = periodAround(date, range);
  if (range === 'year') return String(start.getFullYear());
  return range === 'month' ? `${monthName(start.getMonth())} ${start.getFullYear()}` : `${formatDay(start)} – ${formatDay(addDays(end, -1))}`;
};

export default function ReadingsChartScreen({ type }: { type: VitalType }) {
  const pressure = type === 'BloodPressure';
  const vitals = useSubjectData(VitalsService.list);
  const [range, setRange] = useState<Range>('week');
  const [date, setDate] = useState(() => new Date());
  const isCurrent = periodAround(date, range).end > new Date();
  const title = pressure ? 'ضغط الدم' : 'سكر الدم';

  return (
    <Screen title={title} top={<Tabs value={range} onChange={setRange} options={[{ value: 'week', label: 'أسبوع' }, { value: 'month', label: 'شهر' }, { value: 'year', label: 'سنة' }]} />}>
      <Loaded from={vitals}>
        {(all) => {
          const last = newest(all, type);
          const slots = averages(all, type, date, range);
          return (
            <>
              {last && (
                <Card>
                  <Text style={styles.latest}>{pressure ? `${last.value1}/${last.value2}` : last.value1} <Text style={styles.unit}>{pressure ? 'mmHg' : 'mg/dL'}</Text></Text>
                  <Quiet>آخر قراءة: {formatDate(new Date(last.recordedAt))}، {formatTime(new Date(last.recordedAt))}</Quiet>
                </Card>
              )}
              <Card>
                <View style={styles.period}>
                  <Pressable style={styles.arrow} onPress={() => setDate((d) => movePeriod(d, range, -1))} accessibilityRole="button" accessibilityLabel="الفترة السابقة">
                    <Ionicons name="chevron-forward" size={22} color={colors.ink} />
                  </Pressable>
                  <Text style={styles.heading}>{heading(date, range)}</Text>
                  <Pressable style={[styles.arrow, isCurrent && { opacity: 0.25 }]} disabled={isCurrent} onPress={() => setDate((d) => movePeriod(d, range, 1))} accessibilityRole="button" accessibilityLabel="الفترة التالية">
                    <Ionicons name="chevron-back" size={22} color={colors.ink} />
                  </Pressable>
                </View>
                {slots.some((s) => s.values[0] !== null)
                  ? <ReadingsChart slots={slots} title={`مخطط ${title}، ${heading(date, range)}`}
                      series={pressure ? [{ name: 'الانقباضي', color: '#257DE0' }, { name: 'الانبساطي', color: '#C2560F' }] : [{ name: title, color: '#257DE0' }]} />
                  : <Text style={styles.empty}>لا توجد قراءات في هذه الفترة.</Text>}
                {range !== 'week' && <Quiet>{range === 'year' ? 'كل نقطة هي متوسط الشهر.' : 'كل نقطة هي متوسط اليوم.'}</Quiet>}
              </Card>
            </>
          );
        }}
      </Loaded>
      <Button label="تسجيل قراءة جديدة" disabled={!vitals.subjectId}
        onPress={() => router.push({ pathname: pressure ? '/vitals-bloodpressure' : '/vitals-glucose', params: { subjectId: vitals.subjectId } })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  latest: { fontSize: 32, fontWeight: '700', color: colors.text, textAlign: 'right' },
  unit: { fontSize: 15, fontWeight: '400', color: colors.quiet },
  period: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 16, fontWeight: '700', color: colors.ink },
  empty: { textAlign: 'center', color: colors.quiet, paddingVertical: 48, fontSize: 15 },
});
