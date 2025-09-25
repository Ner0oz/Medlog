// import React, { useMemo, useState } from "react";
// import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
// import { useRouter } from "expo-router";
// import { useDependents } from "../../../stores/dependents";
// import DependentItem from "../../../components/DependentItem";
// import { Ionicons } from "@expo/vector-icons";

// export default function RemoveDependentScreen() {
//   const router = useRouter();
//   const { dependents, removeMany } = useDependents();
//   const [selected, setSelected] = useState<Record<string, boolean>>({});

//   const toggle = (id: string) => setSelected((p) => ({ ...p, [id]: !p[id] }));
//   const selectedIds = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected]);

//   const onDelete = () => {
//     if (selectedIds.length === 0) return;
//     removeMany(selectedIds);
//     router.back();
//   };

//   return (
//     <View style={styles.screen}>
//       <ScrollView contentContainerStyle={styles.listContainer}>
//         {dependents.map((d) => (
//           <DependentItem
//             key={d.id}
//             name={d.name || d.email}
//             relation={d.relation}
//             showReorder={false}
//             rightAvatar={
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

//       {/* الأزرار أسفل */}
//       <View style={styles.footer}>
//         <TouchableOpacity style={[styles.btn, styles.delete]} onPress={onDelete}>
//           <Text style={styles.deleteTxt}>حذف التابع</Text>
//         </TouchableOpacity>
//         <TouchableOpacity style={[styles.btn, styles.cancel]} onPress={() => router.back()}>
//           <Text style={styles.cancelTxt}>إلغاء</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const BOX = 22;

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#F3F4F6" },
//   listContainer: { padding: 16, paddingBottom: 120 },
//   checkbox: {
//     width: BOX,
//     height: BOX,
//     borderRadius: 6,
//     borderWidth: 1,
//     borderColor: "#CBD5E1",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "#fff",
//   },
//   checkboxOn: { backgroundColor: "#007AC2", borderColor: "#007AC2" },
//   footer: {
//     position: "absolute",
//     left: 16,
//     right: 16,
//     bottom: 16,
//     gap: 10,
//   },
//   btn: { borderRadius: 12, paddingVertical: 12, alignItems: "center" },
//   delete: { backgroundColor: "#0E74D3" }, // تدرج أزرق مشابه للصورة (نقدر نبدله بجراديانت لاحقاً)
//   cancel: { backgroundColor: "#E5E7EB" },
//   deleteTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
//   cancelTxt: { color: "#111827", fontSize: 15, fontWeight: "600" },
// });
import RemoveDependentScreen from "../../../screens/RemoveDependentScreen";
export default RemoveDependentScreen;
