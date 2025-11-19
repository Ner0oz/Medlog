// // screens/vitals-bloodpressureScreen.tsx
// import React, { useEffect, useRef, useState } from 'react';
// import {
//   Animated,
//   Dimensions,
//   Easing,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
//   ScrollView,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import TopBar from '../components/TopBar';
// import { useRouter } from 'expo-router';

// export default function VitalsBloodPressure() {
//   const router = useRouter();

//   // تبويب أعلى: الضغط / السكري
//   const [tab, setTab] = useState<'bp' | 'glucose'>('bp');

//   // قياس تلقائي + أنيميشن
//   const [measuring, setMeasuring] = useState(false);
//   const [sys, setSys] = useState<number | null>(118);
//   const [dia, setDia] = useState<number | null>(76);
//   const [pulse, setPulse] = useState<number | null>(72);

//   // مبدّل يدوي / تلقائي
//   const [mode, setMode] = useState<'manual' | 'auto'>('auto');
//   const [mSys, setMSys] = useState('');
//   const [mDia, setMDia] = useState('');
//   const [mPulse, setMPulse] = useState('');

//   // أنيميشن نبض الدائرة
//   const scaleAnim = useRef(new Animated.Value(1)).current;
//   useEffect(() => {
//     if (measuring) {
//       const loop = Animated.loop(
//         Animated.sequence([
//           Animated.timing(scaleAnim, { toValue: 1.08, duration: 600, easing: Easing.ease, useNativeDriver: true }),
//           Animated.timing(scaleAnim, { toValue: 1, duration: 600, easing: Easing.ease, useNativeDriver: true }),
//         ])
//       );
//       loop.start();
//       return () => loop.stop();
//     } else {
//       scaleAnim.stopAnimation();
//       scaleAnim.setValue(1);
//     }
//   }, [measuring]);

//   const startMeasurement = () => {
//     if (mode !== 'auto') return;
//     setMeasuring(true);
//     setSys(null);
//     setDia(null);
//     setPulse(null);
//     setTimeout(() => {
//       setSys(118);
//       setDia(76);
//       setPulse(72);
//       setMeasuring(false);
//     }, 3500);
//   };

//   const status =
//     sys != null && dia != null
//       ? sys < 90 || dia < 60
//         ? { label: 'منخفض', color: '#3B82F6' }
//         : sys > 140 || dia > 90
//         ? { label: 'مرتفع', color: '#DC2626' }
//         : { label: 'طبيعي', color: '#16A34A' }
//       : { label: '...', color: '#9CA3AF' };

//   return (
//     <View style={styles.screen}>
//       <View style={styles.bottomCircleBig} />
//       <View style={styles.bottomCircleSmall} />

//       {/* ✅ TopBar الموحد */}
//       <TopBar title="إدارة المؤشرات الحيوية" onBack={() => router.back()} />

//       {/* ===== التبويبات ===== */}
//       <View style={styles.tabsWrap}>
//         <TabItem
//           label="السكري"
//           icon={<Ionicons name="water-outline" size={18} color={tab === 'glucose' ? '#007AC2' : '#6C737F'} />}
//           active={tab === 'glucose'}
//           onPress={() => setTab('glucose')}
//         />
//         <TabItem
//           label="الضغط"
//           icon={<Ionicons name="fitness-outline" size={18} color={tab === 'bp' ? '#007AC2' : '#6C737F'} />}
//           active={tab === 'bp'}
//           onPress={() => setTab('bp')}
//         />
//       </View>

//       {/* ===== Scroll: المحتوى ===== */}
//       <ScrollView
//         contentContainerStyle={styles.scrollContent}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         {tab === 'bp' && (
//           <View style={styles.content}>
//             {/* الدائرة */}
//             <Animated.View style={[styles.gauge, { borderColor: status.color, transform: [{ scale: scaleAnim }] }]}>
//               {measuring ? (
//                 <Text style={styles.measuringText}>جاري القياس...</Text>
//               ) : (
//                 <>
//                   <Text style={styles.gaugeValue}>{sys != null && dia != null ? `${sys}/${dia}` : '--/--'}</Text>
//                   <Text style={styles.unit}>mmHg</Text>
//                   <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
//                 </>
//               )}
//             </Animated.View>

