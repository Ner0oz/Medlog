import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimeSheet from '../components/DateTimeSheet';
import { Button, Card, Chip, Chips, colors, ErrorText, Quiet, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { describeError } from '../services/api';
import { askToConfirm, showMessage } from '../services/dialogs';
import { checkCurrentMedicines } from '../services/drugInteractions';
import { planReminders } from '../services/reminders';
import { createQuickSchedule } from '../services/schedules';
import { getPeople } from '../services/subjectNames';
import { addDays, dayName, formatDate, formatTime, monthName, ymd } from '../utils/dates';

// What the API calls the days, Sunday first.
const API_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_DAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const minutes = (d: Date) => d.getHours() * 60 + d.getMinutes();
const startOfToday = () => addDays(new Date(), 0);

export default function DrugCalendarScreen() {
  const page = useSubjectData(async (subjectId) => {
    const person = (await getPeople()).find((p) => p.id === subjectId);
    return { family: person?.relation ? person.name : null };
  });
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [instructions, setInstructions] = useState('');
  const [times, setTimes] = useState<Date[]>([]);
  const [picking, setPicking] = useState(false);
  const [everyDay, setEveryDay] = useState(true);
  const [days, setDays] = useState<string[]>([]);
  const [ongoing, setOngoing] = useState(false);
  const [start, setStart] = useState<Date>(startOfToday);
  const [end, setEnd] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The first tap chooses the first day, and the second one the last day.
  const chooseDay = (day: Date) => {
    setError(null);
    if (ongoing || end || day < start) { setStart(day); setEnd(null); } else setEnd(day);
  };

  const addTime = (time: Date) => {
    setPicking(false);
    setError(null);
    setTimes((all) => (all.some((t) => minutes(t) === minutes(time)) ? all : [...all, time].sort((a, b) => minutes(a) - minutes(b))));
  };

  const findProblem = () => {
    if (!name.trim()) return 'أدخل اسم الدواء.';
    if (!dosage.trim()) return 'أدخل الجرعة، مثل 500 mg.';
    if (times.length === 0) return 'أضف وقتًا واحدًا على الأقل.';
    if (!everyDay && days.length === 0) return 'اختر يومًا واحدًا على الأقل.';
    if (!ongoing && !end) return 'اختر آخر يوم من التقويم، أو اختر «علاج مستمر».';
    return null;
  };

  const save = async () => {
    const problem = findProblem();
    setError(problem);
    if (problem || !page.subjectId) return;
    setBusy(true);
    try {
      const { interactions, notChecked } = await checkCurrentMedicines(page.subjectId, name.trim());
      if (interactions.length > 0 || notChecked.length > 0) {
        const goOn = await askToConfirm({
          title: interactions.length > 0 ? 'قد يتفاعل مع دواء حالي' : 'لم نتمكن من فحص التفاعلات',
          message: [
            ...interactions.map((x) => `${x.drug1} + ${x.drug2}\n${x.description}`),
            notChecked.length > 0 ? `لا توجد بيانات عن: ${notChecked.join('، ')}.` : '',
            'اسأل الطبيب أو الصيدلي قبل تناوله. هل تريد إضافته؟',
          ].filter(Boolean).join('\n\n'),
          confirm: 'إضافة الدواء',
        });
        if (!goOn) return;
      }
      await createQuickSchedule({
        subjectId: page.subjectId,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
        medication: { name: name.trim(), dosage: dosage.trim(), instructions: instructions.trim() },
        rule: { times: times.map(hhmm), daysOfWeek: everyDay ? [] : days },
        period: { startDate: ymd(start), endDate: ongoing || !end ? null : ymd(end) },
      });
      planReminders().catch(() => {});
      showMessage('تمت الإضافة', `أُضيف ${name.trim()} إلى جدول الأدوية.`);
      router.replace({ pathname: '/meds', params: { subjectId: page.subjectId } });
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="إضافة دواء">
      {!!page.data?.family && <Text style={styles.person}>لـ {page.data.family}</Text>}
      {!!page.error && !page.subjectId && <ErrorText>{page.error}</ErrorText>}
      <Card title="الدواء">
        <Field label="اسم الدواء" value={name} onChange={(v) => { setName(v); setError(null); }} placeholder="Metformin" max={200} />
        <Field label="الجرعة" value={dosage} onChange={(v) => { setDosage(v); setError(null); }} placeholder="500 mg" max={100} />
        <Field label="التعليمات (اختياري)" value={instructions} onChange={setInstructions} placeholder="قبل الأكل بنصف ساعة" max={500} />
      </Card>

      <Card title="الأوقات">
        <Chips>
          {times.map((t) => (
            <Pressable key={minutes(t)} style={styles.time} onPress={() => setTimes((all) => all.filter((x) => x !== t))} accessibilityRole="button" accessibilityLabel={`إزالة ${formatTime(t)}`}>
              <Text style={styles.timeText}>{formatTime(t)}</Text><Ionicons name="close" size={16} color="#fff" />
            </Pressable>
          ))}
          <Pressable style={styles.addTime} onPress={() => setPicking(true)} accessibilityRole="button">
            <Ionicons name="time-outline" size={18} color={colors.link} /><Text style={styles.addTimeText}>إضافة وقت</Text>
          </Pressable>
        </Chips>
      </Card>

      <Card title="الأيام">
        <Chips><Chip label="كل يوم" active={everyDay} onPress={() => setEveryDay(true)} /><Chip label="أيام محددة" active={!everyDay} onPress={() => setEveryDay(false)} /></Chips>
        {!everyDay && <Chips>{API_DAYS.map((d, i) => <Chip key={d} label={dayName(i)} active={days.includes(d)} onPress={() => setDays((all) => (all.includes(d) ? all.filter((x) => x !== d) : [...all, d]))} />)}</Chips>}
      </Card>

      <Card title="المدة">
        <Chips><Chip label="لمدة محددة" active={!ongoing} onPress={() => setOngoing(false)} /><Chip label="علاج مستمر" active={ongoing} onPress={() => { setOngoing(true); setEnd(null); }} /></Chips>
        <Quiet>{ongoing ? `يبدأ ${formatDate(start)}` : end ? `من ${formatDate(start)} إلى ${formatDate(end)}` : `يبدأ ${formatDate(start)}. اختر آخر يوم.`}</Quiet>
        <Month start={start} end={ongoing ? null : end} onChoose={chooseDay} />
      </Card>

      {!!error && <ErrorText>{error}</ErrorText>}
      <Button label="حفظ" busy={busy} disabled={!page.subjectId} onPress={save} />
      <DateTimeSheet visible={picking} mode="time" title="اختر الوقت" value={times[times.length - 1] ?? new Date(new Date().setHours(8, 0, 0, 0))} onConfirm={addTime} onCancel={() => setPicking(false)} />
    </Screen>
  );
}

function Field({ label, value, onChange, placeholder, max }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; max: number }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6C737F" maxLength={max} accessibilityLabel={label} />
    </View>
  );
}

