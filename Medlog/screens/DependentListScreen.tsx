// import React from "react";
// import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
// import { useRouter } from "expo-router";
// import { Ionicons } from "@expo/vector-icons";
// import { useDependents } from "../stores/dependents";
// import DependentItem from "../components/DependentItem";

// export default function DependentListScreen() {
//   const router = useRouter();
//   const { dependents, canAddMore, moveUp, moveDown } = useDependents();

//   return (
//     <View style={styles.screen}>
//       <View style={styles.header}>
//         <TouchableOpacity style={styles.selectBtn} onPress={() => router.push("/dependents/remove")}>
//           <Text style={styles.selectTxt}>تحديد</Text>
//           <Ionicons name="chevron-back" size={16} />
//         </TouchableOpacity>
//       </View>

//       <ScrollView contentContainerStyle={styles.listContainer}>
//         {dependents.length === 0 ? (
//           <View style={styles.emptyBox}>
//             <Text style={styles.emptyText}>لا يوجد تابعون بعد</Text>
//           </View>
//         ) : (
//           dependents.map((d) => (
//             <DependentItem
//               key={d.id}
//               name={d.name || d.email}
//               relation={d.relation}
//               onMoveUp={() => moveUp(d.id)}
//               onMoveDown={() => moveDown(d.id)}
//               showReorder
//             />
//           ))
//         )}

//         {canAddMore ? (
//           <TouchableOpacity style={styles.addBtn} onPress={() => router.push("/dependents/add")}>
//             <Text style={styles.addTxt}>إضافة تابع</Text>
//           </TouchableOpacity>
//         ) : null}
//       </ScrollView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#f3f4f6" },
//   header: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", padding: 16 },
//   selectBtn: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
//   selectTxt: { fontSize: 14, color: "#0a66c2", fontWeight: "600" },
//   listContainer: { padding: 16, paddingBottom: 40 },
//   emptyBox: { backgroundColor: "#fff", borderRadius: 12, padding: 16, alignItems: "center", marginBottom: 16 },
//   emptyText: { color: "#6c737f" },
//   addBtn: { backgroundColor: "#0ea5e9", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
//   addTxt: { color: "#fff", fontSize: 16, fontWeight: "700" },
// });
