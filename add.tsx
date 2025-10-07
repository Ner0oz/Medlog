// app/add.tsx
// ===============================================
// شاشة: إضافة تابع جديد "كمراقب عائلي"
// - حقول الإدخال: البريد الإلكتروني، الرمز الخاص بالمريض
// - اختيار "صلة القرابة" من قائمة منسدلة + إدخال مخصص عند اختيار "أخرى"
// - حفظ التابع داخل السياق (useDependents) ثم الرجوع
// ملاحظة: تم الاكتفاء بإضافة تعليقات فقط دون أي تعديل وظيفي على الكود.
// ===============================================

import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { colors, radius } from "../src/theme";
import { useDependents } from "./_layout";
import type { Dependent } from "./_layout";

// قائمة صلة القرابة المتاحة في القائمة المنسدلة
const RELATIONS = ["جد", "جدة", "أب", "أم", "ابن", "ابنة", "أخ", "أخت", "أخرى"] as const;

// تحقق بسيط لصيغة البريد الإلكتروني (على الواجهة فقط)
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const EMAIL_MIN = 3;
const EMAIL_MAX = 254;

// لون نص ثانوي (بديل في حال لم يوجد في الثيم)
const SUBTEXT = (colors as any).subtext || "rgba(15,38,68,0.65)";

// توحيد ارتفاع جميع الحقول لثبات الشكل
const INPUT_HEIGHT = 52;

