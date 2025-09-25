// import React, { useMemo, useState } from "react";
// import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from "react-native";
// import { useRouter, useLocalSearchParams } from "expo-router";
// import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { scale } from "react-native-size-matters";
// import { LinearGradient } from "expo-linear-gradient";
// import { useDependents, useCanAddMore } from "../../../stores/dependents";

// export default function DependentListScreen() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const { dependents, removeMany } = useDependents();
//   const canAddMore = useCanAddMore();

//   const [selectMode, setSelectMode] = useState(!!params.select);
//   const [selected, setSelected] = useState<Set<string>>(new Set());
//   const selectedCount = useMemo(() => selected.size, [selected]);

//   const toggleSelectMode = () => { setSelected(new Set()); setSelectMode((v) => !v); };
//   const toggleOne = (id: string) => {
//     if (!selectMode) return;
//     const n = new Set(selected);
//     n.has(id) ? n.delete(id) : n.add(id);
//     setSelected(n);
//   };
//   const handleDelete = () => {
//     if (!selectedCount) return;
//     removeMany(Array.from(selected));
//     setSelected(new Set()); setSelectMode(false);
//   };
//   const goAdd = () => router.push("/dependents/add");

//   return (
//     <SafeAreaView style={styles.safe} edges={["top"]}>
//       <View style={styles.screen}>
//         <View style={styles.topCircleBig} />
//         <View style={styles.topCircleSmall} />
//         <View style={styles.bottomCircleBig} />
//         <View style={styles.bottomCircleSmall} />

//         <View style={styles.header}>
//           <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
//             <Ionicons name="chevron-back" size={18} color="#0A66C2" />
//             <Text style={styles.backText}>الرجوع</Text>
//           </TouchableOpacity>
//         </View>

//         <TouchableOpacity style={styles.selectRow} activeOpacity={0.85} onPress={toggleSelectMode}>
//           <Text style={styles.selectTxt}>تحديد</Text>
//           <View style={[styles.checkbox, selectMode && styles.checkboxOn]} />
//         </TouchableOpacity>

//         <ScrollView contentContainerStyle={styles.listContainer}>
//           {dependents.map((d) => {
//             const checked = selected.has(d.id);
//             return (
//               <TouchableOpacity key={d.id} activeOpacity={0.9} onPress={() => toggleOne(d.id)} style={styles.card}>
//                 <View style={styles.left}>
//                   {selectMode ? (
//                     <View style={[styles.pickBox, checked && styles.pickBoxChecked]}>
//                       {checked && <Ionicons name="checkmark" size={14} color="#fff" />}
//                     </View>
//                   ) : (
//                     <Text style={styles.handle}>≡</Text>
//                   )}
//                 </View>

//                 <View style={styles.center}>
//                   <Text style={styles.title} numberOfLines={1}>
//                     {d.name} {d.relation ? `(${d.relation})` : ""}
//                   </Text>
//                 </View>

//                 <View style={styles.right}>
//                   {d.avatar ? (
//                     <Image source={{ uri: d.avatar }} style={styles.avatar} />
//                   ) : (
//                     <MaterialCommunityIcons name="account-circle" size={36} color="#8CA3B0" />
//                   )}
//                 </View>
//               </TouchableOpacity>
//             );
//           })}

//           {canAddMore && !selectMode && (
//             <TouchableOpacity activeOpacity={0.9} onPress={goAdd} style={[styles.card, styles.addCard]}>
//               <View style={styles.left}><Text style={styles.handle}>≡</Text></View>
//               <View style={styles.center}><Text style={styles.addLabel}>إضافة تابع</Text></View>
//               <View style={styles.right}>
//                 <MaterialCommunityIcons name="account-plus-outline" size={22} color="#111827" />
//               </View>
//             </TouchableOpacity>
//           )}

