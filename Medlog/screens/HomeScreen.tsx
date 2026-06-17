// app/screens/HomeScreen.tsx
import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  StatusBar,
  RefreshControl,
  Alert,
} from "react-native";
import {
  ensureNotificationPermissions,
  scheduleLocalNotificationAt,
  cancelAllScheduledNotifications,
} from "../services/notifications";

import { getInitialLang, setLocale, t } from "../i18n";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../contexts/UserContext";
import { bootstrapAuthHeader } from "../services/auth";
import { getProfile } from "../services/profile";
import { useAvatarCache } from "../init/AvatarBootGate";
import { useFocusEffect } from "@react-navigation/native";
import { on } from '../services/events';
import { setSelectedSubjectId as saveSelectedSubjectId, getSelectedSubjectId } from '../services/subjectSelection';
/* ====== Dependents ====== */
import {
  CANON_TO_REL,
  type DependentRow,
} from "../services/dependents";
import { cacheMany, cacheAvatarFromApi } from "../services/avatarCache";
import { getDependentsCached } from "../services/dependentsCache";

/* ====== Reminders API ====== */
import {
  getReminders,
  type RemindersResponse,
  type ReminderItem,
} from "../services/subjects";
import { getSelfSubjectIdCached } from "../services/selfSubjectIdCache";
import { updateDoseStatus } from "../services/schedules";

/* 🖼️ Assets */
const AVATAR = require("../assets/images/avatar.png");
const HEADER = require("../assets/images/header-jeddah.jpg");
const PILL = require("../assets/images/pill.png");
const SYRUP = require("../assets/images/syrup.png");
const NEEDLE = require("../assets/images/needle.png");


/* ===== Types ===== */
type DepItem = DependentRow & { localUri: string | null };
type Chip = {
  id: string;
  name: string;
  subjectId: string | null; // المهم للتبديل
  localUri: string | null;
  relationLabel?: string;
};

type ReminderUI = {
  id: string;         // doseId
  title: string;      // medication.name
  subtitle: string;   // dosage / instructions
  icon: any;          // icon
  time: string;       // formatted time (for display)
  at: Date | null;    // للجدولة
  status: "pending" | "taken" | "missed" | "skipped";
};

