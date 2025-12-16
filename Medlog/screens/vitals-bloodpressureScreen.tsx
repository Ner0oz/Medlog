// screens/vitals-bloodpressureScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ScrollView, Alert, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TopBar from '../components/TopBar';
import { useRouter } from 'expo-router';
import { VitalsService } from '../services/vitals';

// --- DATA: INSTRUCTIONS FROM SCREENSHOT ---
const INSTRUCTIONS = [
  {
    id: 1,
    title: "تجنب المنشطات",
    description: "تجنب الكافيين أو النيكوتين أو المنشطات الأخرى لمدة ٣٠ دقيقة على الأقل قبل إجراء القياس لأنها يمكن أن ترفع ضغط الدم بشكل مؤقت."
  },
  {
    id: 2,
    title: "الراحة",
    description: "استرخ لمدة خمس دقائق على الأقل قبل قياس ضغط الدم."
  },
  {
    id: 3,
    title: "ضبط وضعيتك بشكل صحيح لإجراء قياس جيد",
    description: "اجلس بشكل مريح مع وضع قدميك بشكل كامل على الأرض ووضع ذراعك على الطاولة على مستوى الصدر. ضع مقياس ضغط الدم على بشرتك محاولاً تثبيته في نفس المكان عند كل تسجيل."
  }
];