function Month({ start, end, onChoose }: { start: Date; end: Date | null; onChoose: (day: Date) => void }) {
  const today = startOfToday();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(month.getDay()).fill(null), ...Array.from({ length }, (_, i) => addDays(month, i))];
  const isFirst = month <= today;
  const move = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));

  return (
    <View>
      <View style={styles.monthRow}>
        <Pressable style={[styles.arrow, isFirst && { opacity: 0.25 }]} disabled={isFirst} onPress={() => move(-1)} accessibilityRole="button" accessibilityLabel="الشهر السابق"><Ionicons name="chevron-forward" size={22} color={colors.ink} /></Pressable>
        <Text style={styles.month}>{monthName(month.getMonth())} {month.getFullYear()}</Text>
        <Pressable style={styles.arrow} onPress={() => move(1)} accessibilityRole="button" accessibilityLabel="الشهر التالي"><Ionicons name="chevron-back" size={22} color={colors.ink} /></Pressable>
      </View>
      <View style={styles.grid}>
        {SHORT_DAYS.map((d) => <Text key={d} style={[styles.cell, styles.weekday]}>{d}</Text>)}
        {cells.map((day, i) => {
          if (!day) return <View key={`empty-${i}`} style={styles.cell} />;
          const edge = +day === +start || (!!end && +day === +end);
          const inside = !!end && day > start && day < end;
          const past = day < today;
          return (
            <Pressable key={+day} style={styles.cell} disabled={past} onPress={() => onChoose(day)} accessibilityRole="button" accessibilityLabel={formatDate(day)} accessibilityState={{ selected: edge || inside, disabled: past }}>
              <View style={[styles.day, inside && styles.inside, edge && styles.edge]}><Text style={[styles.dayText, past && styles.past, edge && styles.edgeText]}>{day.getDate()}</Text></View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  person: { fontSize: 20, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  label: { fontSize: 15, color: '#374151', textAlign: 'right' },
  input: { height: 50, borderWidth: 1, borderColor: '#AEBCCB', borderRadius: 12, paddingHorizontal: 14, fontSize: 16, textAlign: 'right', color: colors.text },
  time: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 42, borderRadius: 21, paddingHorizontal: 14, backgroundColor: colors.primary },
  timeText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  addTime: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 42, borderRadius: 21, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed' },
  addTimeText: { color: colors.link, fontWeight: '700', fontSize: 15 },
  monthRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontSize: 16, fontWeight: '700', color: colors.ink },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  weekday: { height: 28, textAlign: 'center', fontSize: 14, color: colors.quiet, fontWeight: '700' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  inside: { backgroundColor: '#D8ECF8' },
  edge: { backgroundColor: colors.primary },
  dayText: { fontSize: 16, color: colors.text },
  edgeText: { color: '#fff', fontWeight: '700' },
  past: { color: '#A3AEBB' },
});
