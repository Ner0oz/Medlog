// // app/(main)/dependents/add.tsx
// import React, { useMemo, useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TextInput,
//   TouchableOpacity,
//   Modal,
//   FlatList,
//   Pressable,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { useRouter } from "expo-router";
// import { Ionicons } from "@expo/vector-icons";
// import { LinearGradient } from "expo-linear-gradient";
// import { scale } from "react-native-size-matters";
// import { useDependents } from "../../../stores/dependents";

// const RELATIONS = [
//   "ابن", "ابنة", "زوج", "زوجة", "أب", "أم", "أخ", "أخت", "جد", "جدة", "قريب آخر",
// ];

// export default function AddDependentScreen() {
//   const router = useRouter();
//   const { addDependent, canAddMore, max } = useDependents();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [relation, setRelation] = useState<string>("");
//   const [openPicker, setOpenPicker] = useState(false);

//   const btnDisabled = useMemo(
//     () => !email.trim() || !password.trim() || !relation.trim() || !canAddMore,
//     [email, password, relation, canAddMore]
//   );

//   const onSubmit = () => {
//     if (btnDisabled) return;
//     addDependent({ email: email.trim(), name: email.trim(), relation: relation.trim() });
//     router.back();
//   };

//   return (
//     <SafeAreaView style={styles.safe} edges={["top"]}>
//       <View style={styles.container}>
//         {/* الخلفية (دوائر) */}
//         <View style={styles.topCircleBig} />
//         <View style={styles.topCircleSmall} />
//         <View style={styles.bottomCircleBig} />
//         <View style={styles.bottomCircleSmall} />

//         {/* الهيدر: السهم قبل كلمة الرجوع */}
//         <View style={styles.header}>
//           <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
//             <Ionicons name="chevron-back" size={18} color="#0A66C2" />
//             <Text style={styles.backText}>الرجوع</Text>
//           </TouchableOpacity>
//         </View>

//         {/* العنوان */}
//         <Text style={styles.title}>التسجيل كمرافقٍ عائلي</Text>

//         {/* النموذج */}
//         <View style={styles.form}>
//           <TextInput
//             style={styles.input}
//             placeholder="ادخل الإيميل الخاص بالمريض"
//             placeholderTextColor="#9AA4AE"
//             textAlign="right"
//             autoCapitalize="none"
//             keyboardType="email-address"
//             value={email}
//             onChangeText={setEmail}
//           />

//           <TextInput
//             style={styles.input}
//             placeholder="ادخل الرمز السري الخاص بالمريض"
//             placeholderTextColor="#9AA4AE"
//             textAlign="right"
//             secureTextEntry
//             value={password}
//             onChangeText={setPassword}
//           />

//           {/* حقل الصلة كقائمة منسدلة */}
//           <TouchableOpacity
//             activeOpacity={0.85}
//             style={styles.dropdown}
//             onPress={() => setOpenPicker(true)}
//           >
//             <Ionicons name="chevron-down" size={18} color="#6C737F" />
//             <Text
//               numberOfLines={1}
//               style={[styles.dropText, !relation && { color: "#9AA4AE" }]}
//             >
//               {relation || "ادخل الصلة بالمريض"}
//             </Text>
//           </TouchableOpacity>

//           {/* زر الإضافة (في المنتصف) */}
//           <TouchableOpacity
//             activeOpacity={0.9}
//             onPress={onSubmit}
//             disabled={btnDisabled}
//             style={[styles.btnWrapper, btnDisabled && { opacity: 0.6 }]}
//           >
//             <LinearGradient
//               colors={["#0E74D3", "#1DA1F2"]}
//               start={{ x: 0, y: 0 }}
//               end={{ x: 1, y: 1 }}
//               style={styles.btn}
//             >
//               <Text style={styles.btnText}>إضافة التابع</Text>
//             </LinearGradient>
//           </TouchableOpacity>

//           {!canAddMore && (
//             <Text style={styles.limitNote}>
//               وصلت للحد الأقصى ({max}) من التابعين
//             </Text>
//           )}
//         </View>