//           {selectMode && (
//             <View style={{ marginTop: scale(12) }}>
//               <TouchableOpacity activeOpacity={0.9} onPress={handleDelete} disabled={!selectedCount}
//                 style={{ opacity: !selectedCount ? 0.6 : 1 }}>
//                 <LinearGradient colors={["#27A6E5", "#0C6FBF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//                   style={styles.actionBtn}>
//                   <Text style={styles.actionTxt}>حذف التابع</Text>
//                 </LinearGradient>
//               </TouchableOpacity>

//               <TouchableOpacity activeOpacity={0.9} onPress={toggleSelectMode} style={{ marginTop: scale(12) }}>
//                 <LinearGradient colors={["#E5F3FB", "#D7EBF7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//                   style={[styles.actionBtn, styles.cancelBtn]}>
//                   <Text style={[styles.actionTxt, { color: "#0C6FBF" }]}>إلغاء</Text>
//                 </LinearGradient>
//               </TouchableOpacity>
//             </View>
//           )}
//         </ScrollView>
//       </View>
//     </SafeAreaView>
//   );
// }

// const CARD_H = scale(56);

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#F3F4F6" },
//   screen: { flex: 1 },
//   topCircleBig: { position: "absolute", top: -scale(130), left: -scale(140), width: scale(240), height: scale(240), borderRadius: scale(120), backgroundColor: "#007AC2" },
//   topCircleSmall:{ position: "absolute", top: -scale(140), left: scale(20), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: "#007bc287", opacity: 0.9 },
//   bottomCircleBig:{ position: "absolute", right: -scale(20), bottom: -scale(140), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: "#007bc287", opacity: 0.9 },
//   bottomCircleSmall:{ position: "absolute", right: -scale(90), bottom: -scale(90), width: scale(180), height: scale(180), borderRadius: scale(90), backgroundColor: "#007AC2" },
//   header:{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 4, flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-start" },
//   backRow:{ flexDirection: "row-reverse", alignItems: "center", gap: 4 },
//   backText:{ color: "#0A66C2", fontSize: 15, fontWeight: "700" },
//   selectRow:{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, paddingHorizontal: 20, marginTop: 8, marginBottom: 8 },
//   selectTxt:{ color: "#6C737F", fontSize: 13, fontWeight: "600" },
//   checkbox:{ width: 16, height: 16, borderRadius: 3, borderWidth: 1, borderColor: "#CBD5E1", backgroundColor: "#FFFFFF" },
//   checkboxOn:{ borderColor: "#0C6FBF" },
//   listContainer:{ paddingHorizontal: 16, paddingBottom: 24 },
//   card:{ height: CARD_H, backgroundColor: "#FFFFFF", borderRadius: 12, marginVertical: 6, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, borderWidth: 1, borderColor: "#E6EDF2", shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 4, elevation: 1 },
//   left:{ width: 40, alignItems: "center", justifyContent: "center" },
//   handle:{ fontSize: 18, color: "#69737E" },
//   center:{ flex: 1, alignItems: "flex-end" },
//   title:{ fontSize: 15, fontWeight: "600", color: "#111827" },
//   right:{ width: 44, alignItems: "center", justifyContent: "center" },
//   pickBox:{ width: scale(22), height: scale(22), borderRadius: scale(6), borderWidth: 1.6, borderColor: "#8EC7E8", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
//   pickBoxChecked:{ backgroundColor: "#0C6FBF", borderColor: "#0C6FBF" },
//   avatar:{ width: 36, height: 36, borderRadius: 18 },
//   addCard:{},
//   addLabel:{ fontSize: 15, color: "#111827", fontWeight: "600" },
//   actionBtn:{ height: scale(48), borderRadius: scale(14), alignItems: "center", justifyContent: "center" },
//   actionTxt:{ color: "#fff", fontSize: 16, fontWeight: "700" },
//   cancelBtn:{ borderWidth: 1, borderColor: "#8EC7E8" },
// });
// import "../../../screens/DependentsScreen";
// export default function Page() { return null; }