export default function VitalsBloodPressure() {
  const router = useRouter();

  // --- TUTORIAL STATE ---
  const [showTutorial, setShowTutorial] = useState(true); // Default to true to show on load
  // ✅ CHANGED: Track how many cards are visible, start with 1
  const [visibleCardsCount, setVisibleCardsCount] = useState(1);

  // Vitals State
  const [mode, setMode] = useState<'manual' | 'auto'>('auto');
  const [measuring, setMeasuring] = useState(false);
  const [sys, setSys] = useState<number | null>(null);
  const [dia, setDia] = useState<number | null>(null);
  const [pulse, setPulse] = useState<number | null>(null);

  const [mSys, setMSys] = useState(''), [mDia, setMDia] = useState(''), [mPulse, setMPulse] = useState('');
  const [loading, setLoading] = useState(false);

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

  // --- TUTORIAL LOGIC ---
  // ✅ CHANGED: Logic to reveal next card or close modal
  const handleAdvanceTutorial = () => {
    if (visibleCardsCount < INSTRUCTIONS.length) {
      // Show the next card
      setVisibleCardsCount(prev => prev + 1);
    } else {
      // All cards are shown, close the modal
      setShowTutorial(false);
      // TODO: Add AsyncStorage here to save that the user has seen the tutorial
      // await AsyncStorage.setItem('hasSeenBPTutorial', 'true');
    }
  };

  const saveToDatabase = async (s: number, d: number, p: number) => {
    setLoading(true);
    try {
      await VitalsService.createVital({
        type: 'BloodPressure',
        value1: s, value2: d, value3: p, unit: 'mmHg', recordedAt: new Date().toISOString(),
      });
      Alert.alert("نجاح", "تم حفظ القراءة بنجاح");
    } catch (error) {
      Alert.alert("خطأ", "فشل الحفظ. تأكد من تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  const startMeasurement = () => {
    if (mode !== 'auto') return;
    setMeasuring(true); setSys(null); setDia(null); setPulse(null);
    setTimeout(() => { 
        // Random values logic
        const s = Math.floor(Math.random() * (150 - 110 + 1)) + 110;
        const d = Math.floor(Math.random() * (95 - 70 + 1)) + 70;
        const p = Math.floor(Math.random() * (90 - 65 + 1)) + 65;

        setSys(s); setDia(d); setPulse(p); 
        setMeasuring(false); 
        saveToDatabase(s, d, p);
    }, 3500);
  };

  // Status Logic
  const getStatus = () => {
    if (sys == null || dia == null) return { label: '...', color: '#9CA3AF' };
    if (sys > 180 || dia > 120) return { label: 'خطر جداً (أزمة)', color: '#991B1B' };
    if (sys >= 140 || dia >= 90) return { label: 'مرتفع (مرحلة 2)', color: '#DC2626' };
    if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) return { label: 'مرتفع (مرحلة 1)', color: '#EA580C' };
    if ((sys >= 120 && sys <= 129) && dia < 80) return { label: 'مرتفع قليلاً (انتبه)', color: '#F59E0B' };
    if (sys < 120 && dia < 80) return { label: 'طبيعي', color: '#16A34A' };
    if (sys < 90 || dia < 60) return { label: 'منخفض', color: '#3B82F6' };
    return { label: 'غير محدد', color: '#9CA3AF' };
  };

  const status = getStatus();

  return (
    <View style={styles.screen}>
      <TopBar title="إدارة المؤشرات الحيوية" onBack={() => router.back()} />

      {/* --- INSTRUCTION MODAL --- */}
      <Modal visible={showTutorial} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          {/* Increased height slightly to accommodate stacked cards better */}
          <View style={[styles.modalContent, { height: '70%' }]}> 
            
            {/* Modal Header */}
            <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setShowTutorial(false)} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color="#111827" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>كيفية تسجيل قياس دقيق</Text>
                <View style={{width: 24}} /> 
            </View>

            {/* Content Container - Scrollable for stacked cards */}
            {/* ✅ CHANGED: Removed Step Indicator, added ScrollView, mapped cards */}
            <ScrollView style={styles.cardsScrollView} showsVerticalScrollIndicator={false}>
                {INSTRUCTIONS.slice(0, visibleCardsCount).map((instruction, index) => (
                    <View key={instruction.id} style={[styles.infoCard, index > 0 && styles.cardMarginTop]}>
                        <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeText}>{instruction.id}</Text>
                        </View>
                        <View style={styles.textWrapper}>
                            <Text style={styles.infoTitle}>{instruction.title}</Text>
                            <Text style={styles.infoDesc}>{instruction.description}</Text>
                        </View>
                    </View>
                ))}
            </ScrollView>

            {/* Next/Done Button */}
            <TouchableOpacity style={styles.modalBtn} onPress={handleAdvanceTutorial}>
                <Text style={styles.modalBtnText}>
                    {/* ✅ CHANGED: Check against total length */}
                    {visibleCardsCount === INSTRUCTIONS.length ? 'فهمت' : 'التالي'}
                </Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* --- TABS --- */}
      <View style={styles.tabsWrap}>
        <TabItem
          label="السكري"
          icon={<Ionicons name="water-outline" size={18} color="#6C737F" />}
          active={false}
          onPress={() => router.replace('./vitals-glucose')}
        />
        <TabItem
          label="الضغط"
          icon={<Ionicons name="fitness-outline" size={18} color="#007AC2" />}
          active={true}
          onPress={() => {}}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Animated.View style={[styles.gauge, { borderColor: status.color, transform: [{ scale: scaleAnim }] }]}>
            {measuring ? (
              <Text style={styles.measuringText}>جاري القياس...</Text>
            ) : (
              <>
                <Text style={styles.gaugeValue}>{sys != null && dia != null ? `${sys}/${dia}` : '--/--'}</Text>
                <Text style={styles.unit}>mmHg</Text>
                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
              </>
            )}
          </Animated.View>

          <View style={styles.modeSwitch}>
            <Pill active={mode === 'auto'} label="تلقائي" onPress={() => setMode('auto')} />
            <Pill active={mode === 'manual'} label="يدوي" onPress={() => setMode('manual')} />
          </View>

          <View style={styles.cardsRow}>
            <MiniCard label="الانقباضي" value={sys ?? '--'} />
            <MiniCard label="الانبساطي" value={dia ?? '--'} />
            <MiniCard label="نبضات القلب" value={pulse != null ? `${pulse} bpm` : '--'} />
          </View>

          {mode === 'manual' && (
            <View style={styles.manualBox}>
              <TextInput style={styles.input} placeholder="SYS (mmHg)| الانقباضي" keyboardType="numeric" value={mSys} onChangeText={setMSys} textAlign="right" placeholderTextColor="#9CA3AF" />
              <TextInput style={styles.input} placeholder="DIA (mmHg)| الانبساطي" keyboardType="numeric" value={mDia} onChangeText={setMDia} textAlign="right" placeholderTextColor="#9CA3AF"/>
              <TextInput style={styles.input} placeholder="Pulse (bpm)| نبضات القلب" keyboardType="numeric" value={mPulse} onChangeText={setMPulse} textAlign="right" placeholderTextColor="#9CA3AF" />
              <TouchableOpacity 
                style={[styles.primaryBtn, styles.primaryBtnInBox, { marginTop: scale(8) }, loading && { opacity: 0.7 }]} 
                disabled={loading}
                onPress={()=>{
                  const s = Number(mSys), d = Number(mDia), p = Number(mPulse);
                  if (!isNaN(s) && !isNaN(d) && !isNaN(p)) {
                      setSys(s); setDia(d); setPulse(p);
                      saveToDatabase(s, d, p);
                  } else { Alert.alert("تنبيه", "الرجاء إدخال أرقام صحيحة"); }
                }}
              >
                <Text style={styles.primaryBtnText}>{loading ? "جاري الحفظ..." : "حفظ القراءة اليدوية"}</Text>
              </TouchableOpacity>
            </View>
          )}

          {mode === 'auto' && (
            <TouchableOpacity style={[styles.primaryBtn, { width: '90%', marginTop: scale(16) }, measuring && { opacity: 0.7 }]} onPress={startMeasurement} disabled={measuring}>
              <Text style={styles.primaryBtnText}>{measuring ? 'جاري القياس' : 'إعادة القياس'}</Text>
            </TouchableOpacity>
          )}
          <View style={{ height: 80 }} />
        </View>
      </ScrollView>
    </View>
  );
}