export default function HomeScreen() {
  const router = useRouter();
  const { user, setUser } = useUser() as { user: any; setUser: (u: any) => void };
  const [selfFileUri, setSelfFileUri] = useState<string | null>(null);

  /* ===== i18n ===== */
  const [lang] = useState<"en" | "ar">(getInitialLang());
  useEffect(() => { setLocale(lang); }, [lang]);
  const isRTL = lang === "ar";


  /* ===== bootstrap auth + profile ===== */
  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem("auth_token");
      if (!token) { router.replace("./login"); return; }
      await bootstrapAuthHeader();
      if (!user) {
        try {
          const p = await getProfile();
          setUser(p ?? null);
        } catch (e) {
          console.warn("Failed to load profile on Home:", e);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ===== Subject selection (أنا/التابع) ===== */
  const [selfSubjectId, setSelfSubjectId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const loadSelfAndSelect = useCallback(async () => {
    const id = await getSelfSubjectIdCached();
    setSelfSubjectId(id ?? null);
    // أول مرة نعتمد نفسك كمختار
    setSelectedSubjectId((prev) => prev ?? (id ?? null));
  }, []);



  useEffect(() => { loadSelfAndSelect(); }, [loadSelfAndSelect]);

  useEffect(() => {
    if (!selfSubjectId) return;
    const unsub = on('avatar:changed', async ({ subjectId }) => {
      if (subjectId !== selfSubjectId) return;
      const uri = await cacheAvatarFromApi(selfSubjectId, { force: true }); // force re-fetch
      setSelfFileUri(uri ?? null);
    });
    return unsub;
  }, [selfSubjectId]);

  // Optional: also force-refresh when screen gains focus
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!selfSubjectId) return;
        const uri = await cacheAvatarFromApi(selfSubjectId, { force: true });
        if (!cancelled) setSelfFileUri(uri ?? null);
      })();
      return () => { cancelled = true; };
    }, [selfSubjectId])
  );

  // Also refresh self avatar whenever selfSubjectId changes (not only on focus)
  useEffect(() => {
    let canceled = false;
    (async () => {
      if (!selfSubjectId) return;
      const uri = await cacheAvatarFromApi(selfSubjectId);
      if (!canceled) setSelfFileUri(uri ?? null);
    })();
    return () => { canceled = true; };
  }, [selfSubjectId]);

  // Always convert self avatar to a *local file* (stable, non-expiring)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!selfSubjectId) { setSelfFileUri(null); return; }
      try {
        const uri = await cacheAvatarFromApi(selfSubjectId); // downloads to file:// and caches
        if (!cancelled) setSelfFileUri(uri ?? null);
      } catch {
        if (!cancelled) setSelfFileUri(null);
      }
    })();
    return () => { cancelled = true; };
  }, [selfSubjectId]);

  /* ===== Dependents strip state ===== */
  const [deps, setDeps] = useState<DepItem[]>([]);
  const [refreshingDeps, setRefreshingDeps] = useState(false);

  const loadDependents = useCallback(async (force = false) => {
    try {
      const rows = await getDependentsCached(force);
      const ids = rows.map(r => r.id);
      const uriMap = await cacheMany(ids);
      setDeps(rows.map(r => ({ ...r, localUri: uriMap[r.id] ?? null })));
    } catch (e) {
      console.warn("[Home] getDependentsCached failed", e);
      setDeps([]);
    }
  }, []);

  useEffect(() => { loadDependents(true); }, [loadDependents]);

  const onRefreshDeps = useCallback(async () => {
    setRefreshingDeps(true);
    await loadDependents(true);
    setRefreshingDeps(false);
  }, [loadDependents]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (cancelled) return;
        await loadDependents(true); // ← force = true to bypass MEMO
      })();
      return () => { cancelled = true; };
    }, [loadDependents])
  );

  const chips: Chip[] = useMemo(() => {
    const selfChip: Chip = {
      id: "self",
      name: lang === "ar" ? "حسابي" : "Me",
      subjectId: selfSubjectId, // أهم شيء
      localUri: selfFileUri ?? null,
    };
    const rest: Chip[] = deps.map(d => ({
      id: d.id,
      name: d.name,
      subjectId: (d as any).subjectId ?? d.id, // في حال ما كانت موجودة نستخدم id كحل مؤقت
      localUri: d.localUri,
      relationLabel: CANON_TO_REL[d.relation],
    }));
    return [selfChip, ...rest];
  }, [deps, selfFileUri, lang, selfSubjectId]);

  /* ===== Reminders state ===== */
  const [items, setItems] = useState<ReminderUI[]>([]);
  const [loadingReminders, setLoadingReminders] = useState(false);

  const todayYmd = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  // تحويل نص التاريخ القادم من API إلى Date (نجرّب المحلي أول)
  const parsePlannedDate = (localStr?: string, utcStr?: string): Date | null => {
    if (localStr) {
      const m = localStr.match(
        /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/
      );
      if (m) {
        const [, y, mo, d, hh, mm, ss] = m;
        const dt = new Date(
          Number(y),
          Number(mo) - 1,
          Number(d),
          Number(hh),
          Number(mm),
          ss ? Number(ss) : 0,
          0
        );
        if (!isNaN(dt.getTime())) return dt;
      }
    }
    if (utcStr) {
      const iso = new Date(utcStr);
      if (!isNaN(iso.getTime())) return iso;
    }
    return null;
  };

  // للعرض فقط
  const formatToLocaleTime = (source: string) => {
    // نحاول كلوكال أولاً
    const parsedLocal = parsePlannedDate(source, undefined);
    const date = parsedLocal ?? new Date(source);
    if (isNaN(date.getTime())) return source || "";

    if (lang === "ar") {
      let h = date.getHours();
      const min = String(date.getMinutes()).padStart(2, "0");
      const ap = h < 12 ? "صباحًا" : "مساءً";
      h = h % 12; if (h === 0) h = 12;
      const toAr = (s: string) =>
        s.replace(/0/g, "٠").replace(/1/g, "١").replace(/2/g, "٢").replace(/3/g, "٣")
          .replace(/4/g, "٤").replace(/5/g, "٥").replace(/6/g, "٦").replace(/7/g, "٧")
          .replace(/8/g, "٨").replace(/9/g, "٩");
      return `${toAr(String(h))}:${toAr(min)} ${ap}`;
    }
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).format(date);
  };

  const chooseIcon = (name: string, dosage?: string) => {
    const n = (name || "").toLowerCase();
    if (n.includes("syrup")) return SYRUP;
    if (n.includes("needle") || n.includes("injection")) return NEEDLE;
    if ((dosage || "").toLowerCase().includes("ml")) return SYRUP;
    if ((dosage || "").toLowerCase().includes("mg")) return PILL;
    return PILL;
  };

  /** Returns "YYYY-MM-DD" for today + offsetDays */
  const offsetYmd = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  /** تحميل التذكيرات (للـ subjectId المحدد) + إعادة جدولة الإشعارات */
  const loadReminders = useCallback(async (explicitSubjectId?: string) => {
    setLoadingReminders(true);
    try {
      const sid = explicitSubjectId ?? selectedSubjectId ?? selfSubjectId;
      if (!sid) {
        setItems([]);
        await cancelAllScheduledNotifications();
        setLoadingReminders(false);
        return;
      }

      // Fetch today for display
      const resp: RemindersResponse = await getReminders({ subjectId: sid, date: todayYmd() });

      const mapReminder = (r: ReminderItem): ReminderUI => {
        const title = r.medication?.name || (lang === "ar" ? "دواء" : "Medication");
        const sub = r.medication?.dosage?.trim()
          ? r.medication.dosage.trim()
          : r.medication?.instructions?.trim() ?? "";
        return {
          id: r.doseId,
          title,
          subtitle: sub,
          icon: chooseIcon(title, sub),
          time: formatToLocaleTime(r.plannedAtLocal || r.plannedAtUtc),
          at: parsePlannedDate(r.plannedAtLocal, r.plannedAtUtc),
          status: r.status,
        };
      };

      const todayMapped: ReminderUI[] = (resp.reminders || []).map(mapReminder);
      setItems(todayMapped);

      // Fetch next 6 days in parallel for notification scheduling (7 days total)
      try {
        const futureResponses = await Promise.all(
          [1, 2, 3, 4, 5, 6].map(offset =>
            getReminders({ subjectId: sid, date: offsetYmd(offset) }).catch(() => null)
          )
        );

        const allReminders: ReminderUI[] = [
          ...todayMapped,
          ...futureResponses.flatMap(r => (r?.reminders || []).map(mapReminder)),
        ];

        await cancelAllScheduledNotifications();
        const now = new Date();

        const scheduled = await Promise.all(
          allReminders
            .filter(m => m.at && m.status !== "taken" && m.at.getTime() > now.getTime())
            .map(m =>
              scheduleLocalNotificationAt(
                m.at as Date,
                lang === "ar" ? `حان موعد ${m.title}` : `Time to take ${m.title}`,
                lang === "ar" ? "لا تنسَ أخذ جرعتك الآن." : "Don't forget to take your dose now."
              )
            )
        );
        console.log(`[Reminders] Scheduled ${scheduled.filter(Boolean).length} notifications over 7 days.`);
      } catch (e) {
        console.warn("[Reminders] Failed to schedule notifications:", e);
      }
    } catch (e: any) {
      console.warn("Failed to load reminders:", e?.message || e);
      Alert.alert(lang === "ar" ? "خطأ" : "Error",
        lang === "ar" ? "تعذر تحميل تذكيرات اليوم." : "Failed to load today's reminders.");
    } finally {
      setLoadingReminders(false);
    }
  }, [lang, selectedSubjectId, selfSubjectId]);

  useEffect(() => {
    // when dependents change anywhere, reload here
    const unsub = on('dependents:changed', async ({ deleted }: { deleted?: string[] }) => {
      // force-refresh cache and UI
      await loadDependents(true);

      // if current selection is gone -> fallback to self
      if (deleted?.length && selectedSubjectId && deleted.includes(selectedSubjectId)) {
        const sid = selfSubjectId ?? null;
        setSelectedSubjectId(sid);
        await saveSelectedSubjectId(sid); // persist fallback
        await loadReminders(sid ?? undefined);
      }
    });
    return unsub;
  }, [selectedSubjectId, selfSubjectId, loadDependents, loadReminders]);

  // أول تحميل بعد تحديد selfSubjectId
  useEffect(() => {
    if (selfSubjectId && selectedSubjectId) { loadReminders(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selfSubjectId, selectedSubjectId]);
  const isArabicName = (text: string | any[]) => /[\u0600-\u06FF]/.test(String(text));
  const handleTaken = async (r: ReminderUI) => {
    if (r.status === "taken") return;
    try {
      await updateDoseStatus({ id: r.id, status: "taken" });
      setItems(prev => prev.map(x => (x.id === r.id ? { ...x, status: "taken" } : x)));
      // لا نعيد الجدولة هنا
    } catch (e: any) {
      console.warn("Failed to mark taken:", e?.message || e);
      Alert.alert(lang === "ar" ? "خطأ" : "Error",
        lang === "ar" ? "تعذر تحديث حالة الجرعة." : "Failed to update dose status.");
    }
  };

  /* ===== Header texts ===== */
  const formattedDate = useMemo(() => {
    const locale = lang === "ar" ? "ar-SA" : "en-US";
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(new Date());
  }, [lang]);

  const displayName = useMemo(() => {
    const first = user?.firstName;
    if (first) return [first];
    return lang === "ar" ? "ضيف" : "Guest";
  }, [user, lang]);

  // At mount, restore the saved selection (fallback to self)
  useEffect(() => {
    (async () => {
      const saved = await getSelectedSubjectId();
      if (saved) setSelectedSubjectId(saved);
    })();
  }, []);

  // When user chooses a chip:
  const onSelectChip = useCallback(async (chip: Chip) => {
    if (!chip.subjectId) return;
    setSelectedSubjectId(chip.subjectId);
    await saveSelectedSubjectId(chip.subjectId);        // <— persist
    await loadReminders(chip.subjectId);
  }, [loadReminders]);

  const [avatarVer, setAvatarVer] = useState(0);
  useEffect(() => { if (selfFileUri) setAvatarVer(v => v + 1); }, [selfFileUri]);


  return (

    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {Platform.OS === "android" ? <View style={{ height: StatusBar.currentHeight }} /> : null}

        {/* Header */}
        <ImageBackground source={HEADER} style={styles.headerBg} imageStyle={styles.headerBgImage}>
          <View style={styles.headerOverlay} />
          <View style={[styles.headerContent, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Image
              key={(selfFileUri ?? 'placeholder') + ''}  // force re-mount when ready
              source={selfFileUri ? { uri: selfFileUri } : AVATAR}
              style={styles.profileImage}
              onError={() => { }}
            />
            <View style={{ marginStart: isRTL ? 0 : 10, marginEnd: isRTL ? 10 : 0 }}>
              <Text style={styles.welcomeText}>
                {isArabicName(displayName) ? "مرحبا" : "Welcome"} {displayName}
              </Text>
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>

          </View>
        </ImageBackground>

        {/* Dependents strip */}
        <View style={styles.familyStrip}>
          <FlatList
            data={chips}
            keyExtractor={(i) => i.id}
            horizontal
            inverted={isRTL}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            ItemSeparatorComponent={() => <View style={{ width: 14 }} />}
            refreshControl={<RefreshControl refreshing={refreshingDeps} onRefresh={onRefreshDeps} />}
            extraData={selectedSubjectId}   // ← add this line
            ListEmptyComponent={
              <Text style={{ paddingHorizontal: 16, color: "#6C737F" }}>
                {lang === "ar" ? "لا يوجد تابعون بعد" : "No dependents yet"}
              </Text>
            }
            renderItem={({ item }) => {
              const isSelected = !!item.subjectId && item.subjectId === selectedSubjectId;
              return (
                <TouchableOpacity onPress={() => onSelectChip(item)} activeOpacity={0.8}>
                  <View style={[styles.familyItem, isSelected && styles.familyItemSelected]}>
                    <View style={styles.familyAvatarWrap}>
                      <Image
                        source={item.localUri ? { uri: item.localUri } : AVATAR}
                        style={styles.familyAvatar}
                        onError={() => { }}
                      />
                    </View>
                    <Text style={styles.familyName} numberOfLines={1}>{item.name}</Text>
                    {!!item.relationLabel && (
                      <Text style={[styles.familyName, { color: "#6C737F", fontSize: 11 }]} numberOfLines={1}>
                        {item.relationLabel}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* Title */}
        <View style={[styles.sectionHeader, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
          <Text style={styles.sectionTitle}>{t("todays_reminders")}</Text>
        </View>

        {/* Reminders list */}
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, alignItems: "center" }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loadingReminders} onRefresh={() => loadReminders()} />}
        >
          {items.map((r, idx) => (
            <View key={r.id} style={[styles.rxCard, { marginTop: idx === 0 ? 0 : 16 }]}>
              {/* Top row */}
              <View style={styles.rxTopRow}>
                <View style={styles.rxIconWrap}>
                  <Image source={r.icon} style={styles.rxIcon} />
                </View>

                <View style={[styles.rxTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                  <Text style={styles.rxTitle} numberOfLines={1}>{r.title}</Text>
                  {!!r.subtitle && <Text style={styles.rxSubtitle} numberOfLines={1}>{r.subtitle}</Text>}
                </View>
              </View>

              {/* Divider */}
              <View style={styles.rxDivider} />

              {/* Bottom row */}
              <View style={styles.rxBottomRow}>
                <Text style={styles.rxTime}>{r.time}</Text>

                <TouchableOpacity
                  style={[styles.rxTakeBtn, r.status === "taken" && styles.rxTakeBtnDone]}
                  onPress={() => handleTaken(r)}
                  disabled={r.status === "taken"}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text style={styles.rxTakeBtnText} numberOfLines={1} allowFontScaling={false}>
                    {r.status === "taken" ? (lang === "ar" ? "✓ تم الأخذ" : "✓ Taken") : t("taken")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {!loadingReminders && items.length === 0 && (
            <Text style={{ marginTop: 12, color: "#6b7280" }}>
              {lang === "ar" ? "لا توجد تذكيرات اليوم" : "No reminders for today"}
            </Text>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const CARD_RADIUS = 16;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f0f10" },
  container: { flex: 1, backgroundColor: "#f7f8fa" },

  // Header
  headerBg: { height: 180, justifyContent: "flex-end" },
  headerBgImage: { resizeMode: "cover" },
  headerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.25)" },
  headerContent: { alignItems: "center", padding: 16 },
  profileImage: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "#fff" },
  welcomeText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  dateText: { color: "#f1f1f1", fontSize: 13, marginTop: 4, opacity: 0.9 },

  // Dependents strip
  familyStrip: { backgroundColor: "#fff", paddingVertical: 12 },
  familyItem: { width: 66, alignItems: "center" },
  familyItemSelected: { borderBottomWidth: 3, borderBottomColor: "#0a84ff", paddingBottom: 3 },
  familyAvatarWrap: {
    width: 54, height: 54, borderRadius: 27, padding: 2,
    borderWidth: 2, borderColor: "transparent",
    backgroundColor: "#f1f5f9", justifyContent: "center", alignItems: "center",
  },
  familyAvatar: { width: 46, height: 46, borderRadius: 23 },
  familyName: { marginTop: 6, fontSize: 12, color: "#333" },

  // Title
  sectionHeader: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#1f2937" },

  // Cards
  rxCard: {
    width: 327, height: 148, backgroundColor: "#fff",
    borderRadius: CARD_RADIUS, borderWidth: 1, borderColor: "#e4e4e7",
    shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
    paddingHorizontal: 12, paddingTop: 12, paddingBottom: 12,
  },
  rxTopRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  rxIconWrap: {
    width: 72, height: 72, borderRadius: 12, backgroundColor: "#f3f4f6",
    alignItems: "center", justifyContent: "center",
  },
  rxIcon: { width: 72, height: 72, borderRadius: 12, resizeMode: "cover" },
  rxTexts: { flex: 1 },
  rxTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  rxSubtitle: { fontSize: 12, color: "#0a84ff", marginTop: 6 },
  rxDivider: { height: 1, backgroundColor: "#e4e4e7", marginTop: 10, marginBottom: 10 },
  rxBottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 36 },
  rxTime: { fontSize: 16, color: "#111827", fontWeight: "700" },

  rxTakeBtn: {
    height: 36, minWidth: 96, paddingHorizontal: 16,
    backgroundColor: "#0a84ff", borderRadius: 18,
    alignItems: "center", justifyContent: "center", alignSelf: "center", flexShrink: 0,
  },
  rxTakeBtnDone: { backgroundColor: "#22c55e" },
  rxTakeBtnText: { fontSize: 14, fontWeight: "700", color: "#fff", includeFontPadding: false, textAlignVertical: "center" },
});