//             {/* مبدّل تلقائي/يدوي */}
//             <View style={styles.modeSwitch}>
//               <Pill active={mode === 'auto'} label="تلقائي" onPress={() => setMode('auto')} />
//               <Pill active={mode === 'manual'} label="يدوي" onPress={() => setMode('manual')} />
//             </View>

//             {/* كروت القيم */}
//             <View style={styles.cardsRow}>
//               <MiniCard label="SYS" value={sys ?? '--'} />
//               <MiniCard label="DIA" value={dia ?? '--'} />
//               <MiniCard label="Pulse" value={pulse != null ? `${pulse} bpm` : '--'} />
//             </View>

//             {/* إدخال يدوي */}
//             {mode === 'manual' && (
//               <View style={styles.manualBox}>
//                 <TextInput
//                   style={styles.input}
//                   placeholder="SYS (mmHg)"
//                   keyboardType="numeric"
//                   value={mSys}
//                   onChangeText={setMSys}
//                   textAlign="right"
//                 />
//                 <TextInput
//                   style={styles.input}
//                   placeholder="DIA (mmHg)"
//                   keyboardType="numeric"
//                   value={mDia}
//                   onChangeText={setMDia}
//                   textAlign="right"
//                 />
//                 <TextInput
//                   style={styles.input}
//                   placeholder="Pulse (bpm)"
//                   keyboardType="numeric"
//                   value={mPulse}
//                   onChangeText={setMPulse}
//                   textAlign="right"
//                 />

//                 <TouchableOpacity
//                   style={[styles.primaryBtn, styles.primaryBtnInBox, { marginTop: scale(8) }]}
//                   onPress={() => {
//                     const s = Number(mSys);
//                     const d = Number(mDia);
//                     const p = Number(mPulse);
//                     if (!isNaN(s)) setSys(s);
//                     if (!isNaN(d)) setDia(d);
//                     if (!isNaN(p)) setPulse(p);
//                   }}
//                 >
//                   <Text style={styles.primaryBtnText}>حفظ القراءة اليدوية</Text>
//                 </TouchableOpacity>
//               </View>
//             )}

//             {/* زر إعادة القياس */}
//             {mode === 'auto' && (
//               <TouchableOpacity
//                 style={[styles.primaryBtn, { width: '90%', marginTop: scale(16) }, measuring && { opacity: 0.7 }]}
//                 onPress={startMeasurement}
//                 disabled={measuring}
//               >
//                 <Text style={styles.primaryBtnText}>{measuring ? 'جاري القياس' : 'إعادة القياس'}</Text>
//               </TouchableOpacity>
//             )}

//             {/* المزيد من التفاصيل */}
//             <TouchableOpacity>
//               <Text style={[styles.moreDetails, {marginTop: scale(80)}]}>المزيد من التفاصيل</Text>
//             </TouchableOpacity>

//             <View style={{ height: 80 }} />
//           </View>
//         )}
//       </ScrollView>
//     </View>
//   );
// }

// /* ========== TabItem ========== */
// function TabItem({
//   label,
//   icon,
//   active,
//   onPress,
// }: {
//   label: string;
//   icon: React.ReactNode;
//   active: boolean;
//   onPress: () => void;
// }) {
//   return (
//     <TouchableOpacity style={styles.tabItem} onPress={onPress} activeOpacity={0.85}>
//       <View style={styles.tabInner}>
//         {icon}
//         <Text style={[styles.tabText, { color: active ? '#007AC2' : '#6C737F' }]}>{label}</Text>
//       </View>
//       <View style={[styles.tabUnderline, { opacity: active ? 1 : 0 }]} />
//     </TouchableOpacity>
//   );
// }

// function Pill({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
//   return (
//     <TouchableOpacity
//       onPress={onPress}
//       style={[styles.modePill, active && styles.modePillActive]}
//       activeOpacity={0.85}
//     >
//       <Text style={active ? styles.modeTextActive : styles.modeText}>{label}</Text>
//     </TouchableOpacity>
//   );
// }

// function MiniCard({ label, value }: { label: string; value: string | number }) {
//   return (
//     <View style={styles.card}>
//       <Text style={styles.cardLabel}>{label}</Text>
//       <Text style={styles.cardValue}>{value}</Text>
//     </View>
//   );
// }

// /* ======= Styles ======= */
// const { width } = Dimensions.get('window');
// const BASE = 375;
// const scale = (n: number) => (width / BASE) * n;

