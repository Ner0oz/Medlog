// screens/DrugInteractionScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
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
  Image,
  Keyboard,
} from 'react-native';

import TopBar from '../components/TopBar';
import { fetchDrugInteractions, DrugInteraction } from '../services/drugInteractions';


/* ---- Layout helpers ---- */
const { width: SCREEN_W } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (SCREEN_W / BASE) * n;

const TOPBAR_H = scale(92);
const TABS_H = scale(48);

type TabKey = 'search' | 'mine';

const norm = (s: string) => s.trim().toLowerCase();

export default function DrugInteractionScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>('search');
  const [drugs, setDrugs] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [inputHeight, setInputHeight] = useState(0);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiInteractions, setApiInteractions] = useState<DrugInteraction[]>([]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  const severityUi: Record<"low" | "moderate" | "high", { label: string; color: string }> = {
  low:      { label: "منخفض",  color: "#22C55E" },
  moderate: { label: "متوسط",  color: "#F59E0B" },
  high:     { label: "مرتفع",  color: "#EF4444" },
};

  /* ------------ Fetch on change ------------ */
  useEffect(() => {
    if (activeTab !== 'search') return;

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
        setApiError(e?.message || 'حدث خطأ أثناء الاتصال بالخادم. حاول مرة أخرى.');
        setLoading(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [drugs, activeTab]);

  const interactionsForUi = apiInteractions;

  const onInputLayout = (e: LayoutChangeEvent) => setInputHeight(e.nativeEvent.layout.height + 8);

  /* ------------ Add/remove helpers ------------ */
  const addDrug = () => {
    const v = input.trim();
    if (!v) return;

    const exists = new Set(drugs.map(norm));
    if (!exists.has(norm(v))) {
      setDrugs((prev) => [...prev, v]);
    }
    setInput('');
    Keyboard.dismiss();
  };

  const removeDrugAt = (idx: number) => {
    setDrugs((prev) => prev.filter((_, i) => i !== idx));
  };

  // Optional: add on comma/space
  const onChangeInput = (txt: string) => {
    // If user types a comma or newline, commit
    if (/[,\n]/.test(txt)) {
      const cleaned = txt.replace(/[,]/g, '').trim();
      setInput(cleaned);
      if (cleaned.length > 0) {
        requestAnimationFrame(addDrug);
      } else {
        setInput('');
      }
      return;
    }
    setInput(txt);
  };

  return (
    <View style={styles.container}>
      {/* TopBar */}
      <View style={styles.topBarWrap} pointerEvents="box-none">
        <TopBar title="تفاعلات الأدوية" />
      </View>

      {/* Tabs row */}
      <View style={styles.tabsWrap} pointerEvents="box-none">
        <TabItem
          label="بحث عن التفاعلات"
          icon={<Ionicons name="search" size={18} color={activeTab === 'search' ? '#007AC2' : '#6C737F'} />}
          active={activeTab === 'search'}
          onPress={() => setActiveTab('search')}
        />
        <TabItem
          label="تفاعلات أدويتي"
          icon={<Ionicons name="git-compare-outline" size={18} color={activeTab === 'mine' ? '#007AC2' : '#6C737F'} />}
          active={activeTab === 'mine'}
          onPress={() => setActiveTab('mine')}
        />
      </View>

      {/* Decorations */}
      <View style={styles.bottomCircleBig} pointerEvents="none" />
      <View style={styles.bottomCircleSmall} pointerEvents="none" />

      {/* Search input (only in search tab) */}
      {activeTab === 'search' && (
        <View
          style={styles.inputWrapper}
          onLayout={onInputLayout}
          pointerEvents="box-none"
        >
          <View style={styles.inputContainer}>
            <View style={styles.pillsWrapper}>
              {drugs.map((drug, index) => (
                <View key={`${drug}-${index}`} style={styles.drugPill}>
                  <Text style={styles.drugText} numberOfLines={1} ellipsizeMode="tail">
                    {drug}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removeDrugAt(index)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={styles.deleteX}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <TextInput
                ref={inputRef}
                style={styles.inputField}
                placeholder="أدخل اسم الدواء"
                value={input}
                placeholderTextColor={'#007AC2'}
                textAlign="right"
                onChangeText={onChangeInput}
                blurOnSubmit={false}
                onSubmitEditing={addDrug}
                returnKeyType="done"
              />
            </View>

            <TouchableOpacity
              onPress={addDrug}
              style={styles.addBtn}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.addBtnText}>إضافة</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Content */}
      {activeTab === 'search' ? (
        <ScrollView
          style={[styles.cardsWrapper, { marginTop: activeTab === 'search' ? inputHeight : 0 }]}
          contentContainerStyle={{ paddingBottom: scale(120) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {drugs.length >= 2 ? (
            loading ? (
              <View style={{ paddingTop: 24, alignItems: 'center' }}>
                <ActivityIndicator />
                <Text style={{ marginTop: 8, color: '#4B5563' }}>جارِ التحقق من التداخلات…</Text>
              </View>
            ) : apiError ? (
              <Text style={{ color: '#DC2626', textAlign: 'center', marginTop: 20 }}>
                {apiError}
              </Text>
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
                          {...(Platform.OS === 'ios'
                            ? { adjustsFontSizeToFit: true, minimumFontScale: 0.7 }
                            : {})}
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
                          {...(Platform.OS === 'ios'
                            ? { adjustsFontSizeToFit: true, minimumFontScale: 0.7 }
                            : {})}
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
              <Text style={{ color: 'gray', textAlign: 'center', marginTop: 20 }}>
                لا يوجد أي تعارضات
              </Text>
            )
          ) : null}
        </ScrollView>
      ) : (
        // "تفاعلات أدويتي"
        <View style={styles.emptyArea}>
          <Image
            source={require('../assets/images/search.png')}
            style={{ width: scale(220), height: scale(220), resizeMode: 'contain' }}
          />
          <Text style={styles.emptyText}>لا يوجد تفاعلات بين أدويتك</Text>
        </View>
      )}
    </View>
  );
}

/* -------- Tabs Item -------- */
function TabItem({
  label, icon, active, onPress,
}: { label: string; icon: React.ReactNode; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={styles.tabItem}>
      <View style={[styles.tabInner, { flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }]}>
        {icon}
        <Text style={[styles.tabText, { color: active ? '#007AC2' : '#1F2A37' }]}>{label}</Text>
      </View>

      <View
        style={[
          styles.tabUnderline,
          { opacity: active ? 1 : 0 }
        ]}
      />
    </TouchableOpacity>
  );
}

/* -------- Styles -------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F9', alignItems: 'center' },

  topBarWrap: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: TOPBAR_H,
    zIndex: 20,
    elevation: 20,
  },

  /* Tabs bar */
  tabsWrap: {
    position: 'absolute',
    top: TOPBAR_H,
    left: 0,
    right: 0,
    height: TABS_H,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    zIndex: 15,
    elevation: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#D2D6DB',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 8,
  },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    width: '40%',
    backgroundColor: '#007AC2',
    borderRadius: 2,
    alignSelf: 'center',
  },

  bottomCircleBig: {
    position: 'absolute', right: -scale(20), bottom: -scale(130),
    width: scale(200), height: scale(200), borderRadius: scale(100),
    backgroundColor: '#007bc287', opacity: 0.9
  },
  bottomCircleSmall: {
    position: 'absolute', right: -scale(90), bottom: -scale(90),
    width: scale(180), height: scale(180), borderRadius: scale(90),
    backgroundColor: '#007AC2'
  },

  // input
  inputWrapper: {
    position: 'absolute',
    top: TOPBAR_H + TABS_H + scale(12),
    left: 16, right: 16,
    zIndex: 25,           // above scroll
    elevation: 25,
  },
  inputContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D2D6DB',
  },
  pillsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  drugPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 12, marginRight: 4, marginBottom: 4
  },
  drugText: { marginRight: 4, fontSize: 14, maxWidth: scale(120) },
  deleteX: { color: 'red', fontWeight: 'bold', fontSize: 14 },
  inputField: {
    flex: 1,
    minWidth: 80,
    paddingVertical: 8,
    paddingHorizontal: 8,
    textAlignVertical: 'top',
  },

  addBtn: {
    paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: '#007AC2', borderRadius: 8, marginLeft: 8,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  cardsWrapper: {
    flex: 1, width: '100%',
    paddingHorizontal: 16,
    paddingTop: TOPBAR_H + TABS_H + scale(32),
  },

  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, flexDirection: 'column' },
  cardContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  leftSection: { alignItems: I18nManager.isRTL ? 'flex-end' : 'flex-start', justifyContent: 'center', width: '42%' },
  rightSection: { width: '54%' },

  drugName: {
    fontWeight: 'bold', fontSize: 32,
    textAlign: I18nManager.isRTL ? 'right' : 'left',
    width: '100%', includeFontPadding: false,
  },
  iconSeverity: { flexDirection: 'row', alignItems: 'center', marginVertical: 8, gap: 8 },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  severityText: { color: '#fff', fontWeight: '700' },
  description: { fontSize: 14, color: '#4B5563', textAlign: I18nManager.isRTL ? 'right' : 'left' },

  emptyArea: {
    position: 'absolute',
    top: TOPBAR_H + TABS_H,
    left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 15,
    color: '#1F2A37',
    fontWeight: '600',
  },
});
