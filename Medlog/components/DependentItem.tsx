import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

type Props = {
  name: string;
  relation?: string;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  showReorder?: boolean;
  rightAccessory?: React.ReactNode;
  style?: ViewStyle;
};

export default function DependentItem({
  name, relation, onMoveUp, onMoveDown, showReorder = true, rightAccessory, style,
}: Props) {
  return (
    <View style={[styles.card, style]}>
      {showReorder ? (
        <View style={styles.left}>
          <Ionicons name="reorder-three-outline" size={22} />
          <View style={styles.arrows}>
            <TouchableOpacity onPress={onMoveUp} style={styles.arrowBtn}>
              <Ionicons name="chevron-up" size={18} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onMoveDown} style={styles.arrowBtn}>
              <Ionicons name="chevron-down" size={18} />
            </TouchableOpacity>
          </View>
        </View>
      ) : <View style={{ width: 30 }} />}

      <View style={styles.center}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        {relation ? <Text style={styles.relation}>{relation}</Text> : null}
      </View>

      <View style={styles.right}>
        {rightAccessory ?? <MaterialCommunityIcons name="account-circle" size={34} color="#6c737f" />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 6 },
  arrows: { marginHorizontal: 4 },
  arrowBtn: { padding: 2 },
  center: { flex: 1, marginHorizontal: 8, alignItems: "flex-end" },
  name: { fontSize: 16, fontWeight: "600", color: "#111827" },
  relation: { fontSize: 12, color: "#6c737f", marginTop: 2 },
  right: { width: 40, alignItems: "center" },
});