// // ✅ عدلنا الارتفاع ليتوافق مع TopBar.tsx
// const TOPBAR_H = scale(80);
// const TABS_H = 56;

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: '#F4F7F9' },
//   bottomCircleBig: {
//     position: 'absolute',
//     right: -scale(20),
//     bottom: -scale(130),
//     width: scale(200),
//     height: scale(200),
//     borderRadius: scale(100),
//     backgroundColor: '#007bc287',
//     opacity: 0.9,
//   },
//   bottomCircleSmall: {
//     position: 'absolute',
//     right: -scale(90),
//     bottom: -scale(90),
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: '#007AC2',
//   },

// scrollContent: {
//   paddingTop: TABS_H + scale(12), // 👈 هنا نحط الـ gap اللي تبغاه
//   paddingBottom: 24,
// },


// tabsWrap: {
//   position: 'absolute',
//   top: TOPBAR_H,              // 👈 رجّعناه مثل أول (بدون +gap)
//   left: 0,
//   right: 0,
//   height: TABS_H,
//   backgroundColor: '#FFFFFF', // 👈 مهم يغطي أي خلفية ورا
//   flexDirection: 'row',
//   zIndex: 15,
//   borderBottomWidth: 1,
//   borderBottomColor: '#D2D6DB',
// },

//   tabItem: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   tabInner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingBottom: 8,
//   },
//   tabText: { fontSize: 14, fontWeight: '600' },
//   tabUnderline: {
//     position: 'absolute',
//     bottom: 0,
//     height: 2,
//     width: '40%',
//     backgroundColor: '#007AC2',
//     borderRadius: 2,
//     alignSelf: 'center',
//   },

//   content: { alignItems: 'center', width: '100%' },

//   gauge: {
//     marginTop: scale(18),
//     width: scale(220),
//     height: scale(220),
//     borderRadius: scale(110),
//     borderWidth: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//   },
//   gaugeValue: { fontSize: 32, fontWeight: '700', color: '#111827' },
//   measuringText: { fontSize: 18, fontWeight: '600', color: '#6B7280' },
//   unit: { fontSize: 14, color: '#6B7280', marginTop: 4 },
//   statusText: { fontSize: 18, fontWeight: '700', marginTop: 6 },

//   modeSwitch: {
//     marginTop: scale(12),
//     flexDirection: 'row-reverse',
//     gap: 8,
//   },
//   modePill: {
//     borderWidth: 1,
//     borderColor: '#007AC2',
//     borderRadius: 16,
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     backgroundColor: '#fff',
//   },
//   modePillActive: { backgroundColor: '#007AC2' },
//   modeText: { color: '#007AC2', fontWeight: '700' },
//   modeTextActive: { color: '#fff', fontWeight: '700' },

//   cardsRow: {
//     flexDirection: 'row',
//     marginTop: scale(12),
//     justifyContent: 'space-between',
//     width: '90%',
//   },
//   card: {
//     flex: 1,
//     marginHorizontal: 4,
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     paddingVertical: 14,
//     alignItems: 'center',
//     shadowColor: '#000',
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   cardLabel: { fontSize: 13, color: '#6B7280' },
//   cardValue: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 4 },

//   manualBox: {
//     marginTop: scale(12),
//     width: '90%',
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     padding: 12,
//     gap: 8,
//     elevation: 2,
//     alignItems: 'stretch',
//   },
//   input: {
//     backgroundColor: '#fff',
//     borderRadius: 8,
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderWidth: 1,
//     borderColor: '#E5E7EB',
//     textAlign: 'right',
//   },

//   primaryBtn: {
//     height: 44,
//     backgroundColor: '#0D71C9',
//     borderRadius: 12,
//     alignItems: 'center',
//     justifyContent: 'center',

//     shadowRadius: 6,
//     elevation: 3,
//     alignSelf: 'center',
//   },
//   primaryBtnInBox: { width: '100%' },
//   primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

//   moreDetails: { color: '#007AC2', fontWeight: '700', marginTop: scale(10) },
// });
// screens/vitals-bloodpressureScreen.tsx
// screens/vitals-bloodpressureScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ScrollView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TopBar from '../components/TopBar';
import { useRouter } from 'expo-router';
import { VitalsService } from '../services/vitals'; // Import service

