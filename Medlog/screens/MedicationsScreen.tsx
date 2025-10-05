import React from "react";
import {
  View,
  Text,
  StyleSheet,
  I18nManager,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import TopBar from "../components/TopBar";

type FinishedMed = { name: string; start: string; end: string; period: string };
type CurrentMed  = { name: string; period: string };

const finishedMeds: FinishedMed[] = [
  { name: "سيرولين",   start: "17 مايو", end: "31 مايو", period: "أسبوعين" },
  { name: "ديكلوفيناك", start: "9 يونيو", end: "14 يونيو", period: "5 أيام" },
  // جرّب تزود بيانات كثيرة عشان تشوف سكرول الجدول
];

const currentMeds: CurrentMed[] = [
  { name: "فيتامين ب",    period: "مستمر" },
  { name: "أموكسيسيلين",  period: "مستمر" },
  { name: "دومبيريدون",   period: "مستمر" },
  { name: "فيردول",       period: "مستمر" },
  // زوّد عناصر لاختبار السكرول الداخلي
];

export default function MedicationsScreen() {
  const router = useRouter();

  return (
    <View style={styles.safe}>
      {/* TopBar ثابت بدون شريط أبيض */}
      <TopBar title="الأدوية" onBack={() => router.back()} />

      {/* محتوى ثابت (بدون سكرول خارجي) */}
      <View style={styles.content}>
        {/* العلاجات المنتهية (العنوان ثابت) */}
        <Text style={styles.sectionTitle}>العلاجات المنتهية:</Text>

        {/* جدول بسكرول داخلي */}
        <View style={styles.table}>
          <View style={[styles.row, styles.headerRow]}>
            <Text style={[styles.th, { flex: 1.2 }]}>إسم الدواء</Text>
            <Text style={[styles.th, { flex: 1 }]}>البداية</Text>
            <Text style={[styles.th, { flex: 1 }]}>النهاية</Text>
            <Text style={[styles.th, { flex: 1 }]}>الفترة</Text>
          </View>

          {/* سكرول على الصفوف فقط */}
          <ScrollView
            style={styles.tableScroll}
            contentContainerStyle={styles.tableScrollContent}
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {finishedMeds.map((m, i) => (
              <View key={i} style={styles.row}>
                <Text style={[styles.td, { flex: 1.2 }]} numberOfLines={1}>{m.name}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{m.start}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{m.end}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{m.period}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={styles.spacer} />

        {/* العلاجات الحالية (العنوان ثابت) */}
        <Text style={styles.sectionTitle}>العلاجات الحالية:</Text>

        {/* رأس القائمة ثابت */}
        <View style={styles.listHeader}>
          <Text style={[styles.listHeadText, { flex: 1.3 }]}>إسم الدواء</Text>
          <Text style={[styles.listHeadText, { flex: 1 }]}>الفترة</Text>
        </View>

        {/* قائمة بسكرول داخلي */}
        <View style={styles.cardList}>
          <ScrollView
            style={styles.tableScroll}
            contentContainerStyle={styles.tableScrollContent}
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {currentMeds.map((m, i) => (
              <View key={i} style={styles.listRow}>
                <Text style={[styles.cellText, { flex: 1.3 }]} numberOfLines={1}>{m.name}</Text>
                <Text style={[styles.cellText, { flex: 1 }]}>{m.period}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* زر إضافة (يبقى ثابت) */}
        {/* <TouchableOpacity style={styles.addBtn} activeOpacity={0.85} onPress={() => {}}>
          <Text style={styles.addBtnText}>+ إضافة دواء جديد</Text>
        </TouchableOpacity> */}
      </View>

      {/* ديكور سفلي (خارج منطقة السكرول) */}
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />
      {/* ❌ لا تضع BottomNav هنا؛ موجود في layout العام */}
    </View>
  );
}

const COLORS = {
  bg: "#F3F4F6",
  white: "#FFFFFF",
  border: "#D2D6DB",
  primary: "#007AC2",
  text: "#111827",
  sub: "#6C737F",
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 0 },

  // كونتينر ثابت
  content: {
    flex: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 16, // فراغ بسيط فوق الـBottomNav الموجود في الـlayout
  },

  sectionTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "700",
    textAlign: I18nManager.isRTL ? "right" : "right",
    marginBottom: 8,
    marginTop: 8,
  },

  /* جدول منتهي */
  table: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  // سكرول داخلي للصفوف فقط – اضبط maxHeight كما يناسب تصميمك
  tableScroll: {
    maxHeight: 180, // ✏️ عدّلها (مثلاً 220 أو 260) حسب عدد العناصر والمساحة
  },
  tableScrollContent: {
    // بدون flexGrow حتى ما يتمدّد ويكسر الارتفاع
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  headerRow: { backgroundColor: "#FAFAFB" },
  th: { fontSize: 13, fontWeight: "700", color: COLORS.sub, textAlign: "right" },
  td: { fontSize: 14, color: COLORS.text, textAlign: "right" },

  spacer: { height: 16 },

  /* قائمة العلاجات الحالية */
  listHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 4,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 6,
  },
  listHeadText: { fontSize: 13, fontWeight: "700", color: COLORS.sub, textAlign: "right" },

  cardList: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  listRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  cellText: { fontSize: 14, color: COLORS.text, textAlign: "right" },

//   addBtn: {
//     marginTop: 14,
//     alignSelf: "flex-end",
//     backgroundColor: COLORS.primary,
//     paddingVertical: 10,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//   },
//   addBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  /* ديكورات */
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
});