//         {/* الـ Picker (Modal) */}
//         <Modal transparent visible={openPicker} animationType="fade">
//           <Pressable style={styles.modalBackdrop} onPress={() => setOpenPicker(false)}>
//             <View />
//           </Pressable>
//           <View style={styles.modalSheet}>
//             <Text style={styles.modalTitle}>اختر صلة القرابة</Text>
//             <FlatList
//               data={RELATIONS}
//               keyExtractor={(item) => item}
//               ItemSeparatorComponent={() => <View style={styles.sep} />}
//               renderItem={({ item }) => (
//                 <TouchableOpacity
//                   style={styles.option}
//                   onPress={() => {
//                     setRelation(item);
//                     setOpenPicker(false);
//                   }}
//                 >
//                   <Text style={styles.optionText}>{item}</Text>
//                 </TouchableOpacity>
//               )}
//               contentContainerStyle={{ paddingBottom: scale(8) }}
//             />
//           </View>
//         </Modal>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#F3F4F6" },
//   container: { flex: 1, alignItems: "stretch" },

//   // الخلفية — الدوائر الأربع (كما طلبت)
//   topCircleBig: {
//     position: "absolute",
//     top: -scale(90),
//     left: -scale(140),
//     width: scale(240),
//     height: scale(240),
//     borderRadius: scale(120),
//     backgroundColor: "#007AC2",
//   },
//   topCircleSmall: {
//     position: "absolute",
//     top: -scale(120),
//     left: scale(20),
//     width: scale(200),
//     height: scale(200),
//     borderRadius: scale(100),
//     backgroundColor: "#007bc287",
//     opacity: 0.9,
//   },
//   bottomCircleBig: {
//     position: "absolute",
//     right: -scale(20),
//     bottom: -scale(60),
//     width: scale(200),
//     height: scale(200),
//     borderRadius: scale(100),
//     backgroundColor: "#007bc287",
//     opacity: 0.9,
//   },
//   bottomCircleSmall: {
//     position: "absolute",
//     right: -scale(90),
//     bottom: -scale(10),
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: "#007AC2",
//   },

//   header: {
//     paddingTop: scale(6),
//     paddingHorizontal: scale(16),
//     paddingBottom: scale(4),
//     flexDirection: "row-reverse",
//     alignItems: "center",
//   },
//   backRow: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
//   backText: { color: "#0A66C2", fontSize: 15, fontWeight: "700" },

//   title: {
//     textAlign: "center",
//     fontSize: 16,
//     fontWeight: "700",
//     color: "#111827",
//     marginTop: scale(6),
//     marginBottom: scale(10),
//   },

//   form: {
//     paddingHorizontal: scale(16),
//     marginTop: scale(6),
//   },

//   input: {
//     backgroundColor: "#FFFFFF",
//     borderRadius: 12,
//     paddingVertical: scale(12),
//     paddingHorizontal: scale(12),
//     borderWidth: 1,
//     borderColor: "#E6EDF2",
//     marginBottom: scale(10),
//   },

//   dropdown: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#E6EDF2",
//     paddingHorizontal: scale(10),
//     height: scale(48),
//     marginBottom: scale(20),
//   },
//   dropText: {
//     flex: 1,
//     textAlign: "right",
//     fontSize: 14,
//     color: "#111827",
//   },

//   btnWrapper: { alignItems: "center" },
//   btn: {
//     width: "80%",
//     borderRadius: 12,
//     paddingVertical: scale(12),
//     alignItems: "center",
//     justifyContent: "center",
//     shadowColor: "#000",
//     shadowOpacity: 0.08,
//     shadowRadius: 6,
//     elevation: 2,
//   },
//   btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },

//   limitNote: {
//     textAlign: "center",
//     marginTop: scale(8),
//     color: "#6C737F",
//     fontSize: 12,
//   },

//   // Modal (picker)
//   modalBackdrop: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.25)",
//   },
//   modalSheet: {
//     position: "absolute",
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: "#fff",
//     borderTopLeftRadius: 16,
//     borderTopRightRadius: 16,
//     paddingTop: scale(12),
//     paddingHorizontal: scale(16),
//     maxHeight: "55%",
//   },
//   modalTitle: {
//     textAlign: "center",
//     fontWeight: "700",
//     color: "#111827",
//     marginBottom: scale(8),
//   },
//   option: {
//     paddingVertical: scale(12),
//     paddingHorizontal: scale(8),
//     alignItems: "flex-end",
//   },
//   optionText: { fontSize: 15, color: "#111827" },
//   sep: { height: 1, backgroundColor: "#EEF2F6" },
// });
import AddDependentScreen from "../../../screens/AddDependentScreen";
export default AddDependentScreen;
