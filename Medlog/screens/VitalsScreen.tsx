// screens/VitalsScreen.tsx
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import TopBar from "../components/TopBar";
import { useRouter, useFocusEffect, useLocalSearchParams } from "expo-router";
// Import services
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";
import { hydrateMetrics } from "../services/metricsCache";
import { VitalsService } from "../services/vitals"; // Import Vitals Service
import { setSelectedSubjectId as saveSelectedSubjectId } from "../services/subjectSelection";

export default function VitalsScreen() {
  const router = useRouter();
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

  const [subjectId, setSubjectId] = useState<string | null>(null);

  // State for Conditions
  const [hasDiabetes, setHasDiabetes] = useState<boolean | null>(null);
  const [hasHighBp, setHasHighBp] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);

  // State for Latest Readings
  const [latestGlucose, setLatestGlucose] = useState<number | null>(null);
  const [latestBp, setLatestBp] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => { loadAllData(); }, [subjectIdFromRoute])
  );

async function loadAllData() {
  try {
    const sid = subjectIdFromRoute || (await getSelfSubjectIdCached());
    if (!sid) return;
    setSubjectId(sid);
    await saveSelectedSubjectId(sid); // <-- persist current subject for later screens
    
    // 1) metrics/conditions for THIS subject
    const metrics = await hydrateMetrics(sid);
    setHasDiabetes(metrics?.hasDiabetes ?? false);
    setHasHighBp(metrics?.hasHighBp ?? false);
    setLoaded(true);

    // 2) vitals for THIS subject
      const allVitals: any[] = await VitalsService.getVitalsBySubject(sid);

      const glucoseLogs = allVitals
        .filter(v => v.type === 'BloodSugar')
        .sort((a,b)=> new Date(a.recordedAt).getTime()-new Date(b.recordedAt).getTime());
      setLatestGlucose(glucoseLogs.length ? glucoseLogs[glucoseLogs.length-1].value1 : null);

const bpLogs = allVitals
  .filter(v => v.type === 'BloodPressure')
  .sort((a,b)=> new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

if (bpLogs.length) {
  const last = bpLogs[bpLogs.length - 1];
  setLatestBp(`${Math.round(last.value1)} / ${Math.round(last.value2)}`);
} else {
  setLatestBp(null);
}
    } catch (e) {
      console.log("Error loading vitals data", e);
    }
  }


  // --- UPDATED LOGIC (Matches your other screens) ---
  const getStatus = (type: "glucose" | "bp", value: any) => {
    if (!value) return { label: "...", style: styles.badgeNormal };

    if (type === "glucose") {
      const val = Number(value);
      if (hasDiabetes) {
         // Diabetic Logic
         if (val < 70) return { label: "منخفض", style: styles.badgeLow };
         if (val > 180) return { label: "مرتفع", style: styles.badgeHigh }; // Adjusted for simplicity
         return { label: "طبيعي", style: styles.badgeNormal };
      } else {
         // Normal Logic
         if (val < 70) return { label: "منخفض", style: styles.badgeLow };
         if (val > 140) return { label: "مرتفع", style: styles.badgeHigh }; // Adjusted for simplicity
         return { label: "طبيعي", style: styles.badgeNormal };
      }
    }

    if (type === "bp") {
      // Parse "120 / 80" string
      const parts = value.split("/");
      if (parts.length < 2) return { label: "...", style: styles.badgeNormal };
      
      const sys = parseInt(parts[0].trim());
      const dia = parseInt(parts[1].trim());

      if (hasHighBp) {
         // High BP Patient Logic
         if (sys > 150 || dia > 95) return { label: "مرتفع", style: styles.badgeHigh };
         if (sys < 100 || dia < 60) return { label: "منخفض", style: styles.badgeLow };
         return { label: "طبيعي", style: styles.badgeNormal };
      } else {
         // Normal Logic
         if (sys > 120 || dia > 80) return { label: "مرتفع", style: styles.badgeHigh }; // Simplified label
         if (sys < 90 || dia < 60) return { label: "منخفض", style: styles.badgeLow };
         return { label: "طبيعي", style: styles.badgeNormal };
      }
    }
    return { label: "غير معروف", style: styles.badgeNormal };
  };

  const glucoseStatus = getStatus("glucose", latestGlucose);
  const bpStatus = getStatus("bp", latestBp);

  return (
    <View style={styles.root}>
      {/* ✅ TopBar لاصق بالأعلى بدون فريم أبيض */}
      <StatusBar backgroundColor="#F7FAFC" barStyle="dark-content" />
      <View style={styles.topBarContainer}>
      <TopBar title="المؤشرات الحيوية" onBack={() => router.back()} />
      </View>

      {/* باقي الشاشة داخل SafeAreaView */}
      <SafeAreaView style={styles.safe}>
        {/* 🔵 الزخارف ثابتة بالخلف */}
        <View style={styles.backgroundDecorations}>
          <View style={styles.bottomCircleBig} />
          <View style={styles.bottomCircleSmall} />
        </View>

        {/* قسم ثابت بدون سكرول */}
        <View style={styles.quickRow}>
          <View style={styles.quickBox}>
            <Text style={styles.quickTitle}>داء السكري</Text>
            <Text style={styles.quickValue}>
              {loaded ? (hasDiabetes ? "نعم" : "لا") : "--"}
            </Text>
          </View>
          <View style={styles.quickBox}>
            <Text style={styles.quickTitle}>ضغط الدم</Text>
            <Text style={styles.quickValue}>
              {loaded ? (hasHighBp ? "نعم" : "لا") : "--"}
            </Text>
          </View>
        </View>

        {/* ✅ السكرول للكروت فقط */}
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={{ alignItems: "center", paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* كرت سكر الدم (328×128) */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.card, { flexDirection: "row-reverse" }]}
            onPress={() =>
            router.push({ pathname: "/(main)/vitals-glucosegraph", params: subjectId ? { subjectId } : {} })
            }
            >
            {/* يمين: الأيقونة + البيانات */}
            <View style={styles.cardRight}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name="water" size={22} color="#007AC2" />
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.cardTitle}>سكر الدم</Text>
                <Text style={styles.cardUnit}>mg/dL</Text>
                {/* UPDATED: Show real value or placeholder */}
                <Text style={styles.cardValue}>{latestGlucose ?? '--'}</Text>
              </View>
            </View>

            {/* يسار: المزيد + المؤشر */}
            <View style={styles.cardLeft}>
              <View style={styles.moreRow}>
                <Ionicons name="chevron-back" size={20} color="#111827" />
                <Text style={styles.moreText}>المزيد</Text>
              </View> 
              <View style={[styles.badge, glucoseStatus.style]}>
                <Text style={styles.badgeText}>{glucoseStatus.label}</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* كرت ضغط الدم */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.card, { flexDirection: "row-reverse" }]}
          onPress={() =>
            router.push({ pathname: "/(main)/vitals-bloodpressuregraph", params: subjectId ? { subjectId } : {} })
          }
        >
            {/* يمين */}
            <View style={styles.cardRight}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name="heart-pulse" size={22} color="#007AC2" />
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.cardTitle}>ضغط الدم</Text>
                <Text style={styles.cardUnit}>mmHg</Text>
                {/* UPDATED: Show real value or placeholder */}
                <Text style={styles.cardValue}>{latestBp ?? '-- / --'}</Text>
              </View>
            </View>

            {/* يسار */}
            <View style={styles.cardLeft}>
              <View style={styles.moreRow}>
                <Ionicons name="chevron-back" size={20} color="#111827" />
                <Text style={styles.moreText}>المزيد</Text>
              </View>
              <View style={[styles.badge, bpStatus.style]}>
                <Text style={styles.badgeText}>{bpStatus.label}</Text>
              </View>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const BG = "#F7FAFC";

