// app/screens/RegisterScreen.tsx
import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Platform,
  Modal,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import CountryPicker, { Country } from "react-native-country-picker-modal";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../services/api";
import { updateProfile, getProfile } from "../services/profile";
import { useUser } from "../contexts/UserContext"; // use the custom hook

export default function RegisterScreen() {
  const router = useRouter();
  const { setUser } = useUser(); // ✅ useUser hook

  // بيانات النموذج
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [password, setPassword] = useState("");

  // تاريخ الميلاد
  const [dob, setDob] = useState<Date | null>(null);
  const [tempDob, setTempDob] = useState(new Date(1998, 0, 1));
  const [showDateModal, setShowDateModal] = useState(false);

  // الهاتف
  const [countryCode, setCountryCode] = useState("SA");
  const [callingCode, setCallingCode] = useState("966");
  const [showCountries, setShowCountries] = useState(false);

  // كلمة المرور
  const [passwordVisible, setPasswordVisible] = useState(false);

  // حالة التحميل والخطأ
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, "0");
    const d = `${date.getDate()}`.padStart(2, "0");
    return `${y}/${m}/${d}`;
  };
  const toISO = (date: Date | null) => (date ? new Date(date).toISOString() : null);

  const openDate = () => {
    setTempDob(dob || new Date(1998, 0, 1));
    setShowDateModal(true);
  };
  const confirmDate = () => {
    setDob(tempDob);
    setShowDateModal(false);
  };
  const cancelDate = () => setShowDateModal(false);

  const validateEmail = (em: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(em || "").toLowerCase());
  const validatePhone = (p: string) => {
    const digits = String(p || "").replace(/\D/g, "");
    return digits.length >= 6 && digits.length <= 15;
  };

  const onSubmit = async () => {
    setErr("");

    if (!firstName.trim() || !lastName.trim()) {
      setErr("الرجاء إدخال الاسم الأول والاسم الأخير.");
      return;
    }
    if (!email.trim() || !validateEmail(email)) {
      setErr("الرجاء إدخال بريد إلكتروني صالح.");
      return;
    }
    if (!password || password.length < 8) {
      setErr("كلمة السر يجب أن تكون 8 أحرف على الأقل.");
      return;
    }
    if (!dob) {
      setErr("الرجاء اختيار تاريخ الميلاد.");
      return;
    }
    if (!phoneLocal || !validatePhone(phoneLocal)) {
      setErr("الرجاء إدخال رقم جوال صالح (أرقام فقط).");
      return;
    }

    try {
      setLoading(true);

      const signupRes = await api.post("/auth/signup", { email: email.trim(), password });
      const loginRes = await api.post("/auth/login", { email: email.trim(), password });

      const token =
        loginRes?.data?.token ??
        loginRes?.data?.accessToken ??
        loginRes?.data?.access_token ??
        loginRes?.data?.data?.token ??
        loginRes?.data?.data?.access_token ??
        (typeof loginRes?.data === "string" ? loginRes.data : null);

      if (!token) throw new Error("لم يتم استلام رمز الدخول.");

      await AsyncStorage.setItem("auth_token", String(token));
      if (api?.defaults?.headers) api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      const fullPhone = `+${callingCode}${phoneLocal.replace(/\D/g, "")}`;
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dob: toISO(dob),
        phone: fullPhone,
      });

      try {
        const profile = await getProfile();
        setUser(profile);
      } catch (e) {
        console.warn("Failed to fetch profile after update:", e);
      }

      Alert.alert("تم", "تم إنشاء الحساب وتحديث الملف بنجاح.");
      router.replace("./home");
    } catch (e: any) {
      console.error("onSubmit error:", e);
      const serverData = e?.response?.data;
      const message = serverData?.message ?? serverData ?? e?.message ?? "حدث خطأ أثناء إنشاء الحساب.";
      setErr(typeof message === "string" ? message : "حدث خطأ أثناء إنشاء الحساب.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
                onChangeText={(t) => {
                  setFirstName(t);
                  if (err) setErr("");
                }}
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
                onChangeText={(t) => {
                  setLastName(t);
                  if (err) setErr("");
                }}
              />
            </View>
          </View>

          {/* البريد الإلكتروني */}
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
              onChangeText={(t) => {
                setEmail(t);
                if (err) setErr("");
              }}
            />
          </View>

          {/* زر إنشاء الحساب */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={{ marginTop: 8 }}
            onPress={onSubmit}
            disabled={loading}
          >
            <LinearGradient
              colors={["#2E86C1", "#2E86C1"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryBtn}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>إنشاء الحساب</Text>}
            </LinearGradient>
          </TouchableOpacity>

          {err ? <Text style={{ color: "#DC2626", textAlign: "right", marginTop: 6 }}>{err}</Text> : null}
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
});
