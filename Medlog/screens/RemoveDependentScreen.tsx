// import React, { useMemo, useState } from "react";
// import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
// import { useRouter } from "expo-router";
// import { useDependents } from "../stores/dependents";
// import DependentItem from "../components/DependentItem";
// import { Ionicons } from "@expo/vector-icons";

// export default function RemoveDependentScreen() {
//   const router = useRouter();
//   const { dependents, removeMany } = useDependents();
//   const [selected, setSelected] = useState<Record<string, boolean>>({});

//   const toggle = (id: string) => setSelected(prev => ({ ...prev, [id]: !prev[id] }));
//   const selectedIds = useMemo(() => Object.keys(selected).filter(k => selected[k]), [selected]);

//   const onDelete = () => {
//     if (selectedIds.length === 0) return;
//     removeMany(selectedIds);
//     router.back();
//   };

//   return (
//     <View style={styles.screen}>
//       <ScrollView contentContainerStyle={styles.listContainer}>
//         {dependents.map(d => (
//           <DependentItem
//             key={d.id}
//             name={d.name || d.email}
//             relation={d.relation}
//             showReorder={false}
//             rightAccessory={
//               <TouchableOpacity
//                 onPress={() => toggle(d.id)}
//                 style={[styles.checkbox, selected[d.id] && styles.checkboxOn]}
//               >
//                 {selected[d.id] ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
//               </TouchableOpacity>
//             }
//           />
//         ))}
//       </ScrollView>

//       <View style={styles.footer}>
//         <TouchableOpacity style={[styles.btn, styles.cancel]} onPress={() => router.back()}>
//           <Text style={styles.cancelTxt}>إلغاء</Text>
//         </TouchableOpacity>
//         <TouchableOpacity
//           style={[styles.btn, styles.delete, selectedIds.length === 0 && { opacity: 0.5 }]}
//           disabled={selectedIds.length === 0}
//           onPress={onDelete}
//         >
//           <Text style={styles.deleteTxt}>حذف التابع</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const BOX = 24;

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#f3f4f6" },
//   listContainer: { padding: 16, paddingBottom: 100 },
//   checkbox: {
//     width: BOX, height: BOX, borderRadius: 6,
//     borderWidth: 1, borderColor: "#cbd5e1",
//     alignItems: "center", justifyContent: "center", backgroundColor: "#fff",
//   },
//   checkboxOn: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
//   footer: {
//     position: "absolute", left: 16, right: 16, bottom: 16,
//     flexDirection: "row-reverse", gap: 12,
//   },
//   btn: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
//   delete: { backgroundColor: "#ef4444" },
//   cancel: { backgroundColor: "#e5e7eb" },
//   deleteTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
//   cancelTxt: { color: "#111827", fontSize: 15, fontWeight: "600" },
// });
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { scale } from "react-native-size-matters";
import { useDependents } from "../stores/dependents";

export default function RemoveDependentScreen() {
  const router = useRouter();
  const { dependents, removeMany } = useDependents();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const selectedIds = useMemo(() => Array.from(selected), [selected]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const onDelete = () => {
    if (selectedIds.length === 0) return;
    // ✅ حذف من الستور
    removeMany(selectedIds);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.screen}>
        {/* الخلفية (دوائر مثل الفيجما) */}
        <View style={styles.topCircleBig} />
        <View style={styles.topCircleSmall} />
        <View style={styles.bottomCircleBig} />
        <View style={styles.bottomCircleSmall} />

        {/* هيدر الرجوع */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={18} color="#0A66C2" />
            <Text style={styles.backText}>الرجوع</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.listContainer}>
          {dependents.map((d) => {
            const checked = selected.has(d.id);
            return (
              <TouchableOpacity
                key={d.id}
                activeOpacity={0.85}
                onPress={() => toggle(d.id)}
                style={styles.card}
              >
                {/* الاسم + الصلة */}
                <View style={styles.center}>
                  <Text style={styles.title} numberOfLines={1}>
                    {d.name || d.email} {d.relation ? `(${d.relation})` : ""}
                  </Text>
                </View>

                {/* مربع التحديد */}
                <View style={styles.right}>
                  <View
                    style={[
                      styles.checkbox,
                      checked && styles.checkboxOn,
                    ]}
                  >
                    {checked && (
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* الأزرار أسفل */}
        <View style={styles.footer}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={onDelete}
            disabled={selectedIds.length === 0}
            style={{ opacity: selectedIds.length === 0 ? 0.6 : 1 }}
          >
            <LinearGradient
              colors={["#27A6E5", "#0C6FBF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionBtn}
            >
              <Text style={styles.actionTxt}>حذف التابع</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.9} onPress={() => router.back()}>
            <LinearGradient
              colors={["#E5F3FB", "#D7EBF7"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.actionBtn, styles.cancelBtn]}
            >
              <Text style={[styles.actionTxt, { color: "#0C6FBF" }]}>إلغاء</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const CARD_H = scale(56);
const BOX = scale(22);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F3F4F6" },
  screen: { flex: 1 },

  // خلفية دوائر
  topCircleBig: {
    position: "absolute",
    top: -scale(130),
    left: -scale(140),
    width: scale(240),
    height: scale(240),
    borderRadius: scale(120),
    backgroundColor: "#007AC2",
  },
  topCircleSmall: {
    position: "absolute",
    top: -scale(140),
    left: scale(20),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  bottomCircleBig: {
    position: "absolute",
    right: -scale(20),
    bottom: -scale(140),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: "absolute",
    right: -scale(90),
    bottom: -scale(90),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: "#007AC2",
  },

  // هيدر
  header: {
    paddingTop: scale(6),
    paddingHorizontal: scale(16),
    paddingBottom: scale(4),
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  backRow: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
  backText: { color: "#0A66C2", fontSize: 15, fontWeight: "700" },

  // قائمة
  listContainer: { paddingHorizontal: scale(16), paddingBottom: scale(110) },
  card: {
    height: CARD_H,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginVertical: 6,
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#E6EDF2",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  center: { flex: 1, alignItems: "flex-end" },
  title: { fontSize: 15, fontWeight: "600", color: "#111827" },
  right: { width: 44, alignItems: "center", justifyContent: "center" },
  checkbox: {
    width: BOX,
    height: BOX,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxOn: { backgroundColor: "#007AC2", borderColor: "#007AC2" },

  // أزرار أسفل
  footer: {
    position: "absolute",
    left: scale(16),
    right: scale(16),
    bottom: scale(16),
    gap: scale(10),
  },
  actionBtn: {
    height: scale(48),
    borderRadius: scale(14),
    alignItems: "center",
    justifyContent: "center",
  },
  actionTxt: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cancelBtn: { borderWidth: 1, borderColor: "#8EC7E8" },
});
