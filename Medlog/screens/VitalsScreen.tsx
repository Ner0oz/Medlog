// screens/VitalsScreen.tsx
import React, { useState, useCallback } from "react";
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
import { useRouter, useFocusEffect } from "expo-router";
// --- NEW IMPORTS ---
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";
import { hydrateMetrics } from "../services/metricsCache";

export default function VitalsScreen() {
  const router = useRouter();

  // --- NEW STATE ---
  const [hasDiabetes, setHasDiabetes] = useState<boolean | null>(null);
  const [hasHighBp, setHasHighBp] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);

  // --- NEW EFFECT ---
  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const sid = await getSelfSubjectIdCached();
          if (sid) {
            const data = await hydrateMetrics(sid);
            if (data) {
              setHasDiabetes(data.hasDiabetes ?? false);
              setHasHighBp(data.hasHighBp ?? false);
              setLoaded(true);
            }
          }
        } catch (e) { /* ignore */ }
      })();
    }, [])
  );

  const getStatus = (type: "glucose" | "bp", value: any) => {
    if (type === "glucose") {
      if (value < 70) return { label: "منخفض", style: styles.badgeLow };
      if (value > 180) return { label: "مرتفع", style: styles.badgeHigh };
      return { label: "طبيعي", style: styles.badgeNormal };
    }
    if (type === "bp") {
      const [sys, dia] = value.split("/").map((v: string) => parseInt(v.trim()));
      if (sys < 90 || dia < 60) return { label: "منخفض", style: styles.badgeLow };
      if (sys > 130 || dia > 85) return { label: "مرتفع", style: styles.badgeHigh };
      return { label: "طبيعي", style: styles.badgeNormal };
    }
    return { label: "غير معروف", style: styles.badgeNormal };
  };

  const glucoseValue = 190;
  const bpValue = "93 / 61";
  const glucoseStatus = getStatus("glucose", glucoseValue);
  const bpStatus = getStatus("bp", bpValue);

  return (
    <View style={styles.root}>
      {/* ✅ TopBar لاصق بالأعلى بدون فريم أبيض */}
      <StatusBar backgroundColor="#F7FAFC" barStyle="dark-content" />
      <View style={styles.topBarContainer}>
        <TopBar
          title="المؤشرات الحيوية"
          onBack={() => router.replace("./medical-record")}
        />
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
            {/* --- CHANGED --- */}
            <Text style={styles.quickValue}>
              {loaded ? (hasDiabetes ? "نعم" : "لا") : "--"}
            </Text>
          </View>
          <View style={styles.quickBox}>
            <Text style={styles.quickTitle}>ضغط الدم</Text>
            {/* --- CHANGED --- */}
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
            onPress={() => router.push("/(main)/vitals-glucosegraph")}>
            {/* يمين: الأيقونة + البيانات */}
            <View style={styles.cardRight}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name="water" size={22} color="#007AC2" />
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.cardTitle}>سكر الدم</Text>
                <Text style={styles.cardUnit}>mg/dL</Text>
                <Text style={styles.cardValue}>{glucoseValue}</Text>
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
            onPress={() => router.push("/(main)/vitals-bloodpressuregraph")}>
            {/* يمين */}
            <View style={styles.cardRight}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name="heart-pulse" size={22} color="#007AC2" />
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.cardTitle}>ضغط الدم</Text>
                <Text style={styles.cardUnit}>mmHg</Text>
                <Text style={styles.cardValue}>{bpValue}</Text>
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