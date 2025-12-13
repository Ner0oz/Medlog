import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  I18nManager,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import TopBar from "../components/TopBar";
import {
  getMedicationsSummary,
  type MedicationSummaryItem,
} from "../services/medications";
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";
import { useRouter, useLocalSearchParams } from "expo-router";
import { getSelectedSubjectId } from "../services/subjectSelection";

/* ===== Helpers for display ===== */
function fmtDate(d: string, locale: "ar" | "en" = "en") {
  // d = "YYYY-MM-DD"
  const [y, m, day] = d.split("-").map(Number);
  const date = new Date(y, m - 1, day);
  const loc = locale === "ar" ? "en-US" : "en-US";
  return new Intl.DateTimeFormat(loc, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function daysBetween(a: string, b: string) {
  const [ya, ma, da] = a.split("-").map(Number);
  const [yb, mb, db] = b.split("-").map(Number);
  const d1 = new Date(ya, ma - 1, da);
  const d2 = new Date(yb, mb - 1, db);
  const ms = d2.getTime() - d1.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)));
}

function arabicPluralDays(n: number) {
  if (n === 1) return "يوم";
  if (n === 2) return "يومان";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يومًا`;
}
function arabicPluralWeeks(n: number) {
  if (n === 1) return "أسبوع";
  if (n === 2) return "أسبوعان";
  if (n >= 3 && n <= 10) return `${n} أسابيع`;
  return `${n} أسبوعًا`;
}

/** يظهر فترة مفهومة:
 * - الحالية: لو endDate غير موجود => "مستمر"
 * - المنتهية: نحسب الفرق يوم/أسبوع
 */
function buildPeriod(
  item: MedicationSummaryItem,
  lang: "ar" | "en",
  isCompleted: boolean
) {
  const start = item.startDate;
  const end = item.endDate ?? null;

  if (!isCompleted) {
    if (!end) return lang === "ar" ? "مستمر" : "Ongoing";
    const from = fmtDate(start, lang);
    const to = fmtDate(end, lang);
    return `${from} — ${to}`;
  }

  if (!end) return lang === "ar" ? "غير محدد" : "N/A";
  const totalDays = daysBetween(start, end);

  if (totalDays % 7 === 0) {
    const w = totalDays / 7;
    return lang === "ar" ? arabicPluralWeeks(w) : w === 1 ? "1 week" : `${w} weeks`;
  }
  return lang === "ar"
    ? arabicPluralDays(totalDays)
    : totalDays === 1
    ? "1 day"
    : `${totalDays} days`;
}

/* ===== Screen ===== */
export default function MedicationsScreen() {
  const router = useRouter();
  const { subjectId: subjectIdParam } = useLocalSearchParams<{ subjectId?: string }>();
  const subjectIdFromRoute = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;

  const [lang] = useState<"ar" | "en">("ar");
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<MedicationSummaryItem[]>([]);
  const [completed, setCompleted] = useState<MedicationSummaryItem[]>([]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const saved = await getSelectedSubjectId().catch(() => null);
        const self  = await getSelfSubjectIdCached().catch(() => null);
        const subjectId = subjectIdFromRoute || saved || self;

        if (!subjectId) {
          Alert.alert("تنبيه", "لم يتم العثور على المريض الحالي (Subject).");
          setLoading(false);
          return;
        }

        const data = await getMedicationsSummary({ subjectId });
        setCurrent(data.current ?? []);
        setCompleted(data.completed ?? []);
      } catch (e: any) {
        console.log("getMedicationsSummary error:", e?.response?.data || e?.message);
        Alert.alert("خطأ", "تعذر تحميل قائمة الأدوية.");
      } finally {
        setLoading(false);
      }
    })();
  }, [subjectIdFromRoute]);

  return (
    <View style={styles.safe}>
      <TopBar title="الأدوية" onBack={() => router.back()} />

      <View style={styles.content}>
        {loading ? (
          <View style={{ paddingTop: 24 }}>
            <ActivityIndicator size="small" color="#007AC2" />
          </View>
        ) : (
          <>
            {/* المنتهية */}
            <Text style={styles.sectionTitle}>العلاجات المنتهية:</Text>

            <View style={styles.table}>
              <View style={[styles.row, styles.headerRow]}>
                <Text style={[styles.th, { flex: 1.2 }]}>إسم الدواء</Text>
                <Text style={[styles.th, { flex: 1 }]}>البداية</Text>
                <Text style={[styles.th, { flex: 1 }]}>النهاية</Text>
                <Text style={[styles.th, { flex: 1 }]}>الفترة</Text>
              </View>

              <ScrollView
                style={styles.tableScroll}
                contentContainerStyle={styles.tableScrollContent}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                {completed.length === 0 ? (
                  <View style={styles.emptyRow}>
                    <Text style={styles.emptyText}>لا توجد علاجات منتهية</Text>
                  </View>
                ) : (
                  completed.map((m) => (
                    <View key={m.scheduleItemId} style={styles.row}>
                      <Text style={[styles.td, { flex: 1.2 }]} numberOfLines={1}>
                        {m.name}
                      </Text>
                      <Text style={[styles.td, { flex: 1 }]}>
                        {fmtDate(m.startDate, lang)}
                      </Text>
                      <Text style={[styles.td, { flex: 1 }]}>
                        {m.endDate ? fmtDate(m.endDate, lang) : "-"}
                      </Text>
                      <Text style={[styles.td, { flex: 1 }]}>
                        {buildPeriod(m, lang, true)}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>

            <View style={styles.spacer} />

            {/* الحالية */}
            <Text style={styles.sectionTitle}>العلاجات الحالية:</Text>

            <View style={styles.cardList}>
              <View style={styles.listHeader}>
                <Text style={[styles.listHeadText, { flex: 1.3 }]}>إسم الدواء</Text>
                <Text style={[styles.listHeadText, { flex: 1 }]}>الفترة</Text>
              </View>

              <ScrollView
                style={styles.tableScroll}
                contentContainerStyle={styles.tableScrollContent}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                {current.length === 0 ? (
                  <View style={styles.emptyRow}>
                    <Text style={styles.emptyText}>لا توجد علاجات حالية</Text>
                  </View>
                ) : (
                  current.map((m) => (
                    <View key={m.scheduleItemId} style={styles.listRow}>
                      <Text style={[styles.cellText, { flex: 1.3 }]} numberOfLines={1}>
                        {m.name}
                      </Text>
                      <Text style={[styles.cellText, { flex: 1 }]}>
                        {buildPeriod(m, lang, false)}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </>
        )}
      </View>

      {/* ديكور سفلي */}
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />
    </View>
  );
}

/* ===== Styles ===== */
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
  content: { flex: 1, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 16 },

  sectionTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "700",
    textAlign: I18nManager.isRTL ? "right" : "right",
    marginBottom: 8,
    marginTop: 8,
  },

  table: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tableScroll: { maxHeight: 200 },
  tableScrollContent: {},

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

  emptyRow: { paddingVertical: 16, alignItems: "center" },
  emptyText: { color: COLORS.sub, fontSize: 13 },

  spacer: { height: 16 },

  listHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 4,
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
