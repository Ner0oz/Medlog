// screens/DrugInteractionScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  I18nManager,
  Platform,
} from 'react-native';
import { fetchDrugInteractions, severityUi, DrugInteraction } from '../services/drugInteractions';

/* ---- Layout helpers ---- */
const { width: SCREEN_W } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (SCREEN_W / BASE) * n;

export default function DrugInteractionScreen() {
  const [drugs, setDrugs] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [inputHeight, setInputHeight] = useState(0);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiInteractions, setApiInteractions] = useState<DrugInteraction[]>([]);

  // Debounce API calls when drugs change (and at least 2 entered)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (drugs.length < 2) {
      setApiInteractions([]);
      setApiError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setApiError(null);

    debounceRef.current = setTimeout(async () => {
      try {
        const data = await fetchDrugInteractions(drugs);
        setApiInteractions(data);
        setLoading(false);
      } catch (e: any) {
        // show a useful message
        const msg = e?.message || 'حدث خطأ أثناء الاتصال بالخادم. حاول مرة أخرى.';
        setApiError(msg);
        setLoading(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [drugs]);

  // cards to render = what the API said (no fallback)
  const interactionsForUi = apiInteractions;

  const onInputLayout = (e: LayoutChangeEvent) => setInputHeight(e.nativeEvent.layout.height + 8);

  const addDrug = () => {
    const v = input.trim();
    if (v && !drugs.includes(v)) {
      setDrugs((prev) => [...prev, v]);
      setInput('');
    }
  };

  return (
    <View style={styles.container}>
      {/* decorations */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      {/* input */}
      <View style={styles.inputWrapper} onLayout={onInputLayout}>
        <View style={styles.inputContainer}>
          <View style={styles.pillsWrapper}>
            {drugs.map((drug, index) => (
              <View key={`${drug}-${index}`} style={styles.drugPill}>
                <Text style={styles.drugText} numberOfLines={1} ellipsizeMode="tail">{drug}</Text>
                <TouchableOpacity onPress={() => setDrugs(drugs.filter((_, i) => i !== index))}>
                  <Text style={styles.deleteX}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
            <TextInput
              style={styles.inputField}
              placeholder="أدخل اسم الدواء"
              value={input}
              placeholderTextColor={'#007AC2'}
              textAlign="right"
              onChangeText={setInput}
              blurOnSubmit
              onSubmitEditing={addDrug}
              returnKeyType="done"
            />
            <TouchableOpacity style={styles.cameraInside} activeOpacity={0.7}>
              <Ionicons name="camera-outline" size={28} color="#007AC2" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={addDrug} style={styles.addBtn} activeOpacity={0.8}>
            <Text style={styles.addBtnText}>إضافة</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* cards */}
      <ScrollView
        style={[styles.cardsWrapper, { marginTop: inputHeight }]}
        contentContainerStyle={{ paddingBottom: scale(120) }}
        showsVerticalScrollIndicator={false}
      >
        {drugs.length >= 2 ? (
          loading ? (
            <View style={{ paddingTop: 24, alignItems: 'center' }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: '#4B5563' }}>جارِ التحقق من التداخلات…</Text>
            </View>
          ) : apiError ? (
            <Text style={{ color: '#DC2626', textAlign: 'center', marginTop: 20 }}>{apiError}</Text>
          ) : interactionsForUi.length > 0 ? (
            interactionsForUi.map((inter, idx) => {
              const sev = severityUi[inter.severity];
              return (
                <View key={`${inter.drug1}-${inter.drug2}-${idx}`} style={styles.card}>
                  <View style={styles.cardContent}>
                    <View style={styles.leftSection}>
                      <Text
                        style={styles.drugName}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        // iOS: auto-shrink if too long
                        {...(Platform.OS === 'ios' ? { adjustsFontSizeToFit: true, minimumFontScale: 0.7 } : {})}
                      >
                        {inter.drug1}
                      </Text>

                      <View style={styles.iconSeverity}>
                        <Ionicons name="swap-vertical-outline" size={52} color="#007AC2" />
                        <View style={[styles.severityBadge, { backgroundColor: sev.color }]}>
                          <Text style={styles.severityText}>{sev.label}</Text>
                        </View>
                      </View>

                      <Text
                        style={styles.drugName}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        {...(Platform.OS === 'ios' ? { adjustsFontSizeToFit: true, minimumFontScale: 0.7 } : {})}
                      >
                        {inter.drug2}
                      </Text>
                    </View>

                    <View style={styles.rightSection}>
                      <Text style={styles.description} numberOfLines={5} ellipsizeMode="tail">
                        {inter.description || `قد يحدث تفاعل بين ${inter.drug1} و ${inter.drug2}.`}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={{ color: 'gray', textAlign: 'center', marginTop: 20 }}>لا يوجد أي تعارضات</Text>
          )
        ) : null}
      </ScrollView>

      <View style={styles.homeIndicator} />
    </View>
  );
}

/* Styles */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F9', alignItems: 'center' },

  topCircleBig: { position: 'absolute', top: -scale(90), left: -scale(140), width: scale(240), height: scale(240), borderRadius: scale(120), backgroundColor: '#007AC2' },
  topCircleSmall: { position: 'absolute', top: -scale(120), left: scale(20), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: '#007bc287', opacity: 0.9 },
  bottomCircleBig: { position: 'absolute', right: -scale(20), bottom: -scale(60), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: '#007bc287', opacity: 0.9 },
  bottomCircleSmall: { position: 'absolute', right: -scale(90), bottom: -scale(10), width: scale(180), height: scale(180), borderRadius: scale(90), backgroundColor: '#007AC2' },

  inputWrapper: { position: 'absolute', top: scale(80), left: 16, right: 16, zIndex: 10 },
  inputContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  pillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', flex: 1, position: 'relative' },
  drugPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e5e7eb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginRight: 4, marginBottom: 4 },
  drugText: { marginRight: 4, fontSize: 14, maxWidth: scale(120) },
  deleteX: { color: 'red', fontWeight: 'bold', fontSize: 14 },
  inputField: { flex: 1, padding: 8, paddingRight: 44, minWidth: 80, textAlignVertical: 'top' },
  cameraInside: { position: 'absolute', right: 8, top: '50%', transform: [{ translateY: -18 }] },

  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#007AC2',
    borderRadius: 8,
    marginLeft: 8,
  },
  addBtnText: { color: '#fff', fontWeight: '700' },

  cardsWrapper: { flex: 1, width: '100%', paddingHorizontal: 16, paddingTop: scale(100) },

  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, flexDirection: 'column' },
  cardContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  leftSection: { alignItems: I18nManager.isRTL ? 'flex-end' : 'flex-start', justifyContent: 'center', width: '42%' },
  rightSection: { width: '54%' },

  drugName: {
    fontWeight: 'bold',
    fontSize: 32,
    textAlign: I18nManager.isRTL ? 'right' : 'left',
    width: '100%',
    includeFontPadding: false,
  },
  iconSeverity: { flexDirection: 'row', alignItems: 'center', marginVertical: 8, gap: 8 },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  severityText: { color: '#fff', fontWeight: '700' },

  description: { fontSize: 14, color: '#4B5563', textAlign: I18nManager.isRTL ? 'right' : 'left' },

  homeIndicator: { position: 'absolute', bottom: scale(4), alignSelf: 'center', width: scale(140), height: scale(5), borderRadius: scale(3), backgroundColor: '#D1D5DB' },
});
