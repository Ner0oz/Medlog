// screens/vitals-glucoseScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ScrollView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TopBar from '../components/TopBar';
import { useRouter } from 'expo-router';
import { VitalsService } from '../services/vitals'; // Import service

export default function VitalsGlucose() {
  const router = useRouter();

  // State
  const [mode, setMode] = useState<'manual' | 'auto'>('auto');
  const [measuring, setMeasuring] = useState(false);
  const [gVal, setGVal] = useState<number | null>(110);
  const [mGlu, setMGlu] = useState('');

  // Animation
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

  // --- API SUBMIT FUNCTION ---
  const submitVital = async (glucose: number) => {
    try {
      await VitalsService.createVital({
        type: 'BloodSugar',
        value1: glucose,
        value2: null,
        value3: null,
        unit: 'mg/dL',
        recordedAt: new Date().toISOString(),
      });
      Alert.alert("Success", "Blood sugar saved to database!");
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to save. Are you logged in?");
    }
  };

  // Auto Mode
  const startMeasurement = () => {
    if (mode !== 'auto') return;
    setMeasuring(true); setGVal(null);
    setTimeout(() => { 
      const newVal = 110;
      setGVal(newVal); 
      setMeasuring(false); 
      // Save to DB
      submitVital(newVal);
    }, 3000);
  };

  // Manual Mode
  const handleManualSave = () => {
    const v = Number(mGlu);
    if (isNaN(v)) {
      Alert.alert("Invalid Input", "Please enter a number");
      return;
    }
    setGVal(v);
    // Save to DB
    submitVital(v);
  };

  // Simple status logic
  const status =
    gVal != null
      ? gVal < 70 ? { label: 'Low', color: '#3B82F6' }
      : gVal > 180 ? { label: 'High', color: '#DC2626' }
      : { label: 'Normal', color: '#16A34A' }
      : { label: '...', color: '#9CA3AF' };

  return (
    <View style={styles.screen}>
      <TopBar title="Vitals Management" onBack={() => router.back()} />

      <View style={styles.tabsWrap}>
        <TabItem
          label="Glucose"
          icon={<Ionicons name="water-outline" size={18} color="#007AC2" />}
          active={true}
          onPress={() => {}}
        />
        <TabItem
          label="Blood Pressure"
          icon={<Ionicons name="fitness-outline" size={18} color="#6C737F" />}
          active={false}
          onPress={() => router.replace('./vitals-bloodpressure')}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Animated.View style={[styles.gauge, { borderColor: status.color, transform: [{ scale: scaleAnim }] }]}>
            {measuring ? (
              <Text style={styles.measuringText}>Measuring...</Text>
            ) : (
              <>
                <Text style={styles.gaugeValue}>{gVal != null ? `${gVal}` : '--'}</Text>
                <Text style={styles.unit}>mg/dl</Text>
                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
              </>
            )}
          </Animated.View>

          <View style={styles.modeSwitch}>
            <Pill active={mode === 'auto'} label="Automatic" onPress={() => setMode('auto')} />
            <Pill active={mode === 'manual'} label="Manual" onPress={() => setMode('manual')} />
          </View>

          <View style={styles.cardsRow}>
            <MiniCard label="Glucose" value={gVal != null ? `${gVal} mg/dl` : '--'} />
            <View style={{ flex: 1, marginHorizontal: 4 }} />
            <View style={{ flex: 1, marginHorizontal: 4 }} />
          </View>

          {mode === 'manual' && (
            <View style={styles.manualBox}>
              <TextInput
                style={styles.input}
                placeholder="Current Glucose (mg/dl)"
                keyboardType="numeric"
                value={mGlu}
                onChangeText={setMGlu}
                textAlign="right"
              />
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