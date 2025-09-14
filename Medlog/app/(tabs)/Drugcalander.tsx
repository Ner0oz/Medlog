import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  SafeAreaView,
  TextInput,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const MED_ICONS = ['pill','needle','medical-bag','hospital-box','stethoscope'] as const;
type MedIconName = typeof MED_ICONS[number];

/* ========= أدوات التاريخ (بسيطة بدون مكتبات) ========= */
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const WEEK = ['S','M','TU','W','T','F','S']; // يبدأ من الأحد

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function sameDate(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

export default function DrugCalendarScreen({ navigation }: any) {
  // ====== تقويم
  const [anchor, setAnchor] = React.useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  const [selectedRange, setSelectedRange] = React.useState<[Date | null, Date | null]>([null, null]);

  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const [yearBlockStart, setYearBlockStart] = React.useState(() => anchor.getFullYear() - 6);

  const days = React.useMemo(() => {
    const start = startOfMonth(anchor);
    const startOffset = start.getDay(); // الأحد = 0
    const gridStart = addDays(start, -startOffset);
    const cells: { date: Date; inCurrentMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(gridStart, i);
      cells.push({ date: d, inCurrentMonth: d.getMonth() === anchor.getMonth() });
    }
    return cells;
  }, [anchor]);

  const onSelectDay = (d: Date) => {
    const [startDate, endDate] = selectedRange;
    if (!startDate || (startDate && endDate)) {
      setSelectedRange([d, null]);
    } else {
      if (d.getTime() < startDate.getTime()) setSelectedRange([d, startDate]);
      else setSelectedRange([startDate, d]);
    }
  };

  const goPrevMonth = () => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
  const goNextMonth = () => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1));

  const goPrevYear = () => {
    setAnchor(a => {
      const y = a.getFullYear() - 1;
      const prev = new Date(y, a.getMonth(), 1);
      if (showYearPicker) setYearBlockStart(y - 6);
      return prev;
    });
  };
  const goNextYear = () => {
    setAnchor(a => {
      const y = a.getFullYear() + 1;
      const next = new Date(y, a.getMonth(), 1);
      if (showYearPicker) setYearBlockStart(y - 6);
      return next;
    });
  };
  const setMonthIndex = (mIndex: number) => setAnchor(new Date(anchor.getFullYear(), mIndex, 1));

  const titleForSelected = React.useMemo(() => {
    const [s, e] = selectedRange;
    const fmt = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!s) return 'Select a date range';
    if (s && e) return `${fmt(s)} - ${fmt(e)}`;
    return `${fmt(s)} - Select end date`;
  }, [selectedRange]);

  const selectedRangeLabel = React.useMemo(() => {
    const [s, e] = selectedRange;
    const fmt = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!s) return '';
    if (s && e) return `${fmt(s)} - ${fmt(e)}`;
    return `${fmt(s)} - Select end date`;
  }, [selectedRange]);

  const years = React.useMemo(() => Array.from({ length: 12 }, (_, i) => yearBlockStart + i), [yearBlockStart]);

  const onTitlePress = () => {
    setYearBlockStart(anchor.getFullYear() - 6);
    setShowYearPicker(v => !v);
  };

  // ====== الإدخال والحفظ
  const [drugName, setDrugName] = React.useState('');
  const [doseCount, setDoseCount] = React.useState(1);
  const TIME_OPTIONS = ['8:00','8:30','9:00','10:00','12:00','18:00','20:00','22:00'];
  const [selectedTimes, setSelectedTimes] = React.useState<string[]>([]);

  type MedItem = {
    id: string;
    name: string;
    doseCount: number;
    times: string[];
    imageUri?: string;
    range: string;
    iconName: MedIconName;
  };
  const [meds, setMeds] = React.useState<MedItem[]>([]);

  const incDose = () => setDoseCount(c => Math.min(12, c + 1));
  const decDose = () => setDoseCount(c => Math.max(1,  c - 1));
  const toggleTime = (t: string) =>
    setSelectedTimes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);

  const saveMed = () => {
    if (!drugName.trim()) return;
    const iconName = MED_ICONS[Math.floor(Math.random() * MED_ICONS.length)];
    const item: MedItem = {
      id: String(Date.now()),
      name: drugName.trim(),
      doseCount,
      times: [...selectedTimes].sort((a,b) => a.localeCompare(b)),
      range: selectedRangeLabel || titleForSelected,
      iconName,
    };
    setMeds(prev => [item, ...prev]);
    setDrugName('');
    setDoseCount(1);
    setSelectedTimes([]);
  };
  const removeMed = (id: string) => setMeds(prev => prev.filter(m => m.id !== id));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* شريط الأشهر في السقف */}
        <View style={styles.topBar}>
          <FlatList
            data={MONTHS.map((m, i) => ({ label: m, index: i }))}
            keyExtractor={(it) => it.label}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monthsBar}
            renderItem={({ item }) => {
              const active = item.index === anchor.getMonth();
              return (
                <Pressable
                  onPress={() => setMonthIndex(item.index)}
                  style={[styles.monthPill, active && styles.monthPillActive]}
                  hitSlop={8}
                >
                  <Text style={[styles.monthText, active && styles.monthTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>

        {/* رأس التنقل + العنوان */}
        <View style={styles.headerRow}>
          <View style={styles.navGroup}>
            <Pressable onPress={goPrevYear}  style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>«</Text></Pressable>
            <Pressable onPress={goPrevMonth} style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>‹</Text></Pressable>
          </View>

          <Pressable onPress={onTitlePress}>
            <Text style={[styles.selectedTitle, styles.selectedTitleLink]} numberOfLines={1} ellipsizeMode="tail">
              {selectedRangeLabel}
            </Text>
          </Pressable>

          <View style={styles.navGroup}>
            <Pressable onPress={goNextMonth} style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>›</Text></Pressable>
            <Pressable onPress={goNextYear}  style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>»</Text></Pressable>
          </View>
        </View>

        {/* لوحة اختيار السنين */}
        {showYearPicker && (
          <View style={styles.yearPickerWrapper}>
            <View style={styles.yearPickerHeader}>
              <Pressable onPress={() => setYearBlockStart((s) => s - 12)} hitSlop={8}>
                <Text style={styles.yearPickerNav}>« Prev</Text>
              </Pressable>
              <Text style={styles.yearPickerTitle}>
                {years[0]} - {years[years.length - 1]}
              </Text>
              <Pressable onPress={() => setYearBlockStart((s) => s + 12)} hitSlop={8}>
                <Text style={styles.yearPickerNav}>Next »</Text>
              </Pressable>
            </View>

            <View style={styles.yearGrid}>
              {years.map((yr) => {
                const active = yr === anchor.getFullYear();
                return (
                  <Pressable
                    key={yr}
                    style={[styles.yearCell, active && styles.yearCellActive]}
                    onPress={() => {
                      setAnchor(prev => new Date(yr, prev.getMonth(), 1));
                      setYearBlockStart(yr - 6);
                      setShowYearPicker(false); // يقفل بعد الاختيار
                    }}
                    hitSlop={6}
                  >
                    <Text style={[styles.yearText, active && styles.yearTextActive]}>{yr}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* أيام الأسبوع */}
        <View style={styles.weekRow}>
          {WEEK.map((d, i) => (
            <Text key={`${d}-${i}`} style={[styles.weekName, styles.col]}>{d}</Text>
          ))}
        </View>

        {/* شبكة الشهر */}
        <View style={styles.grid}>
          {days.map(({ date, inCurrentMonth }) => {
            const [startDate, endDate] = selectedRange;

            const isStart = !!startDate && sameDate(date, startDate);
            const isEnd   = !!endDate   && sameDate(date, endDate);
            const inOverallRange =
              !!startDate &&
              date.getTime() >= startDate.getTime() &&
              (endDate ? date.getTime() <= endDate.getTime() : sameDate(date, startDate));
            const inBetween =
              !!startDate && !!endDate &&
              date.getTime() > startDate.getTime() &&
              date.getTime() < endDate.getTime();

            return (
              <Pressable
                key={date.toISOString()}
                onPress={() => onSelectDay(date)}
                style={[
                  styles.cell,
                  !inCurrentMonth && styles.dim,
                  inOverallRange && styles.cellBase,
                  inBetween && styles.cellInRange,
                  isStart && styles.cellStart,
                  isEnd && styles.cellEnd,
                ]}
                hitSlop={6}
              >
                <Text style={[styles.dayNum, inOverallRange && styles.dayNumActive]}>
                  {date.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* بطاقات محفوظة (أفقية) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.savedList}
        >
          {meds.map(m => (
            <View key={m.id} style={styles.card}>
              <Pressable onPress={() => removeMed(m.id)} style={styles.cardClose}>
                <Text style={styles.cardCloseText}>×</Text>
              </Pressable>

              <View style={styles.cardTopRow}>
                <View style={styles.cardIcon}>
                  <MaterialCommunityIcons name={m.iconName} size={18} color="#1D4ED8" />
                </View>
                <View style={{ marginLeft: 6 }}>
                  <Text style={styles.cardName} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.cardRange} numberOfLines={1}>{m.range}</Text>
                </View>
              </View>

              <Text style={styles.cardSubtitle}>عدد الجرعات: {m.doseCount}</Text>

              <View style={styles.cardTimesRow}>
                {m.times.map((t, idx) => (
                  <View key={`${t}-${idx}`} style={styles.cardTimePill}>
                    <Text style={styles.cardTimeText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* إدخال الدواء + الجرعات + الأوقات + حفظ */}
        <View style={styles.addBox}>
          <View style={styles.rowBetween}>
            {/* اسم الدواء */}
            <View style={styles.nameBox}>
              <Text style={styles.label}>اسم الدواء الذي تأخذه؟</Text>
              <TextInput
                value={drugName}
                onChangeText={setDrugName}
                placeholder="ادخل اسم الدواء"
                placeholderTextColor="#9CA3AF"
                style={styles.nameInput}
              />
            </View>

            {/* الجرعات */}
            <View style={styles.doseBox}>
              <Text style={styles.label}>عدد جرعات الدواء تأخذه؟</Text>
              <View style={styles.doseControl}>
                <Pressable onPress={decDose} style={styles.circleBtn}><Text style={styles.circleBtnText}>−</Text></Pressable>
                <Text style={styles.doseValue}>{doseCount}</Text>
                <Pressable onPress={incDose} style={styles.circleBtn}><Text style={styles.circleBtnText}>＋</Text></Pressable>
              </View>
            </View>
          </View>

          {/* أوقات */}
          <Text style={[styles.label, { alignSelf: 'center', marginTop: 6 }]}>الوقت</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.timeChips}
          >
            {TIME_OPTIONS.map(t => {
              const active = selectedTimes.includes(t);
              return (
                <Pressable
                  key={t}
                  onPress={() => toggleTime(t)}
                  style={[styles.timeChip, active && styles.timeChipActive]}
                >
                  <Text style={[styles.timeChipText, active && styles.timeChipTextActive]}>{t}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* حفظ */}
          <Pressable onPress={saveMed} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>حفظ</Text>
          </Pressable>
        </View>

        {/* المدى المختار (عرض إضافي) */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>التاريخ المختار: {selectedRangeLabel}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ========= أنماط ========= */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },

  /* أعلى الصفحة (الشهور في السقف) */
  topBar: {
    height: 56,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  monthsBar: {
    paddingVertical: 3,
    paddingHorizontal: 2,
    marginBottom: 0,
    backgroundColor: '#F7F9FC',
    borderRadius: 12,
    flexGrow: 1,
  },
  monthPill: {
    paddingVertical: 2.5,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginHorizontal: 3,
    minWidth: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthPillActive: { backgroundColor: '#60a5fa', borderColor: '#3b82f6' },
  monthText: { fontSize: 11, color: '#4b5563' },
  monthTextActive: { fontWeight: '700', color: '#fff' },

  /* رأس التقويم */
  headerRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  navGroup: { flexDirection: 'row', alignItems: 'center' },
  navBtn: { padding: 4 },
  navIcon: { fontSize: 16, color: '#111827' },
  selectedTitle: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    textAlign: 'center',
    flexGrow: 1,
    flexShrink: 1,
    marginHorizontal: 8,
  },
  selectedTitleLink: { textDecorationLine: 'underline', color: '#2563eb' },

  /* لوحة اختيار السنين */
  yearPickerWrapper: {
    marginTop: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
  },
  yearPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  yearPickerTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  yearPickerNav: { fontSize: 12, color: '#2563eb' },

  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  yearCell: {
    width: '24%',
    height: 34,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  yearCellActive: { backgroundColor: '#E6F3FB', borderColor: '#93C5FD' },
  yearText: { fontSize: 13, color: '#111827' },
  yearTextActive: { fontWeight: '700' },

  /* أسبوع وشبكة */
  weekRow: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  weekName: { textAlign: 'center', fontWeight: '700', fontSize: 11, color: '#111827' },
  col: { width: '14.2857%' },
  grid: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  cell: {
    width: '14.2857%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dim: { opacity: 0.35 },
  dayNum: { fontSize: 13, color: '#111827' },
  cellBase: { backgroundColor: '#E6F3FB', borderTopLeftRadius: 0, borderTopRightRadius: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  cellInRange: { backgroundColor: '#A8CBE0' },
  cellStart: { backgroundColor: '#189CEA', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  cellEnd: { backgroundColor: '#189CEA', borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  dayNumActive: { fontWeight: '700' },

  /* إدخال الدواء */
  addBox: {
    marginTop: 8,
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  nameBox: { flex: 1.2, marginRight: 6 },
  doseBox: { flex: 0.8, marginLeft: 6 },
  label: { fontSize: 12, color: '#1F2937', fontWeight: '700', writingDirection: 'rtl' },
  nameInput: {
    height: 36, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
    paddingHorizontal: 12, marginTop: 6,
  },
  doseControl: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    height: 36, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 18,
    paddingHorizontal: 8, marginTop: 6,
  },
  circleBtn: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE',
  },
  circleBtnText: { fontSize: 18, color: '#1D4ED8', lineHeight: 18 },
  doseValue: { minWidth: 22, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111827' },

  timeChips: { paddingVertical: 6 },
  timeChip: {
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16,
    borderWidth: 1, borderColor: '#E5E7EB', marginRight: 6, backgroundColor: '#FFFFFF',
  },
  timeChipActive: { backgroundColor: '#60A5FA20', borderColor: '#3B82F6' },
  timeChipText: { fontSize: 12, color: '#111827' },
  timeChipTextActive: { fontWeight: '700', color: '#1D4ED8' },

  saveBtn: { marginTop: 8, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D4ED8' },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  /* بطاقات محفوظة (أفقية) */
  savedList: { paddingVertical: 10, paddingRight: 4 },
  card: {
    width: 220, padding: 10, marginRight: 10, backgroundColor: '#EDF2F3',
    borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
    shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2, elevation: 1, position: 'relative',
  },
  cardClose: { position: 'absolute', top: 6, right: 6, zIndex: 10, padding: 2 },
  cardCloseText: { fontSize: 16, color: '#EF4444' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  cardIcon: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' }, // مكان صورتك
  cardName: { fontSize: 15, fontWeight: '700', color: '#111827', maxWidth: 160 },
  cardRange: { fontSize: 11, color: '#6B7280' },
  cardSubtitle: { fontSize: 12, color: '#007AC2', marginBottom: 4 , fontWeight: '700'},
  cardTimesRow: { flexDirection: 'row', flexWrap: 'wrap' },
  cardTimePill: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 12, backgroundColor: '#F3F4F6', marginRight: 6, marginBottom: 6 },
  cardTimeText: { fontSize: 11, color: '#007AC2' , fontWeight: '700'},

  /* أسفل الصفحة */
  footer: { paddingVertical: 10, alignSelf: 'stretch' },
  footerText: { writingDirection: 'rtl', fontSize: 12, color: '#374151' },
});