export default function AddDependentScreen() {
  const router = useRouter();                 // للتنقل بين الشاشات
  const { list, setList } = useDependents();  // الوصول لقائمة التابعين وتحديثها من السياق

  // حالات الحقول
  const [email, setEmail] = useState("");
  const [patientCode, setPatientCode] = useState("");
  const [relation, setRelation] = useState<"" | (typeof RELATIONS)[number]>("");
  const [customRelation, setCustomRelation] = useState("");

  // حالات مساعدة للواجهة
  const [emailErr, setEmailErr] = useState<string | null>(null); // رسالة خطأ البريد إن وجدت
  const [openDropdown, setOpenDropdown] = useState(false);       // فتح/إغلاق القائمة المنسدلة

  // نسخة من البريد منزوعة المسافات وبأحرف صغيرة (للاستخدام في الاسم الافتراضي)
  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);

  // دالة تحقق من صحة البريد (واجهة فقط)
  const validateEmail = (raw: string) => {
    const val = raw.trim();
    if (val.length < EMAIL_MIN || val.length > EMAIL_MAX) return "الرجاء إدخال عنوان بريد إلكتروني صحيح.";
    if (/\s|,/.test(val)) return "الرجاء إدخال عنوان بريد إلكتروني صحيح.";
    if (!EMAIL_REGEX.test(val)) return "الرجاء إدخال عنوان بريد إلكتروني صحيح.";
    return null;
  };

  // عند الضغط على "إضافة التابع"
  const onAdd = () => {
    // تحقق من الحقول المطلوبة
    const e = validateEmail(email);
    if (e) { setEmailErr(e); return; }
    if (!patientCode.trim()) { Alert.alert("تنبيه", "الرجاء إدخال الرمز الخاص بالمريض."); return; }
    if (!relation) { Alert.alert("تنبيه", "الرجاء اختيار صلة القرابة."); return; }

    // اعتماد الصلة النهائية (إما من القائمة أو من الإدخال المخصص عند اختيار "أخرى")
    const finalRelation = relation === "أخرى" ? (customRelation.trim() || "أخرى") : relation;

    // اسم افتراضي مأخوذ من الجزء الأيسر من البريد
    const name = normalizedEmail.split("@")[0] || "تابع جديد";

    // حساب أولوية للعنصر الجديد بناءً على أعلى قيمة حالية
    const nextPriority =
      (list.length ? Math.max(...list.map((d: any) => d.priority ?? 0)) : 0) + 1;

    // إنشاء كائن التابع الجديد وفق نوع Dependent
    const newItem: Dependent = {
      id: String(Date.now()),
      name,
      relation: finalRelation,
      selected: false,
      priority: nextPriority,
    } as any;

    // إضافة التابع لقائمة السياق
    setList([...list, newItem]);

    // إبلاغ المستخدم والعودة
    Alert.alert("تم", "تمت إضافة التابع بنجاح.");
    if (router.canGoBack()) router.back(); else router.replace("/");
  };

  return (
    // SafeAreaView لضمان عدم تداخل المحتوى مع مناطق الجهاز (الشق/الحافة)
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* رفع المحتوى فوق لوحة المفاتيح في iOS */}
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={{ flex: 1 }}
      >
        <View style={styles.container}>
          {/* صف العودة (محاذاة يمين لواجهة عربية) */}
          <View style={{ paddingHorizontal: 16, paddingTop: 8, marginBottom: 6 }}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : null)}
              hitSlop={10}
              style={{ alignSelf: "flex-end" }}
            >
              <View style={styles.backRow}>
                <Text style={styles.backText}>الرجوع</Text>
                <Ionicons name="chevron-forward" size={20} color={colors.primary} />
              </View>
            </Pressable>
          </View>

          {/* عنوان الصفحة */}
          <Text style={styles.title}>التسجيل كمراقب عائلي</Text>

          {/* الحقل الأول: البريد الإلكتروني */}
          <TextInput
            placeholder="ادخل الايميل الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={[styles.input, styles.inputSized, emailErr && styles.inputErr]}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            textAlign="right"
            value={email}
            onChangeText={(t) => { setEmail(t); if (emailErr) setEmailErr(null); }}
            maxLength={EMAIL_MAX}
          />
          {!!emailErr && <Text style={styles.err}>{emailErr}</Text>}

          {/* الحقل الثاني: الرمز الخاص بالمريض */}
          <TextInput
            placeholder="ادخل الرمز الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={[styles.input, styles.inputSized]}
            textAlign="right"
            value={patientCode}
            onChangeText={setPatientCode}
            maxLength={32}
          />

          {/* الحقل الثالث: صلة القرابة (زر يفتح قائمة منسدلة) */}
          <Pressable
            onPress={() => setOpenDropdown((v) => !v)}
            style={[styles.input, styles.inputSized, styles.relationField]}
            accessibilityRole="button"
          >
            <View style={styles.relationInner}>
              {/* نص الحقل: يعرض القيمة أو نصًا افتراضيًا */}
              <Text
                numberOfLines={1}
                style={[
                  styles.relationText,
                  relation ? styles.relationValue : styles.relationPlaceholder,
                ]}
              >
                {relation
                  ? relation === "أخرى" && !customRelation
                    ? "أخرى"
                    : relation
                  : "ادخل الصلة بالمريض"}
              </Text>

              {/* أيقونة السهم (أعلى/أسفل) للدلالة على القائمة المنسدلة */}
              <Ionicons
                name={openDropdown ? "chevron-up" : "chevron-down"}
                size={18}
                color="#B0B8C3"
              />
            </View>
          </Pressable>

          {/* القائمة المنسدلة لصلة القرابة: تظهر فقط عند الفتح */}
          {openDropdown && (
            <View style={styles.dropdown}>
              {RELATIONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => {
                    setRelation(r);
                    setOpenDropdown(false);
                    if (r !== "أخرى") setCustomRelation(""); // تنظيف الإدخال المخصص إن وُجد
                  }}
                  style={[
                    styles.dropdownItem,
                    r === relation && styles.dropdownItemActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      r === relation && styles.dropdownItemTextActive,
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* حقل نصي إضافي يظهر فقط إذا كانت الصلة "أخرى" */}
          {relation === "أخرى" && (
            <TextInput
              placeholder="اكتب صلة القرابة"
              placeholderTextColor="#B0B8C3"
              style={[styles.input, styles.inputSized, { marginTop: 10 }]}
              textAlign="right"
              value={customRelation}
              onChangeText={setCustomRelation}
              maxLength={30}
            />
          )}

          {/* زر التنفيذ: إضافة التابع */}
          <Pressable onPress={onAdd} style={styles.btnSolid}>
            <Text style={styles.btnText}>إضافة التابع</Text>
          </Pressable>

          {/* ملاحظة توضيحية للمستخدم حول خيار "أخرى" */}
          <Text style={styles.note}>
            عند اختيار &quot;أخرى&quot; يمكنك كتابة صلة القرابة يدويًا في الحقل أسفل القائمة.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// أنماط الواجهة (StyleSheet) — جميعها مخصصة للشكل فقط
const styles = StyleSheet.create({
  // حاوية الصفحة مع مسافات داخلية بسيطة
  container: { flex: 1, padding: 20, gap: 12 },

  // عنوان الشاشة
  title: { textAlign: "center", fontSize: 22, fontWeight: "800", color: colors.text, marginVertical: 18 },

  // صف الرجوع (أيقونة + نص)
  backRow: { flexDirection: "row", alignItems: "center" },
  backText: { fontSize: 18, fontWeight: "700", color: colors.primary, marginLeft: 6 },

  /* أساس حقول الإدخال */
  input: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingHorizontal: 16,
  },
  // توحيد الارتفاع والمحاذاة العمودية لنصوص الحقول
  inputSized: {
    height: INPUT_HEIGHT,
    paddingVertical: 14,
    justifyContent: "center",
  },
  // إبراز خطأ الإدخال
  inputErr: { borderColor: "#EF4444" },

  /* حقل صلة القرابة (زر) */
  relationField: { paddingVertical: 0 },
  // تغليف داخلي لضبط المحتوى وسط الحقل + ترتيب RTL
  relationInner: {
    height: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // نص الصلة
  relationText: { flex: 1, textAlign: "right", fontSize: 16, lineHeight: 20 },
  relationPlaceholder: { color: "#B0B8C3", fontWeight: "400" }, // لون باهت للنص الافتراضي
  relationValue: { color: colors.text, fontWeight: "400" },     // لون النص عند وجود قيمة

  /* قائمة صلة القرابة المنسدلة */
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
  dropdownItemActive: { backgroundColor: "#eaf4ff" },               // تظليل الخيار المحدد
  dropdownItemText: { flex: 1, textAlign: "right", color: colors.text, fontSize: 16 },
  dropdownItemTextActive: { fontWeight: "700", color: colors.primary },

  /* زر الحفظ/الإضافة */
  btnSolid: {
    marginTop: 18,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: 16,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 18 },

  // رسائل المساعدة/الخطأ
  err: { color: "#EF4444", textAlign: "right", marginTop: 6, marginBottom: 4 },
  note: { color: SUBTEXT, marginTop: 10, textAlign: "right", fontSize: 12 },
});
