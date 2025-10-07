import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useDependents } from "../contexts/DependentsContext";
import TopBar from "../components/TopBar"; // ✅ استدعاء التوب بار الموحد

const colors = { bg: "#F3F4F6", text: "#0F2644", primary: "#007AC2", border: "#E6EDF5" };
const radius = { xl: 16 };
const INPUT_HEIGHT = 52;

const RELATIONS = ["جد", "جدة", "أب", "أم", "ابن", "ابنة", "أخ", "أخت", "أخرى"] as const;
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function AddDependentScreen() {
  const router = useRouter();
  const { list, setList } = useDependents();

  const [email, setEmail] = useState("");
  const [patientCode, setPatientCode] = useState("");
  const [relation, setRelation] = useState<"" | (typeof RELATIONS)[number]>("");
  const [customRelation, setCustomRelation] = useState("");
  const [open, setOpen] = useState(false);
  const [emailErr, setEmailErr] = useState<string | null>(null);

  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);
  const validateEmail = (raw: string) =>
    !EMAIL_REGEX.test(raw.trim()) ? "الرجاء إدخال عنوان بريد إلكتروني صحيح." : null;

  const onAdd = () => {
    const e = validateEmail(email);
    if (e) return setEmailErr(e);
    if (!patientCode.trim()) return Alert.alert("تنبيه", "الرجاء إدخال الرمز الخاص بالمريض.");
    if (!relation) return Alert.alert("تنبيه", "الرجاء اختيار صلة القرابة.");

    const finalRelation = relation === "أخرى" ? (customRelation.trim() || "أخرى") : relation;
    const name = normalizedEmail.split("@")[0] || "تابع جديد";
    const nextPriority = (list.length ? Math.max(...list.map(d => d.priority ?? 0)) : 0) + 1;

    setList([
      ...list,
      { id: String(Date.now()), name, relation: finalRelation, priority: nextPriority },
    ]);
    Alert.alert("تم", "تمت إضافة التابع بنجاح.");
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* ✅ TopBar لاصق بالأعلى بدون SafeArea */}
      <TopBar title="إضافة تابع" onBack={() => router.back()} />

      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={{ flex: 1 }}
      >
        <View style={{ padding: 20, gap: 12, flex: 1 }}>
          <Text
            style={{
              textAlign: "center",
              fontSize: 22,
              fontWeight: "800",
              color: colors.text,
              marginVertical: 18,
            }}
          >
            التسجيل كمراقب عائلي
          </Text>

          <TextInput
            placeholder="ادخل الايميل الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={[s.input, s.inputSized, emailErr && s.inputErr]}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            textAlign="right"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (emailErr) setEmailErr(null);
            }}
          />
          {!!emailErr && (
            <Text
              style={{
                color: "#EF4444",
                textAlign: "right",
                marginTop: 6,
                marginBottom: 4,
              }}
            >
              {emailErr}
            </Text>
          )}

          <TextInput
            placeholder="ادخل الرمز الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={[s.input, s.inputSized]}
            textAlign="right"
            value={patientCode}
            onChangeText={setPatientCode}
            maxLength={32}
          />

          <Pressable
            onPress={() => setOpen((v) => !v)}
            style={[s.input, s.inputSized, { paddingVertical: 0 }]}
            accessibilityRole="button"
          >
            <View
              style={{
                height: "100%",
                flexDirection: "row-reverse",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  textAlign: "right",
                  fontSize: 16,
                  lineHeight: 20,
                  color: relation ? colors.text : "#B0B8C3",
                }}
              >
                {relation
                  ? relation === "أخرى" && !customRelation
                    ? "أخرى"
                    : relation
                  : "ادخل الصلة بالمريض"}
              </Text>
              <Ionicons
                name={open ? "chevron-up" : "chevron-down"}
                size={18}
                color="#B0B8C3"
              />
            </View>
          </Pressable>

          {open && (
            <View style={s.dropdown}>
              {RELATIONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => {
                    setRelation(r);
                    setOpen(false);
                    if (r !== "أخرى") setCustomRelation("");
                  }}
                  style={[
                    s.dropdownItem,
                    r === relation && s.dropdownItemActive,
                  ]}
                >
                  <Text
                    style={[
                      s.dropdownItemText,
                      r === relation && s.dropdownItemTextActive,
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {relation === "أخرى" && (
            <TextInput
              placeholder="اكتب صلة القرابة"
              placeholderTextColor="#B0B8C3"
              style={[s.input, s.inputSized, { marginTop: 10 }]}
              textAlign="right"
              value={customRelation}
              onChangeText={setCustomRelation}
              maxLength={30}
            />
          )}

          <Pressable onPress={onAdd} style={s.btnSolid}>
            <Text style={s.btnText}>إضافة التابع</Text>
          </Pressable>

          <Text
            style={{
              color: "rgba(15,38,68,0.65)",
              marginTop: 10,
              textAlign: "right",
              fontSize: 12,
            }}
          >
            عند اختيار "أخرى" يمكنك كتابة صلة القرابة يدويًا في الحقل أسفل
            القائمة.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  input: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingHorizontal: 16,
  },
  inputSized: { height: INPUT_HEIGHT, paddingVertical: 14, justifyContent: "center" },
  inputErr: { borderColor: "#EF4444" },
  dropdown: {
    marginTop: 6,
    backgroundColor: "#fff",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  dropdownItemActive: { backgroundColor: "#eaf4ff" },
  dropdownItemText: { flex: 1, textAlign: "right", color: colors.text, fontSize: 16 },
  dropdownItemTextActive: { fontWeight: "700", color: colors.primary },
  btnSolid: {
    marginTop: 18,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: 16,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 18 },
});
