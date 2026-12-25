// app/screens/RegisterScreen.tsx
import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Image, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import CountryCodeSheet, { COUNTRIES, type Country } from "../components/CountryCodeSheet";
import DateTimeSheet from "../components/DateTimeSheet";
import { useUser } from "../contexts/UserContext";
import { describeError } from "../services/api";
import { ymd } from "../utils/dates";

const validateEmail = (em: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(em || "").toLowerCase());

const validatePhone = (p: string): boolean => {
  const digits = String(p || "").replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15;
};

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useUser();

  // نموذج البيانات
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName]   = useState<string>("");
  const [email, setEmail]         = useState<string>("");
  const [phoneLocal, setPhoneLocal] = useState<string>("");
  const [password, setPassword]   = useState<string>("");

  // تاريخ الميلاد (Modal)
  const [dob, setDob] = useState<Date | null>(null);
  const [showDateModal, setShowDateModal] = useState<boolean>(false);

  // الهاتف (الدولة + مفتاح الاتصال)
  const [country, setCountry] = useState<Country>(COUNTRIES[0]);
  const [showCountries, setShowCountries] = useState<boolean>(false);

  // كلمة المرور
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);

  // حالة التحميل والخطأ
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string>("");

  const formatDate = (date: Date | null): string => {
    if (!date) return "";
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, "0");
    const d = `${date.getDate()}`.padStart(2, "0");
    return `${y}/${m}/${d}`;
  };

  const validateAll = (): string | null => {
    if (!firstName.trim() || !lastName.trim()) return "الرجاء إدخال الاسم الأول والاسم الأخير.";
    if (!email.trim() || !validateEmail(email)) return "الرجاء إدخال بريد إلكتروني صالح.";
    if (!password || password.length < 8) return "كلمة السر يجب أن تكون 8 أحرف على الأقل.";
    if (!dob) return "الرجاء اختيار تاريخ الميلاد.";
    if (!phoneLocal.trim() || !validatePhone(phoneLocal)) return "الرجاء إدخال رقم جوال صالح (أرقام فقط).";
    return null;
  };

  const onSubmit = async (): Promise<void> => {
    const problem = validateAll();
    setErr(problem ?? "");
    if (problem) return;

    setLoading(true);
    try {
      // The navigation follows the session, so there is nothing to open here.
      await signUp({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dob: ymd(dob as Date),
        // 05… and 5… are the same number once the country code is in front.
        phone: `+${country.code}${phoneLocal.replace(/\D/g, "").replace(/^0+/, "")}`,
      });
    } catch (e) {
      setErr(describeError(e, { 400: "تحقق من البيانات وحاول مرة أخرى.", 409: "هذا البريد مسجل من قبل. سجّل الدخول بدلاً من ذلك." }));
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* زخارف */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {/* الشعار */}
          <View style={styles.logoRow}>
            <Image source={require("../assets/medlog_logo.png")} style={styles.logo} resizeMode="contain" />
          </View>

          {/* الاسم الأول / الأخير */}
          <View style={styles.row}>
            <View style={styles.fieldBoxHalf}>
              <Text style={styles.label}>الاسم الأول</Text>
              <TextInput
                placeholder="الاسم الأول"
                placeholderTextColor="#6C737F"
                style={styles.input}
                textAlign="right"
                value={firstName}
                onChangeText={(t: string) => { setFirstName(t); if (err) setErr(""); }}
              />
            </View>

            <View style={styles.fieldBoxHalf}>
              <Text style={styles.label}>الاسم الأخير</Text>
              <TextInput
                placeholder="الاسم الأخير"
                placeholderTextColor="#6C737F"
                style={styles.input}
                textAlign="right"
                value={lastName}
                onChangeText={(t: string) => { setLastName(t); if (err) setErr(""); }}
              />
            </View>
          </View>

          {/* البريد */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>البريد الإلكتروني</Text>
            <TextInput
              placeholder="your@email.com"
              placeholderTextColor="#6C737F"
              keyboardType="email-address"
              style={styles.input}
              textAlign="right"
              autoCapitalize="none"
              value={email}
              onChangeText={(t: string) => { setEmail(t); if (err) setErr(""); }}
            />
          </View>

          {/* تاريخ الميلاد */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>تاريخ الميلاد</Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowDateModal(true)}
              style={[styles.input, styles.inputWithIcon]}
            >
              <Text style={[styles.valueText, { flex: 1, textAlign: "right", color: dob ? "#111827" : "#6C737F" }]}>
                {dob ? formatDate(dob) : "YYYY/MM/DD"}
              </Text>
              <View style={{ paddingHorizontal: 8 }}>
                <MaterialCommunityIcons name="calendar-blank-outline" size={20} color="#6C737F" />
              </View>
            </TouchableOpacity>

            <DateTimeSheet visible={showDateModal} mode="date" title="اختر تاريخ الميلاد" value={dob ?? new Date(1998, 0, 1)} maximumDate={new Date()}
              onCancel={() => setShowDateModal(false)} onConfirm={(d) => { setDob(d); setErr(""); setShowDateModal(false); }} />
          </View>

          {/* رقم الجوال */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>رقم الجوال</Text>
            <View style={[styles.input, styles.phoneRow]}>
              <TouchableOpacity onPress={() => setShowCountries(true)} style={styles.countryBox} activeOpacity={0.7}>
                <Text style={styles.countryCode}>{country.flag} +{country.code}</Text>
                <Feather name="chevron-down" size={18} color="#4B5563" />
              </TouchableOpacity>

              <TextInput
                placeholder="5xxxxxxxx"
                placeholderTextColor="#6C737F"
                style={styles.phoneInput}
                keyboardType="phone-pad"
                textAlign="left"
                value={phoneLocal}
                onChangeText={(t: string) => { setPhoneLocal(t); if (err) setErr(""); }}
              />
            </View>
          </View>

          <CountryCodeSheet visible={showCountries} onClose={() => setShowCountries(false)} onSelect={(c) => { setCountry(c); setShowCountries(false); }} />

          {/* كلمة السر */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>إنشاء كلمة السر</Text>
            <View style={[styles.input, styles.inputWithIcon]}>
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#6C737F"
                style={[styles.flex1, { textAlign: "right" }]}
                secureTextEntry={!passwordVisible}
                value={password}
                onChangeText={(t: string) => { setPassword(t); if (err) setErr(""); }}
              />
              <TouchableOpacity
                onPress={() => setPasswordVisible((v) => !v)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ paddingHorizontal: 8 }}
                accessibilityRole="button"
                accessibilityLabel={passwordVisible ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
              >
                <Ionicons name={passwordVisible ? "eye-off-outline" : "eye-outline"} size={20} color="#6C737F" />
              </TouchableOpacity>
            </View>
          </View>

          {/* رسالة خطأ */}
          {err ? <Text style={{ color: "#DC2626", textAlign: "right", marginTop: 6 }}>{err}</Text> : null}

          {/* زر إنشاء الحساب */}
          <TouchableOpacity activeOpacity={0.85} style={{ marginTop: 8 }} onPress={onSubmit} disabled={loading}>
            <View style={styles.primaryBtn}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>إنشاء الحساب</Text>}
            </View>
          </TouchableOpacity>

          {/* رابط تسجيل الدخول */}
          <View style={styles.loginRow}>
            <Text style={styles.loginHint}>لديك حساب؟</Text>
            <TouchableOpacity onPress={() => router.replace("/login")}>
              <Text style={styles.loginLink}>تسجيل الدخول</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const FIELD_HEIGHT = 48;
const RADIUS = 12;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF", overflow: "hidden" },
  scrollContent: { paddingBottom: 28 },
  container: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 24 },

  // زخارف
  topCircleBig: {
    position: "absolute",
    top: -90,
    left: -140,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "#007AC2",
  },
  topCircleSmall: {
    position: "absolute",
    top: -120,
    left: 20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#007bc287",
    opacity: 0.9,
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

  logoRow: { alignItems: "center", marginTop: 10, marginBottom: 16 },
  logo: { width: 170, height: 130 },

  row: { flexDirection: "row-reverse", gap: 12 },
  fieldBoxHalf: { flex: 1, marginBottom: 14 },
  fieldBox: { width: "100%", marginTop: 4, marginBottom: 12 },
  label: { fontSize: 14, color: "#4B5563", marginBottom: 6, textAlign: "right" },

  input: {
    height: FIELD_HEIGHT,
    borderRadius: RADIUS,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    justifyContent: "center",
    textAlign: "right",
    fontSize: 16,
    color: "#111827",
  },
  valueText: { fontSize: 15, color: "#111827" },
  inputWithIcon: { flexDirection: "row", alignItems: "center" },

  phoneRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 0 },
  countryBox: {
    height: FIELD_HEIGHT - 2,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
    marginHorizontal: 6,
    gap: 6,
  },
  countryCode: { fontSize: 14, color: "#111827" },
  phoneInput: {
    flex: 1,
    height: FIELD_HEIGHT - 2,
    paddingHorizontal: 12,
    fontSize: 16,
    textAlign: "left",
    color: "#111827",
  },
  flex1: { flex: 1 },

  primaryBtn: {
    backgroundColor: "#007AC2",
    height: 52,
    borderRadius: RADIUS,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },

  loginRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
  },
  loginHint: { color: "#6C737F", fontSize: 14 },
  loginLink: { color: "#0F6FB5", fontSize: 14, fontWeight: "700" },

});
