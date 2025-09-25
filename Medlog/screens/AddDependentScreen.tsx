import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useDependents } from "../stores/dependents";

export default function AddDependentScreen() {
  const router = useRouter();
  const { addDependent, canAddMore, max } = useDependents();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [relation, setRelation] = useState("");

  const handleAdd = () => {
    if (!canAddMore) { Alert.alert("تنبيه", `وصلت للحد الأقصى (${max}) من التابعين.`); return; }
    if (!email.trim() || !password.trim() || !relation.trim()) {
      Alert.alert("تنبيه", "الرجاء تعبئة جميع الحقول."); return;
    }
    addDependent({ email: email.trim(), name: email.trim(), relation: relation.trim() });
    router.back();
  };

  return (
    <View style={styles.screen}>
      <View style={styles.form}>
        <Text style={styles.title}>التسجيل كمرافق ثانٍ</Text>

        <TextInput
          style={styles.input}
          placeholder="ادخل الإيميل الخاص بالمرضي"
          textAlign="right"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="ادخل الرمز السري الخاص بالمرضي"
          textAlign="right"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <View style={styles.dropdown}>
          <Ionicons name="chevron-down" size={18} />
          <TextInput
            style={styles.dropInput}
            placeholder="ادخل الصلة بالمرضي"
            textAlign="right"
            value={relation}
            onChangeText={setRelation}
          />
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addTxt}>إضافة التابع</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  form: { backgroundColor: "#fff", borderRadius: 16, padding: 16, marginTop: 12 },
  title: { textAlign: "center", fontWeight: "700", fontSize: 16, marginBottom: 12 },
  input: {
    backgroundColor: "#f9fafb",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1, borderColor: "#e5e7eb", marginBottom: 10,
  },
  dropdown: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#f9fafb", borderRadius: 10,
    borderWidth: 1, borderColor: "#e5e7eb",
    paddingHorizontal: 10, marginBottom: 16,
  },
  dropInput: { flex: 1, paddingVertical: 12 },
  addBtn: { backgroundColor: "#0ea5e9", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  addTxt: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
