// screens/vitals-glucoseScreen.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Animated, Dimensions, Easing, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ScrollView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TopBar from '../components/TopBar';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { VitalsService } from '../services/vitals';
import { MetricsService } from '../services/metrics';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';

type GlucoseContext = 'fasting' | 'after_eating' | 'random';

export default function VitalsGlucose() {
  const router = useRouter();
  
  // ✅ Friend's Logic: Handle Subject ID for Dependents
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;
  const [subjectId, setSubjectId] = useState<string | null>(null);

  const [mode, setMode] = useState<'manual' | 'auto'>('auto');
  const [measuring, setMeasuring] = useState(false);
  
  // ✅ FIX: Initialize as null so it shows (--)
  const [gVal, setGVal] = useState<number | null>(null);

  const [mGlu, setMGlu] = useState('');
  const [loading, setLoading] = useState(false);
  
  // ✅ Your Logic: Context State
  const [context, setContext] = useState<GlucoseContext>('random');
  const [hasDiabetes, setHasDiabetes] = useState(false);

  // ✅ Merged: Load condition based on the correct Subject ID
  useFocusEffect(
    useCallback(() => {
      async function loadCondition() {
        // Prefer route param (dependent), fallback to cache (self)
        const sid = subjectIdFromRoute || (await getSelfSubjectIdCached());
        if (!sid) return;
        
        setSubjectId(sid);
        const m = await MetricsService.getSubjectMetrics(sid);
        if (m) setHasDiabetes(!!m.hasDiabetes);
      }
      loadCondition();
    }, [subjectIdFromRoute])
  );

  // Animation (Friend's & Your logic were identical here)
  const scaleAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (measuring) {
      const loop = Animated.loop(Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.08, duration: 600, easing: Easing.ease, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 600, easing: Easing.ease, useNativeDriver: true }),
      ]));
      loop.start(); return () => loop.stop();
    } else { scaleAnim.stopAnimation(); scaleAnim.setValue(1); }
  }, [measuring]);

  const saveToDatabase = async (glucose: number) => {
    if (!subjectId) {
      Alert.alert("خطأ", "تعذر تحديد المريض.");
      return;
    }
    setLoading(true);
    try {
      // ✅ Merged: Use Friend's 'createVitalForSubject' but add Your 'subtype'
      await VitalsService.createVitalForSubject({
        subjectId,
        type: 'BloodSugar',
        subtype: context, // <--- Your field
        value1: glucose,
        value2: null,
        value3: null,
        unit: 'mg/dL',
        recordedAt: new Date().toISOString(),
      });
      Alert.alert("نجاح", "تم حفظ قراءة السكري بنجاح");
    } catch (error) {
      console.error(error);
      Alert.alert("خطأ", "فشل الحفظ. تأكد من تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  const startMeasurement = () => {
    if (mode !== 'auto') return;
    setMeasuring(true); setGVal(null);
    setTimeout(() => { 
        // ✅ FIX: Generate a random reasonable value between 80 and 160
        const val = Math.floor(Math.random() * (160 - 80 + 1)) + 80;
        setGVal(val); 
        setMeasuring(false); 
        saveToDatabase(val);
    }, 3000);
  };

  // ✅ Your Logic: Detailed Status Check (MOH Guidelines)
  const getStatus = (val: number | null) => {
    if (val == null) return { label: '...', color: '#9CA3AF' };

    if (hasDiabetes) {
       // Diabetic Targets
       if (context === 'fasting') {
           if (val < 70) return { label: 'منخفض', color: '#3B82F6' };
           if (val > 130) return { label: 'مرتفع', color: '#DC2626' };
           return { label: 'طبيعي', color: '#16A34A' };
       } else {
           if (val < 70) return { label: 'منخفض', color: '#3B82F6' };
           if (val > 180) return { label: 'مرتفع', color: '#DC2626' };
           return { label: 'طبيعي', color: '#16A34A' };
       }
    } else {
       // Non-Diabetic Targets
       if (context === 'fasting') {
           if (val < 70) return { label: 'منخفض', color: '#3B82F6' };
           if (val >= 126) return { label: 'مرتفع (سكري)', color: '#DC2626' };
           if (val >= 100) return { label: 'مرحلة ما قبل السكري', color: '#F59E0B' };
           return { label: 'طبيعي', color: '#16A34A' };
       } else {
           if (val < 70) return { label: 'منخفض', color: '#3B82F6' };
           if (val >= 200) return { label: 'مرتفع (سكري)', color: '#DC2626' };
           if (val >= 140) return { label: 'مرحلة ما قبل السكري', color: '#F59E0B' };
           return { label: 'طبيعي', color: '#16A34A' };
       }
    }
  };

  const status = getStatus(gVal);

  return (
    <View style={styles.screen}>
      <TopBar title="إدارة المؤشرات الحيوية" onBack={() => router.back()} />

      {/* ✅ Friend's Logic: Tabs preserve subjectId */}
      <View style={styles.tabsWrap}>
        <TabItem
          label="السكري"
          icon={<Ionicons name="water-outline" size={18} color="#007AC2" />}
          active={true}
          onPress={() => {}}
        />
        <TabItem
          label="الضغط"
          icon={<Ionicons name="fitness-outline" size={18} color="#6C737F" />}
          active={false}
          onPress={() => router.replace({ pathname: './vitals-bloodpressure', params: { subjectId } })}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          
          {/* Gauge */}
          <Animated.View style={[styles.gauge, { borderColor: status.color, transform: [{ scale: scaleAnim }] }]}>
            {measuring ? (
              <Text style={styles.measuringText}>جاري القياس...</Text>
            ) : (
              <>
                <Text style={styles.gaugeValue}>{gVal != null ? `${gVal}` : '--'}</Text>
                <Text style={styles.unit}>mg/dl</Text>
                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
              </>
            )}
          </Animated.View>

          {/* Mode Switch */}
          <View style={styles.modeSwitch}>
            <Pill active={mode === 'auto'} label="تلقائي" onPress={() => setMode('auto')} />
            <Pill active={mode === 'manual'} label="يدوي" onPress={() => setMode('manual')} />
          </View>

          {/* ✅ Your Logic: Context Selector */}
          <View style={styles.contextContainer}>
            <Text style={styles.contextLabel}>توقيت القياس:</Text>
            <View style={styles.contextRow}>
                <ContextPill label="عشوائي" active={context === 'random'} onPress={() => setContext('random')} />
                <ContextPill label="بعد الأكل بساعتين" active={context === 'after_eating'} onPress={() => setContext('after_eating')} />
                <ContextPill label="صائم" active={context === 'fasting'} onPress={() => setContext('fasting')} />
            </View>
          </View>

          {/* Card */}
          <View style={styles.cardsRow}>
            <MiniCard label="الجلوكوز" value={gVal != null ? `${gVal} mg/dl` : '--'} />
            <View style={{ flex: 1, marginHorizontal: 4 }} />
            <View style={{ flex: 1, marginHorizontal: 4 }} />
          </View>

          {/* Manual Input */}
          {mode === 'manual' && (
            <View style={styles.manualBox}>
              <TextInput
                style={styles.input}
                placeholder="سكر الدم الحالي (mg/dl)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                value={mGlu}
                onChangeText={setMGlu}
                textAlign="right"
              />
              <TouchableOpacity 
                style={[styles.primaryBtn, styles.primaryBtnInBox, { marginTop: scale(8) }, loading && { opacity: 0.7 }]} 
                disabled={loading}
                onPress={()=>{
                  const v = Number(mGlu); 
                  if (!isNaN(v) && v > 0) { setGVal(v); saveToDatabase(v); }
                  else { Alert.alert("تنبيه", "الرجاء إدخال رقم صحيح"); }
                }}
              >
                <Text style={styles.primaryBtnText}>{loading ? "جاري الحفظ..." : "حساب وتصنيف القراءة"}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Auto Input */}
          {mode === 'auto' && (
            <TouchableOpacity 
                style={[styles.primaryBtn, { width: '90%', marginTop: scale(16) }, measuring && { opacity: 0.7 }]} 
                onPress={startMeasurement} 
                disabled={measuring}
            >
              <Text style={styles.primaryBtnText}>{measuring ? 'جاري القياس' : 'إعادة القياس'}</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 80 }} />
        </View>
      </ScrollView>
    </View>
  );
}

/* ========== Helper Components ========== */
function ContextPill({ label, active, onPress }: { label: string, active: boolean, onPress: () => void }) {
    return (
        <TouchableOpacity 
            style={[styles.contextPill, active && styles.contextPillActive]} 
            onPress={onPress}
            activeOpacity={0.8}
        >
            <Text style={[styles.contextText, active && styles.contextTextActive]}>{label}</Text>
        </TouchableOpacity>
    )
}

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

  // Context Styles
  contextContainer: { width: '90%', marginTop: 16, alignItems: 'flex-end' },
  contextLabel: { fontSize: 14, color: '#374151', marginBottom: 8, fontWeight: '600' },
  contextRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-start' },
  contextPill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: '#fff' },
  contextPillActive: { backgroundColor: '#007AC2', borderColor: '#007AC2' },
  contextText: { fontSize: 12, color: '#374151' },
  contextTextActive: { color: '#fff', fontWeight: '600' },

  cardsRow: { flexDirection: 'column', marginTop: scale(12), justifyContent: 'space-between', width: '90%' },
  card: { flex: 1, marginHorizontal: 4, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', elevation: 2 },
  cardLabel: { fontSize: 13, color: '#6B7280' },
  cardValue: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 4 },

  manualBox: { marginTop: scale(12), width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 8, elevation: 2, alignItems: 'stretch' },
  input: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: '#E5E7EB', textAlign: 'right' },

  primaryBtn: { height: 44, backgroundColor: '#0D71C9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowRadius: 6, elevation: 3, alignSelf: 'center' },
  primaryBtnInBox: { width: '100%' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});