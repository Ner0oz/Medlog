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

export default function Homescreen() {
  // Load initial language once (device default)
  const [lang] = useState<"en" | "ar">(getInitialLang());

  // Apply it to i18n on mount
  useEffect(() => {
    setLocale(lang);
  }, [lang]);

  const isRTL = lang === "ar";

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
        title: "Vitamin B",
        subtitle: "Tablets (50 mg)",
        icon: PILL,
        time: lang === "ar" ? "٨:٠٠ صباحًا" : "8:00 AM",
      },
      {
        id: "2",
        title: "Sorolin",
        subtitle: "Syrup (10 ml)",
        icon: SYRUP,
        time: lang === "ar" ? "٩:٣٠ صباحًا" : "9:30 AM",
      },
      {
        id: "3",
        title: "Deklofenac",
        subtitle: "Needle (75 mg/3 ml)",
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

  const handleTaken = (item: Reminder) => {
    console.log("Marked as taken:", item.title);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {Platform.OS === "android" ? (
          <View style={{ height: StatusBar.currentHeight }} />
        ) : null}

        {/* Header */}
        <ImageBackground
          source={HEADER}
          style={styles.headerBg}
          imageStyle={styles.headerBgImage}
        >
          <View
            style={[styles.headerContent, { flexDirection: isRTL ? "row-reverse" : "row" }]}
          >
            <Image source={AVATAR} style={styles.profileImage} />
            <View style={{ marginStart: isRTL ? 0 : 10, marginEnd: isRTL ? 10 : 0 }}>
              <Text style={styles.welcomeText}>
                {t("welcome_name", { name: "Hasan" })}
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
                <View
                  style={[
                    styles.familyAvatarWrap,
                    index === 2 && styles.familyAvatarActive,
                  ]}
                >
                  <Image source={item.img} style={styles.familyAvatar} />
                </View>
                <Text style={styles.familyName} numberOfLines={1}>
                  {t(item.nameKey)}
                </Text>
              </View>
            )}
          />
        </View>

        {/* Today’s Reminders */}
        <View
          style={[
            styles.sectionHeader,
            { alignItems: isRTL ? "flex-end" : "flex-start" },
          ]}
        >
          <Text style={styles.sectionTitle}>{t("todays_reminders")}</Text>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {reminders.map((r) => (
            <View
              key={r.id}
              style={[
                styles.card,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View
                style={[
                  styles.cardLeft,
                  {
                    marginStart: isRTL ? 12 : 6,
                    marginEnd: isRTL ? 6 : 12,
                  },
                ]}
              >
                <Image source={r.icon} style={styles.medicineIcon} />
              </View>

              <View style={styles.cardMiddle}>
                <Text style={styles.medTitle}>{r.title}</Text>
                <Text style={styles.medSubtitle}>{r.subtitle}</Text>
                <Text style={styles.medTime}>{r.time}</Text>
              </View>

              <View
                style={[
                  styles.cardRight,
                  {
                    marginStart: isRTL ? 6 : 12,
                    marginEnd: isRTL ? 12 : 6,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.takeBtn}
                  onPress={() => handleTaken(r)}
                >
                  <Text style={styles.takeBtnText}>{t("taken")}</Text>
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
  headerContent: {
    alignItems: "center",
    padding: 16,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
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

  // Reminder card
  card: {
    backgroundColor: "#fff",
    borderRadius: CARD_RADIUS,
    padding: 12,
    marginTop: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    alignItems: "center",
  },
  cardLeft: {},
  medicineIcon: { width: 44, height: 44, borderRadius: 10 },
  cardMiddle: { flex: 1, paddingHorizontal: 8 },
  medTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  medSubtitle: { fontSize: 12, color: "#6b7280", marginTop: 2, marginBottom: 8 },
  medTime: { fontSize: 13, color: "#111827" },
  cardRight: {},

  takeBtn: {
    backgroundColor: "#0a84ff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  takeBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
