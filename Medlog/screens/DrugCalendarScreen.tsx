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
  Alert,
  Modal,
  Platform,
  Dimensions,
  I18nManager,
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import DateTimePicker, {
  DateTimePickerEvent,
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const scale = (size: number) => (width / guidelineBaseWidth) * size;

const MED_ICONS = ['pill','needle','medical-bag','hospital-box','stethoscope'] as const;
type MedIconName = typeof MED_ICONS[number];

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const WEEK = ['S','M','TU','W','T','F','S'];

function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function sameDate(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function formatTime12(date: Date) {
  let h = date.getHours();
  const m = String(date.getMinutes()).padStart(2,'0');
  const ap = h < 12 ? 'صباحًا' : 'مساءً';
  h = h % 12; if (h===0) h = 12;
  return `${h}:${m} ${ap}`;
}

export default function DrugCalendarScreen() {
  const router = useRouter();

  // يبدأ على الشهر الحالي
  const [anchor, setAnchor] = React.useState(() => startOfMonth(new Date()));

  const [selectedRange, setSelectedRange] = React.useState<[Date | null, Date | null]>([null, null]);
  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const [yearBlockStart, setYearBlockStart] = React.useState(() => anchor.getFullYear() - 6);

  const days = React.useMemo(() => {
    const start = startOfMonth(anchor);
    const startOffset = start.getDay(); // 0=الأحد
    const gridStart = addDays(start, -startOffset);
    const cells: {date: Date; inCurrentMonth: boolean}[] = [];
    for (let i=0;i<42;i++){
      const d = addDays(gridStart, i);
      cells.push({ date: d, inCurrentMonth: d.getMonth() === anchor.getMonth() });
    }
    return cells;
  }, [anchor]);

  const onSelectDay = (d: Date) => {
    const [s, e] = selectedRange;
    if (!s || (s && e)) setSelectedRange([d, null]);
    else setSelectedRange(d.getTime() < s.getTime() ? [d, s] : [s, d]);
  };

  // ← → تنقّل شهري فقط
  const goPrevMonth = () => setAnchor(a => new Date(a.getFullYear(), a.getMonth()-1, 1));
  const goNextMonth = () => setAnchor(a => new Date(a.getFullYear(), a.getMonth()+1, 1));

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
  const onTitlePress = () => { setYearBlockStart(anchor.getFullYear() - 6); setShowYearPicker(v => !v); };

  // الإدخال والحفظ
  const [drugName, setDrugName] = React.useState('');
  const [doseCount, setDoseCount] = React.useState(1);
  const [selectedTimes, setSelectedTimes] = React.useState<string[]>([]);
  const incDose = () => setDoseCount(c => Math.min(12, c+1));
  const decDose = () => setDoseCount(c => Math.max(1, c-1));
  const removeTime = (t: string) => setSelectedTimes(prev => prev.filter(x => x!==t));

  type MedItem = { id:string; name:string; doseCount:number; times:string[]; range:string; iconName:MedIconName; };
  const [meds, setMeds] = React.useState<MedItem[]>([]);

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
          const label = formatTime12(date);
          setSelectedTimes(prev => (prev.includes(label) ? prev : [...prev, label]));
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
    const label = formatTime12(tempTime);
    setSelectedTimes(prev => (prev.includes(label) ? prev : [...prev, label]));
  };

  const canSave = !!drugName.trim() && !!selectedRange[0] && selectedTimes.length>0;

  const saveMed = () => {
    if (!canSave) { Alert.alert('تنبيه','أدخل اسم الدواء، اختر تاريخ البداية، وأضف وقتًا واحدًا على الأقل.'); return; }
    if (selectedTimes.length < doseCount) { Alert.alert('تنبيه','عدد الأوقات أقل من عدد الجرعات.'); return; }

    const iconName = MED_ICONS[Math.floor(Math.random()*MED_ICONS.length)];
    const item: MedItem = {
      id: String(Date.now()),
      name: drugName.trim(),
      doseCount,
      times: [...selectedTimes],
      range: selectedRangeLabel || titleForSelected,
      iconName,
    };
    setMeds(prev => [item, ...prev]);
    setDrugName(''); setDoseCount(1); setSelectedTimes([]); setLastPickedTime(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* ╭── الدوائر الزخرفية (خلفية) ───────────────────────╮ */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />
      {/* ╰──────────────────────────────────────────────────╯ */}

      {/* هيدر الرجوع */}
      <View style={styles.backHeader}>
        <Pressable onPress={() => router.replace("/services")} style={styles.backBtn} hitSlop={8}>
  <View style={styles.backRow}>
    <Text style={styles.backText}>الرجوع</Text>
    <Ionicons
      name="chevron-forward-outline"
      size={scale(20)}
      color="#007AC2"
      style={{ marginStart: scale(6) }}
    />
  </View>
</Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        {/* شريط الأشهر */}
        <View style={styles.topBar}>
          <FlatList
            data={MONTHS.map((m,i)=>({label:m,index:i}))}
            keyExtractor={(it)=>it.label}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monthsBar}
            renderItem={({item})=>{
              const active = item.index === anchor.getMonth();
              return (
                <Pressable onPress={()=>setMonthIndex(item.index)} style={[styles.monthPill, active && styles.monthPillActive]} hitSlop={8}>
                  <Text style={[styles.monthText, active && styles.monthTextActive]}>{item.label}</Text>
                </Pressable>
              );
            }}
          />
        </View>

        {/* رأس التنقل + العنوان */}
        <View style={styles.headerRow}>
          <Pressable onPress={goPrevMonth} style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>‹</Text></Pressable>

          <Pressable onPress={onTitlePress}>
            <Text style={[styles.selectedTitle, styles.selectedTitleLink]} numberOfLines={1} ellipsizeMode="tail">
              {selectedRangeLabel}
            </Text>
          </Pressable>

          <Pressable onPress={goNextMonth} style={styles.navBtn} hitSlop={8}><Text style={styles.navIcon}>›</Text></Pressable>
        </View>

        {/* اختيار سنوات (اختياري) */}
        {showYearPicker && (
          <View style={styles.yearPickerWrapper}>
            <View style={styles.yearPickerHeader}>
              <Pressable onPress={()=>setYearBlockStart(s=>s-12)} hitSlop={8}><Text style={styles.yearPickerNav}>« Prev</Text></Pressable>
              <Text style={styles.yearPickerTitle}>{years[0]} - {years[years.length-1]}</Text>
              <Pressable onPress={()=>setYearBlockStart(s=>s+12)} hitSlop={8}><Text style={styles.yearPickerNav}>Next »</Text></Pressable>
            </View>
            <View style={styles.yearGrid}>
              {years.map(yr=>{
                const active = yr === anchor.getFullYear();
                return (
                  <Pressable key={yr} style={[styles.yearCell, active && styles.yearCellActive]}
                    onPress={()=>{ setAnchor(prev=>new Date(yr, prev.getMonth(), 1)); setYearBlockStart(yr-6); setShowYearPicker(false); }}
                    hitSlop={6}>
                    <Text style={[styles.yearText, active && styles.yearTextActive]}>{yr}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* الأسبوع */}
        <View style={styles.weekRow}>
          {WEEK.map((d,i)=>(<Text key={`${d}-${i}`} style={[styles.weekName, styles.col]}>{d}</Text>))}
        </View>

        {/* شبكة الشهر */}
        <View style={styles.grid}>
          {days.map(({date,inCurrentMonth})=>{
            const [s,e] = selectedRange;
            const isStart = !!s && sameDate(date, s);
            const isEnd   = !!e && sameDate(date, e);
            const inOverallRange =
              !!s && date.getTime() >= s.getTime() &&
              (e ? date.getTime() <= e.getTime() : sameDate(date, s));
            const inBetween = !!s && !!e && date.getTime() > s.getTime() && date.getTime() < e.getTime();

            return (
              <Pressable key={date.toISOString()} onPress={()=>onSelectDay(date)}
                style={[
                  styles.cell,
                  !inCurrentMonth && styles.dim,
                  inOverallRange && styles.cellBase,
                  inBetween && styles.cellInRange,
                  isStart && styles.cellStart,
                  isEnd && styles.cellEnd,
                ]} hitSlop={6}>
                <Text style={[styles.dayNum, inOverallRange && styles.dayNumActive]}>{date.getDate()}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* بطاقات محفوظة */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.savedList}>
          {meds.map(m=>(
            <View key={m.id} style={styles.card}>
              <Pressable onPress={()=>setMeds(prev=>prev.filter(x=>x.id!==m.id))} style={styles.cardClose}><Text style={styles.cardCloseText}>×</Text></Pressable>
              <View style={styles.cardTopRow}>
                <View style={styles.cardIcon}><MaterialCommunityIcons name={m.iconName} size={18} color="#1D4ED8"/></View>
                <View style={{marginLeft:6}}>
                  <Text style={styles.cardName} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.cardRange} numberOfLines={1}>{m.range}</Text>
                </View>
              </View>
              <Text style={styles.cardSubtitle}>عدد الجرعات: {m.doseCount}</Text>
              <View style={styles.cardTimesRow}>
                {m.times.map((t,idx)=>(
                  <Pressable key={`${t}-${idx}`} style={styles.cardTimePill} onPress={()=>removeTime(t)}>
                    <Text style={styles.cardTimeText}>{t}  ×</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* الإدخال */}
        <View style={styles.addBox}>
          {/* ✅ نفس الصف ومتراصة من الأعلى */}
          <View style={styles.rowBetween}>
            <View style={styles.nameBox}>
              <Text style={styles.formLabelBlue}>اسم الدواء الذي تأخذه؟</Text>
              <TextInput
                value={drugName}
                onChangeText={setDrugName}
                placeholder="ادخل اسم الدواء"
                placeholderTextColor="#9CA3AF"
                style={styles.pillInput}
              />
            </View>

            <View style={styles.doseBox}>
              <Text style={styles.formLabelBlue}>عدد جرعات الدواء</Text>
              <View style={styles.doseControl}>
                <Pressable onPress={decDose} style={styles.circleBtn}><Text style={styles.circleBtnText}>−</Text></Pressable>
                <Text style={styles.doseValue}>{doseCount}</Text>
                <Pressable onPress={incDose} style={styles.circleBtn}><Text style={styles.circleBtnText}>＋</Text></Pressable>
              </View>
            </View>
          </View>

          <Text style={[styles.formLabelBlue, { alignSelf: 'center', marginTop: 10 }]}>الوقت</Text>

          <Pressable onPress={openTimePicker} style={styles.timeField}>
            <MaterialCommunityIcons name="clock-time-four-outline" size={18} color="#1D4ED8" />
            <Text style={styles.timeFieldText}>
              {lastPickedTime ? formatTime12(lastPickedTime) : 'اضغط لتحديد الوقت'}
            </Text>
          </Pressable>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
            {selectedTimes.map(t=>(
              <Pressable key={t} onPress={()=>removeTime(t)} style={styles.timeChipSel}>
                <Text style={styles.timeChipSelText}>{t}  ×</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable onPress={saveMed} disabled={!canSave} style={[styles.saveBtn, !canSave && {opacity:0.5}]}>
            <Text style={styles.saveBtnText}>حفظ</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>التاريخ المختار: {selectedRangeLabel}</Text>
        </View>
      </ScrollView>

      {/* iOS time modal */}
      <Modal visible={timeIOSVisible} transparent animationType="slide" onRequestClose={()=>setTimeIOSVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>اختر الوقت</Text>
            <DateTimePicker
              value={tempTime}
              mode="time"
              display="spinner"
              is24Hour={false}
              onChange={(_: DateTimePickerEvent, d?: Date)=> d && setTempTime(d)}
              style={{ alignSelf: 'stretch' }}
              // @ts-ignore iOS only
              textColor="#111827"
            />
            <View style={styles.modalActions}>
              <Pressable onPress={()=>setTimeIOSVisible(false)} style={[styles.modalBtn, styles.modalBtnSecondary]}><Text style={styles.modalBtnSecondaryText}>إلغاء</Text></Pressable>
              <Pressable onPress={confirmIOSTime} style={[styles.modalBtn, styles.modalBtnPrimary]}><Text style={styles.modalBtnPrimaryText}>تم</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ========= أنماط ========= */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },

  // هيدر الرجوع (أعلى الشاشة)
  backHeader: {
    paddingHorizontal: scale(12),
    paddingTop: scale(6),
    alignItems: 'flex-end',
  },
  backBtn: { paddingVertical: scale(6), paddingHorizontal: scale(6), borderRadius: scale(12) },
  backRow: { flexDirection: 'row-reverse', alignItems: 'center' },
  backText: { fontSize: scale(16), fontWeight: '600', color: '#007AC2' },

  pageContent: { paddingHorizontal: 12, paddingBottom: 24, backgroundColor: 'transparent', alignItems: 'center' },

  topBar: { height: 56, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', alignSelf: 'stretch' },
  monthsBar: { paddingVertical: 3, paddingHorizontal: 2, marginBottom: 0, backgroundColor: '#F7F9FC', borderRadius: 12, flexGrow: 1 },
  monthPill: { paddingVertical: 2.5, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginHorizontal: 3, minWidth: 42, alignItems: 'center', justifyContent: 'center' },
  monthPillActive: { backgroundColor: '#60a5fa', borderColor: '#3b82f6' },
  monthText: { fontSize: 11, color: '#4b5563' },
  monthTextActive: { fontWeight: '700', color: '#fff' },

  headerRow: { marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  navBtn: { padding: 6 },
  navIcon: { fontSize: 18, color: '#111827' },
  selectedTitle: { fontSize: 16, fontWeight: '700', textTransform: 'uppercase', textAlign: 'center', flexGrow: 1, flexShrink: 1, marginHorizontal: 8 },
  selectedTitleLink: { textDecorationLine: 'underline', color: '#2563eb' },

  yearPickerWrapper: { marginTop: 6, padding: 8, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, alignSelf: 'stretch', backgroundColor: '#FFFFFF' },
  yearPickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  yearPickerTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  yearPickerNav: { fontSize: 12, color: '#2563eb' },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  yearCell: { width: '24%', height: 34, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  yearCellActive: { backgroundColor: '#E6F3FB', borderColor: '#93C5FD' },
  yearText: { fontSize: 13, color: '#111827' },
  yearTextActive: { fontWeight: '700' },

  weekRow: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  weekName: { textAlign: 'center', fontWeight: '700', fontSize: 11, color: '#111827' },
  col: { width: '14.2857%' },
  grid: { marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, overflow: 'hidden', alignSelf: 'stretch' },
  cell: { width: '14.2857%', height: 40, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  dim: { opacity: 0.35 },
  dayNum: { fontSize: 13, color: '#111827' },
  cellBase: { backgroundColor: '#E6F3FB' },
  cellInRange: { backgroundColor: '#A8CBE0' },
  cellStart: { backgroundColor: '#189CEA', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  cellEnd: { backgroundColor: '#189CEA', borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  dayNumActive: { fontWeight: '700' },

  addBox: { marginTop: 8, alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 10 },

  // ✅ توحيد المحاذاة عشان العنصرين يكونون على نفس الصف ومن الأعلى
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },

  formLabelBlue: { fontSize: 14, color: '#007AC2', fontWeight: '700', textAlign: 'right', writingDirection: 'rtl', marginBottom: 6 },
  pillInput: { height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', paddingHorizontal: 14, fontSize: 14, color: '#111827' },

  nameBox: { flex: 1 },
  doseBox: { flex: 0.6 },

  doseControl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 42, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 21, paddingHorizontal: 8 },
  circleBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' },
  circleBtnText: { fontSize: 18, color: '#1D4ED8', lineHeight: 18 },
  doseValue: { minWidth: 22, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111827' },

  timeField: { marginTop: 8, flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'center', paddingHorizontal: 14, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  timeFieldText: { fontSize: 14, color: '#111827', fontWeight: '700' },

  timeChipSel: { marginHorizontal: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#E6F3FB', borderWidth: 1, borderColor: '#93C5FD' },
  timeChipSelText: { color: '#1D4ED8', fontWeight: '700' },

  saveBtn: { marginTop: 12, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D4ED8' },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  savedList: { paddingVertical: 10, paddingRight: 4, alignSelf: 'stretch' },
  card: { width: 220, padding: 10, marginRight: 10, backgroundColor: '#EDF2F3', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 1 }, shadowRadius: 2, elevation: 1, position: 'relative' },
  cardClose: { position: 'absolute', top: 6, right: 6, zIndex: 10, padding: 2 },
  cardCloseText: { fontSize: 16, color: '#EF4444' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  cardIcon: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
  cardName: { fontSize: 15, fontWeight: '700', color: '#111827', maxWidth: 160 },
  cardRange: { fontSize: 11, color: '#6B7280' },
  cardSubtitle: { fontSize: 12, color: '#007AC2', marginBottom: 4 , fontWeight: '700'},
  cardTimesRow: { flexDirection: 'row', flexWrap: 'wrap' },
  cardTimePill: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 12, backgroundColor: '#F3F4F6', marginRight: 6, marginBottom: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  cardTimeText: { fontSize: 11, color: '#007AC2', fontWeight: '700' },

  footer: { paddingVertical: 10, alignSelf: 'stretch' },
  footerText: { writingDirection: 'rtl', fontSize: 12, color: '#374151' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#111827', textAlign: 'center', marginBottom: 8 },
  modalActions: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  modalBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modalBtnSecondary: { marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#fff' },
  modalBtnPrimary: { marginLeft: 8, backgroundColor: '#1D4ED8' },
  modalBtnSecondaryText: { color: '#111827', fontWeight: '700' },
  modalBtnPrimaryText: { color: '#fff', fontWeight: '700' },

  /* ╭── الدوائر الزخرفية ──────────────────────────────╮ */
  topCircleBig: {
    position: 'absolute',
    top: -scale(90),
    left: -scale(140),
    width: scale(240),
    height: scale(240),
    borderRadius: scale(120),
    backgroundColor: '#007AC2',
  },
  topCircleSmall: {
    position: 'absolute',
    top: -scale(120),
    left: scale(20),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleBig: {
    position: 'absolute',
    right: -scale(20),
    bottom: -scale(150),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -scale(90),
    bottom: -scale(90),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: '#007AC2',
  },
  /* ╰──────────────────────────────────────────────────╯ */
});