// Helpers (unchanged)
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

const { width } = Dimensions.get('window');
const BASE = 375; const scale = (n: number) => (width / BASE) * n;
const TOPBAR_H = scale(80); const TABS_H = 56;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  
  // --- MODAL STYLES ---
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { 
      backgroundColor: '#F2F2F7', // Apple System Gray 6
      // Height is set inline in the component now
      borderTopLeftRadius: 24, 
      borderTopRightRadius: 24, 
      padding: 24,
      alignItems: 'center',
      shadowColor: "#000", shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 20
  },
  modalHeader: { flexDirection: 'row-reverse', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  closeBtn: { padding: 4, backgroundColor: '#E5E7EB', borderRadius: 20 },
  
  // ✅ CHANGED: New style for the scroll view area
  cardsScrollView: { flex: 1, width: '100%', marginBottom: 20 },

  infoCard: { 
      backgroundColor: '#FFFFFF', 
      width: '100%', 
      padding: 20, 
      borderRadius: 16, 
      flexDirection: 'row-reverse', // RTL layout for content
      gap: 16,
      alignItems: 'flex-start',
      shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2
  },
  // ✅ CHANGED: Margin for stacked cards
  cardMarginTop: { marginTop: 16 },
  
  stepBadge: { 
      width: 32, height: 32, borderRadius: 16, 
      backgroundColor: '#007AC2', justifyContent: 'center', alignItems: 'center',
      marginTop: 2
  },
  stepBadgeText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  textWrapper: { flex: 1 },
  infoTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8, textAlign: 'right' },
  infoDesc: { fontSize: 15, color: '#4B5563', lineHeight: 22, textAlign: 'right' },

  modalBtn: { 
      width: '100%', height: 50, backgroundColor: '#007AC2', 
      borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 // Slightly reduced bottom margin
  },
  modalBtnText: { color: '#FFF', fontSize: 17, fontWeight: '600' },
  
  // Removed stepIndicatorRow, stepDot, stepDotActive styles

  // --- EXISTING STYLES (unchanged) ---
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