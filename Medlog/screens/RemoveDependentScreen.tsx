import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useDependents } from "../stores/dependents";
import DependentItem from "../components/DependentItem";
import { Ionicons } from "@expo/vector-icons";

export default function RemoveDependentScreen() {
  const router = useRouter();
  const { dependents, removeMany } = useDependents();
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => setSelected(prev => ({ ...prev, [id]: !prev[id] }));
  const selectedIds = useMemo(() => Object.keys(selected).filter(k => selected[k]), [selected]);

  const onDelete = () => {
    if (selectedIds.length === 0) return;
    removeMany(selectedIds);
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.listContainer}>
        {dependents.map(d => (
          <DependentItem
            key={d.id}
            name={d.name || d.email}
            relation={d.relation}
            showReorder={false}
            rightAccessory={
              <TouchableOpacity
                onPress={() => toggle(d.id)}
                style={[styles.checkbox, selected[d.id] && styles.checkboxOn]}
              >
                {selected[d.id] ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
              </TouchableOpacity>
            }
          />
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.btn, styles.cancel]} onPress={() => router.back()}>
          <Text style={styles.cancelTxt}>إلغاء</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.delete, selectedIds.length === 0 && { opacity: 0.5 }]}
          disabled={selectedIds.length === 0}
          onPress={onDelete}
        >
          <Text style={styles.deleteTxt}>حذف التابع</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const BOX = 24;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f3f4f6" },
  listContainer: { padding: 16, paddingBottom: 100 },
  checkbox: {
    width: BOX, height: BOX, borderRadius: 6,
    borderWidth: 1, borderColor: "#cbd5e1",
    alignItems: "center", justifyContent: "center", backgroundColor: "#fff",
  },
  checkboxOn: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  footer: {
    position: "absolute", left: 16, right: 16, bottom: 16,
    flexDirection: "row-reverse", gap: 12,
  },
  btn: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  delete: { backgroundColor: "#ef4444" },
  cancel: { backgroundColor: "#e5e7eb" },
  deleteTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
  cancelTxt: { color: "#111827", fontSize: 15, fontWeight: "600" },
});