const styles = StyleSheet.create({
  /* جذور الشاشة لضمان لصق التوب بار */
  root: { flex: 1, backgroundColor: BG },
  topBarContainer: { marginTop: 0, paddingTop: 0 },
  safe: { flex: 1, backgroundColor: BG },

  /* الزخارف الثابتة بالخلف */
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

  /* مقطع بدون سكرول */
  quickRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginVertical: 20,
    marginHorizontal: 16,
  },
  quickBox: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  quickTitle: { fontSize: 14, color: "#4B5563", marginBottom: 6 },
  quickValue: { fontSize: 16, fontWeight: "700", color: "#111827" },

  /* السكرول للكروت فقط */
  scrollArea: { flex: 1, width: "100%" },

  /* الكروت */
  card: {
    width: 328,
    height: 128,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D2D6DB",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardLeft: {
    height: "100%",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  moreRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
  },
  moreText: { fontSize: 15, color: "#111827", fontWeight: "600" },
  cardRight: {
    height: "100%",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#E6F4FB",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: "#111827", marginTop: 4 },
  cardUnit: { fontSize: 11, color: "#111827", marginTop: 2 },
  cardValue: { fontSize: 18, fontWeight: "800", color: "#111827", marginTop: 4 },

  /* مؤشرات الحالة */
  badge: {
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  badgeText: { fontSize: 13, fontWeight: "700", color: "#111827" },
  badgeHigh: { backgroundColor: "#FCE8E8", borderColor: "#ECA0A0" },   // أحمر
  badgeNormal: { backgroundColor: "#E8F7EE", borderColor: "#BDE8CD" }, // أخضر
  badgeLow: { backgroundColor: "#E7F0FF", borderColor: "#B7D2FF" },    // أزرق
});