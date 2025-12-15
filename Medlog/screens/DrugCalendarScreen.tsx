// screens/DrugCalendarScreen.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  Platform,
  Dimensions,
  Switch,
  ActivityIndicator,   // ⬅️ لودنق
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker, {
  DateTimePickerEvent,
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import TopBar from '../components/TopBar';
import { createQuickSchedule } from '../services/schedules';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const scale = (size: number) => (width / guidelineBaseWidth) * size;

const MED_ICONS = ['pill', 'needle', 'medical-bag', 'hospital-box', 'stethoscope'] as const;
type MedIconName = (typeof MED_ICONS)[number];

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WEEK = ['S', 'M', 'TU', 'W', 'T', 'F', 'S'];

// Days of week (English keys required by API)
const DOW: { key: 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'; label: string }[] = [
  { key: 'Sun', label: 'Sun/أحد' },
  { key: 'Mon', label: 'Mon/إث' },
  { key: 'Tue', label: 'Tue/ث' },
  { key: 'Wed', label: 'Wed/ر' },
  { key: 'Thu', label: 'Thu/خ' },
  { key: 'Fri', label: 'Fri/ج' },
  { key: 'Sat', label: 'Sat/س' },
];

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function sameDate(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function ymd(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
function formatTime12(date: Date) {
  let h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const ap = h < 12 ? 'صباحًا' : 'مساءً';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ap}`;
}
function formatTime24(date: Date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function DrugCalendarScreen() {
  const router = useRouter();

  // subjectId من الروت (للتابعين) إن وجد، وإلا نستخدم self
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

  // اليوم الحقيقي (بداية اليوم)
  const today = React.useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);

  // يبدأ على الشهر الحالي
  const [anchor, setAnchor] = React.useState<Date>(() => startOfMonth(new Date()));

  const [selectedRange, setSelectedRange] = React.useState<[Date | null, Date | null]>([null, null]);
  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const [yearBlockStart, setYearBlockStart] = React.useState<number>(() => anchor.getFullYear() - 6);

  const days = React.useMemo(() => {
    const start = startOfMonth(anchor);
    const startOffset = start.getDay();
    const gridStart = addDays(start, -startOffset);
    const cells: { date: Date; inCurrentMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(gridStart, i);
      cells.push({ date: d, inCurrentMonth: d.getMonth() === anchor.getMonth() });
    }
    return cells;
  }, [anchor]);

  const onSelectDay = (d: Date) => {
    const isPast = d < today;
    if (isPast) return;

    const [s, e] = selectedRange;
    if (!s || (s && e)) setSelectedRange([d, null]);
    else setSelectedRange(d.getTime() < s.getTime() ? [d, s] : [s, d]);
  };

  const goPrevMonth = () => setAnchor((a) => new Date(a.getFullYear(), a.getMonth() - 1, 1));
  const goNextMonth = () => setAnchor((a) => new Date(a.getFullYear(), a.getMonth() + 1, 1));
  const setMonthIndex = (mIndex: number) => setAnchor(new Date(anchor.getFullYear(), mIndex, 1));

  const selectedRangeLabel = React.useMemo(() => {
    const [s, e] = selectedRange;
    const fmt = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!s) return '';
    if (s && e) return `${fmt(s)} - ${fmt(e)}`;
    return `${fmt(s)} - Select end date`;
  }, [selectedRange]);

  const years = React.useMemo(() => Array.from({ length: 12 }, (_, i) => yearBlockStart + i), [yearBlockStart]);

  // الإدخال والحفظ
  const [drugName, setDrugName] = React.useState('');
  const [dosage, setDosage] = React.useState('');
  const [instructions, setInstructions] = React.useState('');
  const [doseCount, setDoseCount] = React.useState(1);
  const [selectedTimes, setSelectedTimes] = React.useState<Date[]>([]);
  const incDose = () => setDoseCount((c) => Math.min(12, c + 1));
  const decDose = () => setDoseCount((c) => Math.max(1, c - 1));
  const removeTime = (d: Date) => setSelectedTimes((prev) => prev.filter((x) => x.getTime() !== d.getTime()));

  // خيار تحديد الأيام
  const [useDayFilter, setUseDayFilter] = React.useState(false);
  const [selectedDays, setSelectedDays] = React.useState<Set<string>>(new Set());
  const toggleDay = (k: string) => {
    setSelectedDays((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  };

  // Time Picker
  const [timeIOSVisible, setTimeIOSVisible] = React.useState(false);
  const [tempTime, setTempTime] = React.useState<Date>(new Date());
  const [lastPickedTime, setLastPickedTime] = React.useState<Date | null>(null);

  const openTimePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: lastPickedTime ?? new Date(),
        mode: 'time',
        is24Hour: false,
        display: 'spinner',
        onChange: (e: DateTimePickerEvent, date?: Date) => {
          if (e.type !== 'set' || !date) return;
          setLastPickedTime(date);
          setSelectedTimes((prev) => {
            const exists = prev.some((x) => x.getHours() === date.getHours() && x.getMinutes() === date.getMinutes());
            return exists ? prev : [...prev, date];
          });
        },
      });
    } else {
      setTempTime(lastPickedTime ?? new Date());
      setTimeIOSVisible(true);
    }
  };
  const confirmIOSTime = () => {
    setTimeIOSVisible(false);
    setLastPickedTime(tempTime);
    setSelectedTimes((prev) => {
      const exists = prev.some((x) => x.getHours() === tempTime.getHours() && x.getMinutes() === tempTime.getMinutes());
      return exists ? prev : [...prev, tempTime];
    });
  };

  const canSave = !!drugName.trim() && !!dosage.trim() && !!selectedRange[0] && selectedTimes.length > 0;

  const buildDaysForApi = (): string[] => {
    if (!useDayFilter) return DOW.map((d) => d.key);
    return Array.from(selectedDays) as any;
  };

  // ⬇️ لودنق أثناء الحفظ
  const [isSaving, setIsSaving] = React.useState(false);

  const addLocalCard = () => {
    const iconName = MED_ICONS[Math.floor(Math.random() * MED_ICONS.length)];
    const [s, e] = selectedRange;
    const range =
      s && e
        ? `${s.getDate()} ${MONTHS[s.getMonth()]} ${s.getFullYear()} - ${e.getDate()} ${MONTHS[e.getMonth()]} ${e.getFullYear()}`
        : '';
    setMeds((prev) => [
      {
        id: String(Date.now()),
        name: drugName.trim(),
        doseCount,
        times: [...selectedTimes],
        range,
        iconName,
      },
      ...prev,
    ]);
  };

  // ترجيع true عند نجاح الحفظ لاستخدامه لاحقًا
  const saveMed = async (): Promise<boolean> => {
    const [s, e] = selectedRange;

    if (!canSave) {
      Alert.alert('تنبيه', 'أدخل اسم الدواء والجرعة، اختر تاريخ البداية، وأضف وقتًا واحدًا على الأقل.');
      return false;
    }
    if (s! < today) {
      Alert.alert('تنبيه', 'لا يمكنك اختيار تاريخ بداية قبل اليوم الحالي.');
      return false;
    }
    if (!e) {
      Alert.alert('تنبيه', 'حدد تاريخ النهاية من التقويم.');
      return false;
    }
    if (useDayFilter && selectedDays.size === 0) {
      Alert.alert('تنبيه', 'اختر يومًا واحدًا على الأقل أو أوقف خيار "تحديد الأيام".');
      return false;
    }

    const subjId = subjectIdFromRoute || (await getSelfSubjectIdCached());
    if (!subjId) {
      Alert.alert('خطأ', 'تعذر جلب معرف المريض (subjectId). تأكد من تسجيل الدخول.');
      return false;
    }

    const payload = {
      subjectId: subjId,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
      medication: {
        name: drugName.trim(),
        dosage: dosage.trim(),
        instructions: instructions.trim() || '',
      },
      rule: {
        times: selectedTimes.map(formatTime24),
        daysOfWeek: buildDaysForApi(),
      },
      period: {
        startDate: ymd(s!),
        endDate: ymd(e!),
      },
    };

    try {
      setIsSaving(true);
      await createQuickSchedule(payload as any);
      Alert.alert('تم', 'تم إنشاء جدول الدواء بنجاح.');
      // reset form
      setDrugName('');
      setDosage('');
      setInstructions('');
      setDoseCount(1);
      setSelectedTimes([]);
      setSelectedRange([null, null]);
      setUseDayFilter(false);
      setSelectedDays(new Set());
      return true;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Request failed';
      Alert.alert('خطأ', String(msg));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  type MedItem = {
    id: string;
    name: string;
    doseCount: number;
    times: Date[];
    range: string;
    iconName: MedIconName;
  };
  const [meds, setMeds] = React.useState<MedItem[]>([]);

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      <TopBar title="إدارة الأدوية" onBack={() => router.replace('./services')} />

      <ScrollView
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!timeIOSVisible} // منع السحب أثناء مودال الوقت
      >
        {/* شريط الأشهر */}
        <View style={styles.topBarRow}>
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
                  <Text style={[styles.monthText, active && styles.monthTextActive]}>{item.label}</Text>
                </Pressable>
              );
            }}
          />
        </View>

        {/* رأس التنقل + العنوان */}
        <View style={styles.headerRow}>
          <Pressable onPress={goPrevMonth} style={styles.navBtn} hitSlop={8}>
            <Text style={styles.navIcon}>‹</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setYearBlockStart(anchor.getFullYear() - 6);
              setShowYearPicker((v) => !v);
            }}
          >
            <Text style={[styles.selectedTitle, styles.selectedTitleLink]} numberOfLines={1} ellipsizeMode="tail">
              {selectedRangeLabel || 'حدد الفترة'}
            </Text>
          </Pressable>

          <Pressable onPress={goNextMonth} style={styles.navBtn} hitSlop={8}>
            <Text style={styles.navIcon}>›</Text>
          </Pressable>
        </View>

        {/* اختيار سنوات (اختياري) */}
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
                      setAnchor((prev) => new Date(yr, prev.getMonth(), 1));
                      setYearBlockStart(yr - 6);
                      setShowYearPicker(false);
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

        {/* الأسبوع */}
        <View style={styles.weekRow}>
          {WEEK.map((d, i) => (
            <Text key={`${d}-${i}`} style={[styles.weekName, styles.col]}>
              {d}
            </Text>
          ))}
        </View>

        {/* شبكة الشهر */}
        <View style={styles.grid}>
          {days.map(({ date, inCurrentMonth }) => {
            const [s, e] = selectedRange;
            const isStart = !!s && sameDate(date, s);
            const isEnd = !!e && sameDate(date, e);
            const inOverallRange =
              !!s && date.getTime() >= s.getTime() && (e ? date.getTime() <= e.getTime() : sameDate(date, s));
            const inBetween = !!s && !!e && date.getTime() > s.getTime() && date.getTime() < e.getTime();

            const isPast = date < today;
            const disabled = isPast;

            return (
              <Pressable
                key={date.toISOString()}
                onPress={() => !disabled && onSelectDay(date)}
                style={[
                  styles.cell,
                  !inCurrentMonth && styles.dim,
                  inOverallRange && styles.cellBase,
                  inBetween && styles.cellInRange,
                  isStart && styles.cellStart,
                  isEnd && styles.cellEnd,
                  disabled && styles.disabledCell,
                ]}
                hitSlop={6}
              >
                <Text style={[styles.dayNum, inOverallRange && styles.dayNumActive, disabled && styles.dayNumDisabled]}>
                  {date.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* بطاقات محفوظة (اختياري) */}
        {meds.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.savedList}>
            {meds.map((m) => (
              <View key={m.id} style={styles.card}>
                <Pressable onPress={() => setMeds((prev) => prev.filter((x) => x.id !== m.id))} style={styles.cardClose}>
                  <Text style={styles.cardCloseText}>×</Text>
                </Pressable>
                <View style={styles.cardTopRow}>
                  <View style={styles.cardIcon}>
                    <MaterialCommunityIcons name={m.iconName} size={18} color="#1D4ED8" />
                  </View>
                  <View style={{ marginLeft: 6 }}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {m.name}
                    </Text>
                    <Text style={styles.cardRange} numberOfLines={1}>
                      {m.range}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSubtitle}>عدد الجرعات: {m.doseCount}</Text>
                <View style={styles.cardTimesRow}>
                  {m.times.map((t, idx) => (
                    <View key={`${t.getTime()}-${idx}`} style={styles.cardTimePill}>
                      <Text style={styles.cardTimeText}>{formatTime12(t)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* الإدخال */}
        <View style={styles.addBox}>
          <View style={styles.rowBetween}>
            <View style={styles.nameBox}>
              <Text style={styles.formLabelBlue}>اسم الدواء الذي تأخذه؟</Text>
              <TextInput
                value={drugName}
                onChangeText={setDrugName}
                placeholder="ادخل اسم الدواء"
                placeholderTextColor="#9CA3AF"
                style={styles.pillInput}
                editable={!isSaving}
              />
            </View>

            <View style={styles.doseBox}>
              <Text style={styles.formLabelBlue}>عدد جرعات الدواء</Text>
              <View style={styles.doseControl}>
                <Pressable onPress={decDose} style={styles.circleBtn} disabled={isSaving}>
                  <Text style={styles.circleBtnText}>−</Text>
                </Pressable>
                <Text style={styles.doseValue}>{doseCount}</Text>
                <Pressable onPress={incDose} style={styles.circleBtn} disabled={isSaving}>
                  <Text style={styles.circleBtnText}>＋</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <Text style={[styles.formLabelBlue, { marginTop: 10 }]}>جرعة الدواء (مثال: mg 50)</Text>
          <TextInput
            value={dosage}
            onChangeText={setDosage}
            placeholder="mg 50"
            placeholderTextColor="#9CA3AF"
            style={styles.pillInput}
            editable={!isSaving}
          />

          <Text style={[styles.formLabelBlue, { marginTop: 10 }]}>تعليمات الاستخدام (اختياري)</Text>
          <TextInput
            value={instructions}
            onChangeText={setInstructions}
            placeholder="قبل الأكل بنصف ساعة"
            placeholderTextColor="#9CA3AF"
            style={styles.pillInput}
            editable={!isSaving}
          />

          {/* اختيار الأيام */}
          <View style={styles.daysHeaderRow}>
            <Text style={styles.daysHeaderTitle}>الأيام</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: '#374151' }}>تحديد الأيام؟</Text>
              <Switch value={useDayFilter} onValueChange={setUseDayFilter} disabled={isSaving} />
            </View>
          </View>

          {useDayFilter && (
            <View style={styles.daysRow}>
              {DOW.map((d) => {
                const active = selectedDays.has(d.key);
                return (
                  <Pressable
                    key={d.key}
                    onPress={() => !isSaving && toggleDay(d.key)}
                    style={[styles.dayChip, active && styles.dayChipActive, isSaving && { opacity: 0.6 }]}
                    disabled={isSaving}
                  >
                    <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{d.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={[styles.formLabelBlue, { alignSelf: 'center', marginTop: 10 }]}>الوقت</Text>
          <Pressable onPress={openTimePicker} style={styles.timeField} disabled={isSaving}>
            <MaterialCommunityIcons name="clock-time-four-outline" size={18} color="#1D4ED8" />
            <Text style={styles.timeFieldText}>
              {lastPickedTime ? formatTime12(lastPickedTime) : 'اضغط لتحديد الوقت'}
            </Text>
          </Pressable>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
            {selectedTimes.map((t) => (
              <Pressable key={t.getTime()} onPress={() => !isSaving && removeTime(t)} style={styles.timeChipSel} disabled={isSaving}>
                <Text style={styles.timeChipSelText}>{formatTime12(t)}  ×</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable
            onPress={async () => {
              if (isSaving) return;
              const ok = await saveMed();
              if (ok) addLocalCard();
            }}
            disabled={!canSave || isSaving}
            style={[styles.saveBtn, (!canSave || isSaving) && { opacity: 0.5 }]}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>حفظ</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>التاريخ المختار: {selectedRangeLabel || '—'}</Text>
        </View>
      </ScrollView>

      {/* iOS time modal */}
      <Modal visible={timeIOSVisible} transparent animationType="slide" onRequestClose={() => setTimeIOSVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>اختر الوقت</Text>

            <View style={styles.pickerWrap}>
              <DateTimePicker
                value={tempTime}
                mode="time"
                display="spinner"
                is24Hour={false}
                onChange={(_: DateTimePickerEvent, d?: Date) => d && setTempTime(d)}
                style={styles.iosPicker}
                // @ts-ignore iOS only
                textColor="#111827"
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setTimeIOSVisible(false)} style={[styles.modalBtn, styles.modalBtnSecondary]}>
                <Text style={styles.modalBtnSecondaryText}>إلغاء</Text>
              </Pressable>
              <Pressable onPress={confirmIOSTime} style={[styles.modalBtn, styles.modalBtnPrimary]}>
                <Text style={styles.modalBtnPrimaryText}>تم</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* زخارف سفلية */}
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />
    </SafeAreaView>
  );
}

/* ========= أنماط ========= */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },

  // ===== Modal Styles =====
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 20,
    paddingBottom: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 8,
    elevation: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 12, textAlign: 'center' },

  pickerWrap: {
    alignSelf: 'stretch',
    height: Platform.OS === 'ios' ? 220 : undefined,
    justifyContent: 'center',
  },
  iosPicker: {
    alignSelf: 'stretch',
    height: Platform.OS === 'ios' ? 216 : undefined,
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    alignSelf: 'stretch',
    gap: 12,
  },
  modalBtn: { flex: 1, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalBtnSecondary: { backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB', marginRight: 6 },
  modalBtnSecondaryText: { color: '#374151', fontWeight: '700', fontSize: 15 },
  modalBtnPrimary: { backgroundColor: '#1D4ED8', marginLeft: 6 },
  modalBtnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  pageContent: { paddingHorizontal: 12, paddingBottom: 24, backgroundColor: 'transparent', alignItems: 'center' },

  topBarRow: { height: 56, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', alignSelf: 'stretch' },
  monthsBar: { paddingVertical: 3, paddingHorizontal: 2, marginBottom: 0, backgroundColor: '#F7F9FC', borderRadius: 12, flexGrow: 1 },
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

  headerRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  navBtn: { padding: 6 },
  navIcon: { fontSize: 18, color: '#111827' },
  selectedTitle: { fontSize: 16, fontWeight: '700', textTransform: 'uppercase', textAlign: 'center', flexGrow: 1, flexShrink: 1, marginHorizontal: 8 },
  selectedTitleLink: { textDecorationLine: 'underline', color: '#2563eb' },

  yearPickerWrapper: { marginTop: 6, padding: 8, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, alignSelf: 'stretch', backgroundColor: '#FFFFFF' },
  yearPickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  yearPickerTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  yearPickerNav: { fontSize: 12, color: '#2563eb' },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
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

  weekRow: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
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
  },
  dim: { opacity: 0.35 },
  dayNum: { fontSize: 13, color: '#111827' },
  disabledCell: { backgroundColor: '#F5F5F5' },
  dayNumDisabled: { color: '#9CA3AF' },
  cellBase: { backgroundColor: '#E6F3FB' },
  cellInRange: { backgroundColor: '#A8CBE0' },
  cellStart: { backgroundColor: '#189CEA', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  cellEnd: { backgroundColor: '#189CEA', borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  dayNumActive: { fontWeight: '700' },

  addBox: {
    marginTop: 8,
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 10,
  },

  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },

  formLabelBlue: { fontSize: 14, color: '#007AC2', fontWeight: '700', textAlign: 'right', writingDirection: 'rtl', marginBottom: 6 },
  pillInput: {
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#111827',
  },

  nameBox: { flex: 1 },
  doseBox: { flex: 0.6 },

  doseControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 42,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 21,
    paddingHorizontal: 8,
  },
  circleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  circleBtnText: { fontSize: 18, color: '#1D4ED8', lineHeight: 18 },
  doseValue: { minWidth: 22, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111827' },

  daysHeaderRow: { marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  daysHeaderTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  dayChip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB' },
  dayChipActive: { backgroundColor: '#E6F3FB', borderColor: '#93C5FD' },
  dayChipText: { color: '#374151', fontWeight: '700' },
  dayChipTextActive: { color: '#1D4ED8' },

  timeField: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  timeFieldText: { fontSize: 14, color: '#111827', fontWeight: '700' },

  timeChipSel: {
    marginHorizontal: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#E6F3FB',
    borderWidth: 1,
    borderColor: '#93C5FD',
  },
  timeChipSelText: { color: '#1D4ED8', fontWeight: '700' },

  saveBtn: { marginTop: 12, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D4ED8' },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  savedList: { paddingVertical: 10, paddingRight: 4, alignSelf: 'stretch' },
  card: {
    width: 220,
    padding: 10,
    marginRight: 10,
    backgroundColor: '#EDF2F3',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 1,
    position: 'relative',
  },
  cardClose: { position: 'absolute', top: 6, right: 6, zIndex: 10, padding: 2 },
  cardCloseText: { fontSize: 16, color: '#EF4444' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  cardIcon: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
  cardName: { fontSize: 15, fontWeight: '700', color: '#111827', maxWidth: 160 },
  cardRange: { fontSize: 11, color: '#6B7280' },
  cardSubtitle: { fontSize: 12, color: '#007AC2', marginBottom: 4, fontWeight: '700' },
  cardTimesRow: { flexDirection: 'row', flexWrap: 'wrap' },
  cardTimePill: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 12, backgroundColor: '#F3F4F6', marginRight: 6, marginBottom: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  cardTimeText: { fontSize: 11, color: '#007AC2', fontWeight: '700' },

  footer: { paddingVertical: 10, alignSelf: 'stretch' },
  footerText: { writingDirection: 'rtl', fontSize: 12, color: '#374151' },

  bottomCircleBig: {
    position: 'absolute',
    right: -scale(20),
    bottom: -scale(170),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -scale(90),
    bottom: -scale(130),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: '#007AC2',
  },
});
