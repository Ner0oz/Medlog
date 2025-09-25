import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

type Props = {
  name: string;
  relation?: string;
  onMoveUp?: () => void;     // أبقيناها لو حبيت ترفع/تنزل بالأزرار لاحقًا
  onMoveDown?: () => void;
  onPress?: () => void;
  showReorder?: boolean;     // يظهر رمز ≡
  rightAvatar?: React.ReactNode; // لو تبغى صورة مستقبلًا
  style?: ViewStyle;
};

export default function DependentItem({
  name,
  relation,
  onPress,
  showReorder = true,
  rightAvatar,
  style,
}: Props) {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[styles.card, style]}>
      {/* يسار: ≡ */}
      <View style={styles.left}>
        {showReorder ? <Text style={styles.reorder}>≡</Text> : <View style={{ width: 16 }} />}
      </View>

      {/* الوسط: الاسم */}
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>
          {name}
        </Text>
        {!!relation && <Text style={styles.sub}>{relation}</Text>}
      </View>

      {/* يمين: أفاتار أيقونة */}
      <View style={styles.right}>
        {rightAvatar ?? (
          <MaterialCommunityIcons name="account-circle" size={36} color="#8CA3B0" />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  left: { width: 30, alignItems: "center", justifyContent: "center" },
  reorder: { fontSize: 18, color: "#69737E" },
  center: { flex: 1, alignItems: "flex-end" },
  title: { fontSize: 15, fontWeight: "600", color: "#1F2937" },
  sub: { fontSize: 12, color: "#6C737F", marginTop: 2 },
  right: { width: 44, alignItems: "center", justifyContent: "center" },
});