export default function VitalsBloodPressure() {
  const router = useRouter();

  // State
  const [mode, setMode] = useState<'manual' | 'auto'>('auto');
  const [measuring, setMeasuring] = useState(false);
  const [sys, setSys] = useState<number | null>(118);
  const [dia, setDia] = useState<number | null>(76);
  const [pulse, setPulse] = useState<number | null>(72);
  const [mSys, setMSys] = useState(''), [mDia, setMDia] = useState(''), [mPulse, setMPulse] = useState('');

  // Animation
  const scaleAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (measuring) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.08, duration: 600, easing: Easing.ease, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 600, easing: Easing.ease, useNativeDriver: true }),
        ])
      );
      loop.start(); return () => loop.stop();
    } else { scaleAnim.stopAnimation(); scaleAnim.setValue(1); }
  }, [measuring]);

  // --- API SUBMIT FUNCTION ---
  const submitVital = async (s: number, d: number, p: number) => {
    try {
      await VitalsService.createVital({
        type: 'BloodPressure',
        value1: s,
        value2: d,
        value3: p,
        unit: 'mmHg',
        recordedAt: new Date().toISOString(),
      });
      Alert.alert("Success", "Blood pressure saved to database!");
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to save. Are you logged in?");
    }
  };

  // Auto Mode Logic
  const startMeasurement = () => {
    if (mode !== 'auto') return;
    setMeasuring(true); setSys(null); setDia(null); setPulse(null);
    
    // Simulate measurement delay
    setTimeout(() => { 
      const newSys = 118;
      const newDia = 76;
      const newPulse = 72;
      
      setSys(newSys); 
      setDia(newDia); 
      setPulse(newPulse); 
      setMeasuring(false); 
      
      // Auto-save to database after measurement
      submitVital(newSys, newDia, newPulse);
    }, 3500);
  };

  // Manual Mode Logic
  const handleManualSave = () => {
    const s = Number(mSys), d = Number(mDia), p = Number(mPulse);
    
    if (isNaN(s) || isNaN(d) || isNaN(p)) {
      Alert.alert("Invalid Input", "Please enter valid numbers");
      return;
    }

    setSys(s); setDia(d); setPulse(p);
    // Save to database
    submitVital(s, d, p);
  };

  const status =
    sys != null && dia != null
      ? sys < 90 || dia < 60
        ? { label: 'Low', color: '#3B82F6' }
        : sys > 140 || dia > 90
        ? { label: 'High', color: '#DC2626' }
        : { label: 'Normal', color: '#16A34A' }
      : { label: '...', color: '#9CA3AF' };

  return (
    <View style={styles.screen}>
      <TopBar title="Vitals Management" onBack={() => router.back()} />

      <View style={styles.tabsWrap}>
        <TabItem
          label="Glucose"
          icon={<Ionicons name="water-outline" size={18} color="#6C737F" />}
          active={false}
          onPress={() => router.replace('./vitals-glucose')}
        />
        <TabItem
          label="Blood Pressure"
          icon={<Ionicons name="fitness-outline" size={18} color="#007AC2" />}
          active={true}
          onPress={() => {}}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Animated.View style={[styles.gauge, { borderColor: status.color, transform: [{ scale: scaleAnim }] }]}>
            {measuring ? (
              <Text style={styles.measuringText}>Measuring...</Text>
            ) : (
              <>
                <Text style={styles.gaugeValue}>{sys != null && dia != null ? `${sys}/${dia}` : '--/--'}</Text>
                <Text style={styles.unit}>mmHg</Text>
                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
              </>
            )}
          </Animated.View>

          <View style={styles.modeSwitch}>
            <Pill active={mode === 'auto'} label="Automatic" onPress={() => setMode('auto')} />
            <Pill active={mode === 'manual'} label="Manual" onPress={() => setMode('manual')} />
          </View>

          <View style={styles.cardsRow}>
            <MiniCard label="SYS" value={sys ?? '--'} />
            <MiniCard label="DIA" value={dia ?? '--'} />
            <MiniCard label="Pulse" value={pulse != null ? `${pulse} bpm` : '--'} />
          </View>

          {mode === 'manual' && (
            <View style={styles.manualBox}>
              <TextInput style={styles.input} placeholder="SYS (mmHg)" keyboardType="numeric" value={mSys} onChangeText={setMSys} textAlign="right" />
              <TextInput style={styles.input} placeholder="DIA (mmHg)" keyboardType="numeric" value={mDia} onChangeText={setMDia} textAlign="right" />
              <TextInput style={styles.input} placeholder="Pulse (bpm)" keyboardType="numeric" value={mPulse} onChangeText={setMPulse} textAlign="right" />
              
              <TouchableOpacity style={[styles.primaryBtn, styles.primaryBtnInBox, { marginTop: scale(8) }]} onPress={handleManualSave}>
                <Text style={styles.primaryBtnText}>Save Reading</Text>
              </TouchableOpacity>
            </View>
          )}

          {mode === 'auto' && (
            <TouchableOpacity style={[styles.primaryBtn, { width: '90%', marginTop: scale(16) }, measuring && { opacity: 0.7 }]} onPress={startMeasurement} disabled={measuring}>
              <Text style={styles.primaryBtnText}>{measuring ? 'Measuring...' : 'Start Measurement'}</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 80 }} />
        </View>
      </ScrollView>
    </View>
  );
}

