// screens/DependentsScreen.js
import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { scale } from "react-native-size-matters";
import { useDependents } from "../stores/dependents";

const relationText = (r) => (r ? `(${r})` : "");

export default function DependentsScreen() {
  const router = useRouter();
  const { dependents } = useDependents();
  const data = useMemo(() => dependents ?? [], [dependents]);

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.row}>
        {/* أيقونة السحب */}
        <Ionicons name="reorder-three" size={22} color="#6C737F" />
        {/* الاسم + صلة القرابة */}
        <Text style={styles.name} numberOfLines={1}>
          {item.name} {relationText(item.relation)}
        </Text>
        {/* أفاتار */}
        <View style={styles.avatarWrap}>
          {item?.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={18} color="#6C737F" />
            </View>
          )}
        </View>
      </View>
    </View>
  );

  const ListEmpty = () => (
    <View style={{ paddingHorizontal: scale(16), marginTop: scale(8) }}>
      <View style={styles.card}>
        <Text style={styles.emptyText}>لا يوجد تابعون بعد</Text>
      </View>
    </View>
  );

  const Footer = () => (
    <View
      style={{
        paddingHorizontal: scale(16),
        marginTop: scale(8),
        marginBottom: scale(16),
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => router.push("/dependents/add-dependent")}
        style={styles.btnWrapper}
      >
        <LinearGradient
          colors={["#0E74D3", "#1DA1F2"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.btn}
        >
          <Ionicons name="person-add" size={18} color="#fff" />
          <Text style={styles.btnText}>إضافة تابع</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        {/* خلفية الدوائر */}
        <View style={styles.topCircleBig} />
        <View style={styles.topCircleSmall} />
        <View style={styles.bottomCircleBig} />
        <View style={styles.bottomCircleSmall} />

        {/* الهيدر */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backRow}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={18} color="#0A66C2" />
            <Text style={styles.backText}>الرجوع</Text>
          </TouchableOpacity>
        </View>

        {/* سطر "تحديد" (شكل مطابق للصورة) */}
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>تحديد</Text>
          <View style={styles.checkboxBox} />
        </View>

        {/* القائمة + الزر بالفوتر */}
        <FlatList
          data={data}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          ListEmptyComponent={ListEmpty}
          ItemSeparatorComponent={() => <View style={{ height: scale(8) }} />}
          contentContainerStyle={{
            paddingHorizontal: scale(16),
            paddingTop: scale(4),
          }}
          ListFooterComponent={Footer}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F3F7FB" },
  container: { flex: 1 },

  // خلفية الدوائر (مطابقة ستايل شاشة الإضافة)
  topCircleBig: {
    position: "absolute",
    top: -scale(90),
    left: -scale(140),
    width: scale(240),
    height: scale(240),
    borderRadius: scale(120),
    backgroundColor: "#007AC2",
  },
  topCircleSmall: {
    position: "absolute",
    top: -scale(120),
    left: scale(20),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  bottomCircleBig: {
    position: "absolute",
    right: -scale(20),
    bottom: -scale(60),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: "absolute",
    right: -scale(90),
    bottom: -scale(10),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: "#007AC2",
  },

  header: {
    paddingTop: scale(6),
    paddingHorizontal: scale(16),
    paddingBottom: scale(4),
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  backRow: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
  backText: { color: "#0A66C2", fontSize: 15, fontWeight: "700" },

  subHeader: {
    marginTop: scale(4),
    paddingHorizontal: scale(16),
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  subHeaderText: { color: "#111827", fontSize: 13, fontWeight: "600" },
  checkboxBox: {
    width: scale(16),
    height: scale(16),
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#C7D3DF",
    backgroundColor: "#fff",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: scale(10),
    paddingHorizontal: scale(12),
    borderWidth: 1,
    borderColor: "#E6EDF2",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  name: {
    flex: 1,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  avatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E6EDF2",
    backgroundColor: "#fff",
  },
  avatar: { width: "100%", height: "100%" },
  avatarPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F7FB",
  },

  // زر إضافة تابع (كفوتر)
  btnWrapper: { alignItems: "center" },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    height: scale(48),
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  emptyText: {
    textAlign: "center",
    color: "#6C737F",
    fontSize: 13,
  },
});
