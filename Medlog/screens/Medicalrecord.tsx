// screens/Medicalrecord.tsx
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import TopBar from "../components/TopBar";
import { useRouter, router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";
import { getCachedMetrics, hydrateMetrics } from "../services/metricsCache";
import { getSelectedSubjectId, setSelectedSubjectId as saveSelectedSubjectId,} from "../services/subjectSelection";

export default function Medicalrecord() {
const router = useRouter();
const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
const [heightText, setHeightText] = useState('--');
const [weightText, setWeightText] = useState('--');
const [bloodText, setBloodText]   = useState('--');

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    (async () => {
      const saved = await getSelectedSubjectId().catch(() => null);
      const self  = await getSelfSubjectIdCached().catch(() => null);
      const sid   = subjectIdFromRoute || saved || self;
      if (!cancelled && sid) {
        setActiveSubjectId(sid);
        await saveSelectedSubjectId(sid);
        // load metrics for this subject
        const m = (await getCachedMetrics(sid)) ?? (await hydrateMetrics(sid));
        if (m?.heightCm != null) setHeightText(`${m.heightCm} سم`);
        if (m?.weightKg != null) setWeightText(`${m.weightKg} كجم`);
        if (m?.bloodType)        setBloodText(m.bloodType);
      }
    })();
    return () => { cancelled = true; };
  }, [subjectIdFromRoute]));
  
  return (
    <View style={styles.root}>
      {/* ✅ التوب بار ملتصق بالأعلى مباشرة */}
      <StatusBar backgroundColor="#F7FAFC" barStyle="dark-content" />
      <View style={styles.topBarContainer}>
        <TopBar title="السجل الطبي الشامل" onBack={() => router.replace("./services")} />
      </View>

      {/* ✅ الباقي داخل SafeAreaView */}
      <SafeAreaView style={styles.safe}>
        {/* الخلفيات الثابتة */}
        <View style={styles.backgroundDecorations}>
          <View style={styles.bottomCircleBig} />
          <View style={styles.bottomCircleSmall} />
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* القياسات */}
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <MaterialCommunityIcons
                name="human-male-height"
                size={28}
                color="#007AFF"
              />
              <Text style={styles.metricLabel}>الطول</Text>
              <Text style={styles.metricValue}>{heightText}</Text>        
            </View>

            <View style={styles.metricBox}>
              <Ionicons name="fitness" size={28} color="#007AFF" />
              <Text style={styles.metricLabel}>الوزن</Text>
              <Text style={styles.metricValue}>{weightText}</Text> 
            </View>

            <View style={styles.metricBox}>
              <Ionicons name="water" size={28} color="#007AFF" />
              <Text style={styles.metricLabel}>فصيلة الدم</Text>
              <Text style={styles.metricValue}>{bloodText}</Text>
            </View>
          </View>

          {/* الأزرار الكبيرة */}
          <View style={styles.buttonsContainer}>
{/* المؤشرات الحيوية */}
<TouchableOpacity
  activeOpacity={0.85}
  onPress={() =>
  router.push({ pathname: "./vitals", params: activeSubjectId ? { subjectId: activeSubjectId } : {} })
}
  style={styles.bigButton}
>
  <MaterialCommunityIcons name="heart-pulse" size={42} color="#007AFF" />
  <Text style={styles.bigButtonText}>المؤشرات الحيوية</Text>
</TouchableOpacity>

{/* الأدوية */}
<TouchableOpacity
  activeOpacity={0.85}
  onPress={() =>
  router.push({ pathname: "./meds", params: activeSubjectId ? { subjectId: activeSubjectId } : {} })
}
  style={styles.bigButton}
>
  <MaterialCommunityIcons name="pill" size={42} color="#007AFF" />
  <Text style={styles.bigButtonText}>الأدوية</Text>
</TouchableOpacity>

          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F7FAFC",
  },

  // ✅ يلغي الفريم الأبيض فوق التوب بار
  topBarContainer: {
    marginTop: 0,
    paddingTop: 0,
  },

  safe: {
    flex: 1,
    backgroundColor: "#F7FAFC",
  },

  backgroundDecorations: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
  bottomCircleBig: {
    position: "absolute",
    right: -20,
    bottom: -130,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: "absolute",
    right: -90,
    bottom: -70,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#007AC2",
  },

  scrollArea: {
    flex: 1,
    width: "100%",
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
    alignItems: "center",
  },

  metricsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 24,
    width: "100%",
  },
  metricBox: {
    flex: 1,
    backgroundColor: "#fff",
    marginHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  metricLabel: { fontSize: 14, color: "#333", marginTop: 8 },
  metricValue: { fontSize: 16, fontWeight: "600", marginTop: 4, color: "#444" },

  buttonsContainer: {
    width: "100%",
    alignItems: "center",
  },
  bigButton: {
    width: 328,
    height: 140,
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  bigButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#007AFF",
    marginTop: 12,
  },
});