/* ========== Helpers ========== */
function TabItem({ label, icon, active, onPress }: { label: string; icon: React.ReactNode; active: boolean; onPress: () => void; }) {
  return (
    <TouchableOpacity style={styles.tabItem} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.tabInner}>{icon}<Text style={[styles.tabText, { color: active ? '#007AC2' : '#6C737F' }]}>{label}</Text></View>
      <View style={[styles.tabUnderline, { opacity: active ? 1 : 0 }]} />
    </TouchableOpacity>
  );
}
function Pill({ active, label, onPress }: { active: boolean; label: string; onPress: () => void; }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.modePill, active && styles.modePillActive]} activeOpacity={0.85}>
      <Text style={active ? styles.modeTextActive : styles.modeText}>{label}</Text>
    </TouchableOpacity>
  );
}
function MiniCard({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.card}><Text style={styles.cardLabel}>{label}</Text><Text style={styles.cardValue}>{value}</Text></View>
  );
}

/* ======= Styles ======= */
const { width } = Dimensions.get('window');
const BASE = 375; const scale = (n: number) => (width / BASE) * n;
const TOPBAR_H = scale(80); const TABS_H = 56;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  tabsWrap: {
    position: 'absolute', top: TOPBAR_H, left: 0, right: 0, height: TABS_H,
    backgroundColor: '#FFFFFF', flexDirection: 'row', zIndex: 15,
    borderBottomWidth: 1, borderBottomColor: '#D2D6DB',
  },
  scrollContent: { paddingTop: TABS_H + scale(12), paddingBottom: 24 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabInner: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 8 },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabUnderline: { position: 'absolute', bottom: 0, height: 2, width: '40%', backgroundColor: '#007AC2', borderRadius: 2, alignSelf: 'center' },

  content: { alignItems: 'center', width: '100%' },
  gauge: { marginTop: scale(18), width: scale(220), height: scale(220), borderRadius: scale(110), borderWidth: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  gaugeValue: { fontSize: 32, fontWeight: '700', color: '#111827' },
  measuringText: { fontSize: 18, fontWeight: '600', color: '#6B7280' },
  unit: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  statusText: { fontSize: 18, fontWeight: '700', marginTop: 6 },

  modeSwitch: { marginTop: scale(12), flexDirection: 'row-reverse', gap: 8 },
  modePill: { borderWidth: 1, borderColor: '#007AC2', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff' },
  modePillActive: { backgroundColor: '#007AC2' },
  modeText: { color: '#007AC2', fontWeight: '700' },
  modeTextActive: { color: '#fff', fontWeight: '700' },

  cardsRow: { flexDirection: 'row', marginTop: scale(12), justifyContent: 'space-between', width: '90%' },
  card: { flex: 1, marginHorizontal: 4, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', elevation: 2 },
  cardLabel: { fontSize: 13, color: '#6B7280' },
  cardValue: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 4 },

  manualBox: { marginTop: scale(12), width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 8, elevation: 2, alignItems: 'stretch' },
  input: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: '#E5E7EB', textAlign: 'right' },

  primaryBtn: { height: 44, backgroundColor: '#0D71C9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowRadius: 6, elevation: 3, alignSelf: 'center' },
  primaryBtnInBox: { width: '100%' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});