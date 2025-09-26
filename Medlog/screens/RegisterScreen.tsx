// app/screens/RegisterScreen.tsx
import React, { useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, StyleSheet, Image,
  ScrollView, Platform, Modal, Pressable, ActivityIndicator, Alert
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import CountryPicker, { Country } from "react-native-country-picker-modal";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../services/api";
import { useUser } from "../contexts/UserContext";

// ---- Types (adjust to your real backend/ctx as needed) ----
type Profile = Record<string, unknown>;
type UseUserCtx = { setUser: (p: Profile | null) => void };

const validateEmail = (em: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(em || "").toLowerCase());

const validatePhone = (p: string): boolean => {
  const digits = String(p || "").replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15;
};

export default function RegisterScreen() {
  const router = useRouter();
  const { setUser } = useUser() as UseUserCtx;

  // نموذج البيانات
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName]   = useState<string>("");
  const [email, setEmail]         = useState<string>("");
  const [phoneLocal, setPhoneLocal] = useState<string>("");
  const [password, setPassword]   = useState<string>("");

  // تاريخ الميلاد (Modal)
  const [dob, setDob] = useState<Date | null>(null);
  const [tempDob, setTempDob] = useState<Date>(new Date(1998, 0, 1));
  const [showDateModal, setShowDateModal] = useState<boolean>(false);

  // الهاتف (الدولة + مفتاح الاتصال)
  const [countryCode, setCountryCode] = useState<string>("SA");
  const [callingCode, setCallingCode] = useState<string>("966");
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

  const openDate = () => { setTempDob(dob || new Date(1998, 0, 1)); setShowDateModal(true); };
  const confirmDate = () => { setDob(tempDob); setShowDateModal(false); };
  const cancelDate = () => setShowDateModal(false);

  const validateAll = (): string | null => {
    if (!firstName.trim() || !lastName.trim()) return "الرجاء إدخال الاسم الأول والاسم الأخير.";
    if (!email.trim() || !validateEmail(email)) return "الرجاء إدخال بريد إلكتروني صالح.";
    if (!password || password.length < 8) return "كلمة السر يجب أن تكون 8 أحرف على الأقل.";
    if (!dob) return "الرجاء اختيار تاريخ الميلاد.";
    if (!phoneLocal.trim() || !validatePhone(phoneLocal)) return "الرجاء إدخال رقم جوال صالح (أرقام فقط).";
    if (!callingCode) return "لم يتم تحديد مفتاح الدولة.";
    return null;
  };

  const toDateOnly = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const onSubmit = async (): Promise<void> => {
  setErr("");

  // ✅ Validate everything BEFORE any request
  const v = validateAll();
  if (v) { setErr(v); return; }

  try {
    setLoading(true);

    // Build one payload for the new atomic /auth/signup
    const fullPhone = `+${callingCode}${phoneLocal.replace(/\D/g, "")}`;
    const payload = {
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dob: toDateOnly(dob as Date),   // "YYYY-MM-DD"
      phone: fullPhone,
    };

    // 1) SIGNUP (returns { accessToken, user, profile })
    const { data } = await api.post("/auth/signup", payload);

    // 2) Save token & attach header
    const token =
      data?.accessToken ??
      data?.token ??
      (typeof data === "string" ? data : null);

    if (!token) throw new Error("لم يتم استلام رمز الدخول.");

    await AsyncStorage.setItem("auth_token", String(token));
    if (api?.defaults?.headers) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    }

    // 3) Put profile into context from the signup response (no need to call PUT/GET)
    try {
      setUser(data?.profile ?? null);
    } catch {}

    Alert.alert("تم", "تم إنشاء الحساب بنجاح.");
    router.replace("./home");
  } catch (e: any) {
    const msg = e?.response?.data || e?.message || "حدث خطأ أثناء إنشاء الحساب.";
    setErr(typeof msg === "string" ? msg : "حدث خطأ أثناء إنشاء الحساب.");
  } finally {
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

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
                placeholderTextColor="#9AA3AF"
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
                placeholderTextColor="#9AA3AF"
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
              placeholderTextColor="#9AA3AF"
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
              onPress={openDate}
              style={[styles.input, styles.inputWithIcon]}
            >
              <Text style={[styles.valueText, { flex: 1, textAlign: "right", color: dob ? "#111827" : "#9AA3AF" }]}>
                {dob ? formatDate(dob) : "YYYY/MM/DD"}
              </Text>
              <View style={{ paddingHorizontal: 8 }}>
                <MaterialCommunityIcons name="calendar-blank-outline" size={20} color="#6C737F" />
              </View>
            </TouchableOpacity>

            {/* Modal للـ DatePicker */}
            <Modal visible={showDateModal} transparent animationType="slide" onRequestClose={cancelDate}>
              <Pressable style={styles.backdrop} onPress={cancelDate} />
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>اختر تاريخ الميلاد</Text>
                <DateTimePicker
                  value={tempDob}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={(e: DateTimePickerEvent, selected?: Date) => {
                    if (Platform.OS === "android") {
                      if (e.type === "set" && selected) setDob(selected);
                      setShowDateModal(false);
                    } else {
                      if (selected) setTempDob(selected);
                    }
                  }}
                  maximumDate={new Date()}
                />
                {Platform.OS === "ios" && (
                  <View style={styles.sheetButtons}>
                    <TouchableOpacity style={[styles.sheetBtn, styles.cancelBtn]} onPress={cancelDate}>
                      <Text style={styles.sheetBtnText}>إلغاء</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.sheetBtn, styles.okBtn]} onPress={confirmDate}>
                      <Text style={[styles.sheetBtnText, { color: "#fff" }]}>تم</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </Modal>
          </View>

          {/* رقم الجوال */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>رقم الجوال</Text>
            <View style={[styles.input, styles.phoneRow]}>
              <TouchableOpacity onPress={() => setShowCountries(true)} style={styles.countryBox} activeOpacity={0.7}>
                <CountryPicker
                  countryCode={countryCode as any}
                  withFilter
                  withFlag
                  withCallingCode
                  withEmoji
                  visible={showCountries}
                  onClose={() => setShowCountries(false)}
                  onSelect={(c: Country) => {
                    setCountryCode(c.cca2);
                    const code = Array.isArray(c.callingCode) ? c.callingCode[0] : (c.callingCode as unknown as string);
                    setCallingCode(code || "");
                  }}
                  containerButtonStyle={styles.countryPickerButton}
                />
                <Feather name="chevron-down" size={18} color="#6C737F" />
                <Text style={styles.countryCode}>(+{callingCode})</Text>
              </TouchableOpacity>

              <TextInput
                placeholder="05xxxxxxxx"
                placeholderTextColor="#9AA3AF"
                style={styles.phoneInput}
                keyboardType="phone-pad"
                textAlign="left"
                value={phoneLocal}
                onChangeText={(t: string) => { setPhoneLocal(t); if (err) setErr(""); }}
              />
            </View>
          </View>

          {/* كلمة السر */}
          <View style={styles.fieldBox}>
            <Text style={styles.label}>إنشاء كلمة السر</Text>
            <View style={[styles.input, styles.inputWithIcon]}>
              <TextInput
                placeholder="••••••••"
                placeholderTextColor="#9AA3AF"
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
            <LinearGradient colors={["#2E86C1", "#2E86C1"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryBtn}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>إنشاء الحساب</Text>}
            </LinearGradient>
          </TouchableOpacity>

          {/* رابط تسجيل الدخول */}
          <View style={styles.loginRow}>
            <Text style={styles.loginHint}>بالفعل لديك حساب</Text>
            <TouchableOpacity onPress={() => router.push("./login")}>
              <Text style={styles.loginLink}>تسجيل الدخول</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const FIELD_HEIGHT = 48;
const RADIUS = 12;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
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
  logo: { width: 190, height: 190 },

  row: { flexDirection: "row-reverse", gap: 12 },
  fieldBoxHalf: { flex: 1, marginBottom: 14 },
  fieldBox: { width: "100%", marginTop: 4, marginBottom: 12 },
  label: { fontSize: 12, color: "#6C737F", marginBottom: 6, textAlign: "right" },

  input: {
    height: FIELD_HEIGHT,
    borderRadius: RADIUS,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    justifyContent: "center",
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
  countryPickerButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 6,
  },
  countryCode: { fontSize: 14, color: "#111827" },
  phoneInput: {
    flex: 1,
    height: FIELD_HEIGHT - 2,
    paddingHorizontal: 12,
    fontSize: 15,
    color: "#111827",
  },
  flex1: { flex: 1 },

  primaryBtn: {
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
  loginHint: { color: "#6C737F", fontSize: 12 },
  loginLink: { color: "#0F6FB5", fontSize: 12, fontWeight: "700" },

  // Modal Styles
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    position: "absolute",
    left: 0, right: 0, bottom: 0,
    backgroundColor: "#007bc2ff",
    paddingTop: 14, paddingBottom: 18, paddingHorizontal: 16,
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  sheetTitle: { textAlign: "center", fontSize: 15, color: "#111827", marginBottom: 6 },
  sheetButtons: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  sheetBtn: {
    flex: 1, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  cancelBtn: { marginRight: 8, borderColor: "#E5E7EB" },
  okBtn: { marginLeft: 8, backgroundColor: "#1273DE", borderColor: "#1273DE" },
  sheetBtnText: { color: "#111827", fontSize: 14, fontWeight: "600" },
});
