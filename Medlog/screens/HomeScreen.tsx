// app/screens/HomeScreen.tsx
import React, { useMemo, useState, useEffect } from "react";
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
} from "react-native";
import { getInitialLang, setLocale, t } from "../i18n";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../contexts/UserContext";
import { bootstrapAuthHeader } from "../services/auth";
import { getProfile } from "../services/profile";
import { cacheAvatarFromApi, getLocalAvatarUri } from '../services/avatarCache';
import { getSelfSubject } from '../services/subjects';

// 🖼️ Assets
const AVATAR = require("../assets/images/avatar.png");
const HEADER = require("../assets/images/header-jeddah.jpg");
const PILL = require("../assets/images/pill.png");
const SYRUP = require("../assets/images/syrup.png");
const NEEDLE = require("../assets/images/needle.png");

type Reminder = {
  id: string;
  title: string;
  subtitle: string;
  icon: any;
  time: string;
};

type Member = {
  id: string;
  nameKey: "my_account" | "my_son" | "my_daughter" | "grandfather" | "uncle";
  img: any;
};

export default function HomeScreen() {
  const router = useRouter();
  const { user, setUser } = useUser() as { user: any; setUser: (u: any) => void };
  const [selfAvatarUri, setSelfAvatarUri] = useState<string | null>(null);


  const [lang] = useState<"en" | "ar">(getInitialLang());
  useEffect(() => {
    setLocale(lang);
  }, [lang]);

  // ensure token+profile available on first mount
  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem("auth_token");
      if (!token) {
        router.replace("./login");
        return;
      }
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

  useEffect(() => {
  (async () => {
    try {
      const self = await getSelfSubject(); // { id }
      if (!self?.id) return;
      // prefer local, otherwise fetch once
      let uri = await getLocalAvatarUri(self.id);
      if (!uri) uri = await cacheAvatarFromApi(self.id);
      setSelfAvatarUri(uri);
    } catch (e) {
      // ignore
    }
  })();
}, []);


  const isRTL = lang === "ar";
  const [takenIds, setTakenIds] = useState<string[]>([]);

  const familyMembers: Member[] = useMemo(
    () => [
      { id: "self", nameKey: "my_account", img: AVATAR },
      { id: "son", nameKey: "my_son", img: AVATAR },
      { id: "daughter", nameKey: "my_daughter", img: AVATAR },
      { id: "grandpa", nameKey: "grandfather", img: AVATAR },
      { id: "uncle", nameKey: "uncle", img: AVATAR },
    ],
    []
  );

  const reminders: Reminder[] = useMemo(
    () => [
      {
        id: "1",
        title: lang === "ar" ? "فيتامين ب" : "Vitamin B",
        subtitle: lang === "ar" ? "أقراص (50 مجم)" : "Tablets (50 mg)",
        icon: PILL,
        time: lang === "ar" ? "٨:٠٠ صباحًا" : "8:00 AM",
      },
      {
        id: "2",
        title: "Sorolin",
        subtitle: lang === "ar" ? "شراب (10 مل)" : "Syrup (10 ml)",
        icon: SYRUP,
        time: lang === "ar" ? "٩:٣٠ صباحًا" : "9:30 AM",
      },
      {
        id: "3",
        title: "Deklofenac",
        subtitle: lang === "ar" ? "إبرة (75 مجم/3 مل)" : "Needle (75 mg/3 ml)",
        icon: NEEDLE,
        time: lang === "ar" ? "١٠:٠٠ صباحًا" : "10:00 AM",
      },
    ],
    [lang]
  );

  const formattedDate = useMemo(() => {
    const locale = lang === "ar" ? "ar-SA" : "en-US";
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  }, [lang]);

  const displayName = useMemo(() => {
    const first = user?.firstName;
    if (first) return [first];
    return lang === "ar" ? "ضيف" : "Guest";
  }, [user, lang]);

  const handleTaken = (item: Reminder) => {
    setTakenIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    console.log("Marked as taken:", item.title);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {Platform.OS === "android" ? <View style={{ height: StatusBar.currentHeight }} /> : null}

        {/* Header */}
        <ImageBackground source={HEADER} style={styles.headerBg} imageStyle={styles.headerBgImage}>
          <View style={styles.headerOverlay} />
          <View
            style={[
              styles.headerContent,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Image
  source={selfAvatarUri ? { uri: selfAvatarUri } : AVATAR}
  style={styles.profileImage}
/>
            <View style={{ marginStart: isRTL ? 0 : 10, marginEnd: isRTL ? 10 : 0 }}>
              <Text style={styles.welcomeText}>
                {t("welcome_name", { name: displayName })}
              </Text>
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>
          </View>
        </ImageBackground>

        {/* Family Carousel */}
        <View style={styles.familyStrip}>
          <FlatList
            data={familyMembers}
            keyExtractor={(i) => i.id}
            horizontal
            inverted={isRTL}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            ItemSeparatorComponent={() => <View style={{ width: 14 }} />}
            renderItem={({ item, index }) => (
              <View style={styles.familyItem}>
                <View style={[styles.familyAvatarWrap, index === 0 && styles.familyAvatarActive]}>
                  <Image source={item.img} style={styles.familyAvatar} />
                </View>
                <Text style={styles.familyName} numberOfLines={1}>
                  {t(item.nameKey)}
                </Text>
              </View>
            )}
          />
        </View>

        {/* Title */}
        <View style={[styles.sectionHeader, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
          <Text style={styles.sectionTitle}>{t("todays_reminders")}</Text>
        </View>

        {/* Cards */}
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 24,
            alignItems: "center",
          }}
          showsVerticalScrollIndicator={false}
        >
          {reminders.map((r, idx) => (
            <View key={r.id} style={[styles.rxCard, { marginTop: idx === 0 ? 0 : 16 }]}>
              {/* Top row: icon + texts */}
              <View style={styles.rxTopRow}>
                <View style={styles.rxIconWrap}>
                  <Image source={r.icon} style={styles.rxIcon} />
                </View>

                <View style={[styles.rxTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                  <Text style={styles.rxTitle} numberOfLines={1}>
                    {r.title}
                  </Text>
                  <Text style={styles.rxSubtitle} numberOfLines={1}>
                    {r.subtitle}
                  </Text>
                </View>
              </View>

              {/* Divider */}
              <View style={styles.rxDivider} />

              {/* Bottom row: time + button */}
              <View style={styles.rxBottomRow}>
                <Text style={styles.rxTime}>{r.time}</Text>

                <TouchableOpacity
                  style={[
                    styles.rxTakeBtn,
                    takenIds?.includes?.(r.id) && styles.rxTakeBtnDone,
                  ]}
                  onPress={() => handleTaken(r)}
                  disabled={takenIds?.includes?.(r.id)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text style={styles.rxTakeBtnText} numberOfLines={1} allowFontScaling={false}>
                    {takenIds?.includes?.(r.id)
                      ? (lang === "ar" ? "✓ تم الأخذ" : "✓ Taken")
                      : t("taken")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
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
  profileImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#fff",
  },
  welcomeText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  dateText: { color: "#f1f1f1", fontSize: 13, marginTop: 4, opacity: 0.9 },

  // Family Carousel
  familyStrip: { backgroundColor: "#fff", paddingVertical: 12 },
  familyItem: { width: 66, alignItems: "center" },
  familyAvatarWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    padding: 2,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  familyAvatarActive: { borderColor: "#007AFF", backgroundColor: "#e9f2ff" },
  familyAvatar: { width: 46, height: 46, borderRadius: 23 },
  familyName: { marginTop: 6, fontSize: 12, color: "#333" },

  // Section header
  sectionHeader: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#1f2937" },

  // ===== Card exact spec (327×148) =====
  rxCard: {
    width: 327,
    height: 148,
    backgroundColor: "#fff",
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
  },

  // Top row: icon + texts
  rxTopRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  rxIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  rxIcon: { width: 72, height: 72, borderRadius: 12, resizeMode: "cover" },
  rxTexts: { flex: 1 },
  rxTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  rxSubtitle: { fontSize: 12, color: "#0a84ff", marginTop: 6 },

  // Divider
  rxDivider: { height: 1, backgroundColor: "#e4e4e7", marginTop: 10, marginBottom: 10 },

  // Bottom row: time + button
  rxBottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 36 },
  rxTime: { fontSize: 16, color: "#111827", fontWeight: "700" },

  rxTakeBtn: {
    height: 36,
    minWidth: 96,
    paddingHorizontal: 16,
    backgroundColor: "#0a84ff",
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    flexShrink: 0,
  },
  rxTakeBtnDone: { backgroundColor: "#22c55e" },
  rxTakeBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    includeFontPadding: false,
    textAlignVertical: "center",
  },
});
