// src/screens/DrugCalendar/DrugCalendarScreen.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  SafeAreaView,
} from 'react-native';

/* ========= أدوات التاريخ (بسيطة بدون مكتبات) ========= */
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const WEEK = ['S','M','T','W','T','F','S']; // يبدأ من الأحد

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function sameDate(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

/* ========= شاشة التقويم ========= */
export default function DrugCalendarScreen({ navigation }: any) {
  // شهر الارتكاز
  const [anchor, setAnchor] = React.useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  // مدى التواريخ المختار: [بداية, نهاية]
  const [selectedRange, setSelectedRange] = React.useState<[Date | null, Date | null]>([null, null]);

  // لوحة السنوات المصغّرة
  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const [yearBlockStart, setYearBlockStart] = React.useState(() => anchor.getFullYear() - 6); // 12 سنة حول الحالية

  // مصفوفة الأيام (6 أسابيع × 7 أعمدة) — أسبوع يبدأ الأحد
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

  // اختيار يوم (مدى)
  const onSelectDay = (d: Date) => {
    const [startDate, endDate] = selectedRange;
    if (!startDate || (startDate && endDate)) {
      setSelectedRange([d, null]);
    } else {
      if (d.getTime() < startDate.getTime()) setSelectedRange([d, startDate]);
      else setSelectedRange([startDate, d]);
    }
  };

  /* ===== تنقّل الشهور والسنين ===== */
  const goPrevMonth = () => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
  const goNextMonth = () => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1));

  const goPrevYear = () => {
    setAnchor(a => {
      const prevYear = a.getFullYear() - 1;
      const prev = new Date(prevYear, a.getMonth(), 1);
      if (showYearPicker) setYearBlockStart(prevYear - 6); // حرّك بلوك اللوحة
      return prev;
    });
  };

  const goNextYear = () => {
    setAnchor(a => {
      const nextYear = a.getFullYear() + 1;
      const next = new Date(nextYear, a.getMonth(), 1);
      if (showYearPicker) setYearBlockStart(nextYear - 6); // حرّك بلوك اللوحة
      return next;
    });
  };

  const setMonthIndex = (mIndex: number) => setAnchor(new Date(anchor.getFullYear(), mIndex, 1));

  // عنوان المدى المختار
  const titleForSelected = React.useMemo(() => {
    const [startDate, endDate] = selectedRange;
    const fmt = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
    if (!startDate) return 'Select a date range';
    if (startDate && endDate) return `${fmt(startDate)} - ${fmt(endDate)}`;
    return `${fmt(startDate)} - Select end date`;
  }, [selectedRange]);

  // Label واضح للمدى المختار (من → إلى)
  const selectedRangeLabel = React.useMemo(() => {
    const [s, e] = selectedRange;
    const fmt = (d: Date) =>
      `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!s) return '';
    if (s && e) return `${fmt(s)} - ${fmt(e)}`;
    return `${fmt(s)} - Select end date`;
  }, [selectedRange]);
  

  // 12 سنة في البلوك الحالي
  const years = React.useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => yearBlockStart + i);
  }, [yearBlockStart]);

  // العنوان يفتح/يقفل لوحة السنوات دائمًا
  const onTitlePress = () => {
    setYearBlockStart(anchor.getFullYear() - 6);
    setShowYearPicker(v => !v);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* رجوع (اختياري) */}
        <View style={styles.topBar}>
          
          {/* شريط الأشهر */}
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

        {/* رأس: أسهم سنة/شهر + العنوان (العنوان يفتح/يقفل لوحة السنين دائمًا) */}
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

        {/* لوحة اختيار السنين (تبقى مفتوحة بعد الاختيار وتقدر تغيّر سنة ثانية) */}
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
                      setShowYearPicker(false); // 👈 اقفل اللوحة بعد الاختيار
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

        {/* أسماء أيام الأسبوع */}
        <View style={styles.weekRow}>
          {WEEK.map((d) => (
            <Text key={d} style={[styles.weekName, styles.col]}>{d}</Text>
          ))}
        </View>

        {/* شبكة الشهر — أحجام ثابتة */}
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

        {/* المدى المختار (من → إلى) */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>التاريخ المختار: {selectedRangeLabel}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ========= أنماط (أحجام ثابتة لا تتغير) ========= */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },

  /* أعلى الصفحة */
  topBar: {
    height: 56, // Increased height to accommodate months FlatList
    flexDirection: 'row',
    justifyContent: 'flex-end', // Changed from 'space-between' to 'flex-end'
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  backText: { fontSize: 14, writingDirection: 'rtl', color: '#2563eb' },

  /* شريط الأشهر — حجم منطقي */
  monthsBar: {
    paddingVertical: 3,   // Reduced padding
    paddingHorizontal: 2,
    marginBottom: 0, // Removed margin-bottom
    backgroundColor: '#F7F9FC',
    borderRadius: 12,
    flexGrow: 1, // Allow months bar to grow and take available space
    // alignSelf: 'stretch', // Removed, handled by topBar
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
  monthPillActive: {
    backgroundColor: '#60a5fa',
    borderColor: '#3b82f6',
  },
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
    flexGrow: 1,         // ياخذ المساحة الوسطي بالكامل
    flexShrink: 1,       // يسمح بالنقص المرن بدل القص المبكر
    marginHorizontal: 8, // مسافة بسيطة عن الأسهم
    // احذف maxWidth تمامًا
  },
  selectedTitleLink: {
    textDecorationLine: 'underline',
    color: '#2563eb',
  },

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
    width: '24%',            // 4 أعمدة تقريبًا
    height: 34,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  yearCellActive: {
    backgroundColor: '#E6F3FB',
    borderColor: '#93C5FD',
  },
  yearText: { fontSize: 13, color: '#111827' },
  yearTextActive: { fontWeight: '700' },

  /* أسماء الأيام */
  weekRow: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  weekName: { textAlign: 'center', fontWeight: '700', fontSize: 11, color: '#111827' },
  col: { width: '14.2857%' }, // 100/7

  /* شبكة الأيام */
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
  },
  dim: { opacity: 0.35 },
  dayNum: { fontSize: 13, color: '#111827' },

  /* تمييز المدى */
  cellBase: { backgroundColor: '#E6F3FB' },
  cellInRange: { backgroundColor: '#D1FAE5' },
  cellStart: {
    backgroundColor: '#A7F3D0',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  cellEnd: {
    backgroundColor: '#A7F3D0',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  dayNumActive: { fontWeight: '700' },

  /* أسفل الصفحة */
  footer: { paddingVertical: 10, alignSelf: 'stretch' },
  footerText: { writingDirection: 'rtl', fontSize: 12, color: '#374151' },
});
