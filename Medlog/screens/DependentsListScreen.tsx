import React, { memo, useMemo, useState, useEffect, useCallback } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
import { useDependents } from "../contexts/DependentsContext";
import TopBar from "../components/TopBar";
import {
  fetchDependents,
  deleteDependents,
  CANON_TO_REL,
  DependentRow,
} from "../services/dependents";
import { setDependentsCache } from "../services/dependentsCache";
import { emit } from "../services/events";

const colors = {
  bg: "#F3F4F6",
  text: "#0F2644",
  primary: "#007AC2",
  border: "#E6EDF5",
};
const radius = { xl: 16 };

const FALLBACK_AVATAR =
  "https://i.pinimg.com/736x/63/6e/19/636e192a59f3c62f718ea4ae5e9afff4.jpg";

type CardProps = {
  title: string;
  avatar?: string;
  selected?: boolean;
  showCheck?: boolean;
  onPress?: () => void;
  leftHandle?: React.ReactNode;
};

const DependentCard = memo(function DependentCard({
  title, avatar, selected, showCheck, onPress, leftHandle,
}: CardProps) {
  return (
    <Pressable onPress={onPress} style={[styles.card, selected && styles.cardSelected]}>
      <View style={styles.row}>
        <Image source={{ uri: avatar || FALLBACK_AVATAR }} style={[styles.avatar, selected && styles.avatarSelected]} />
        <Text numberOfLines={1} style={styles.name}>{title}</Text>
        <View style={{ flex: 1 }} />
        <View style={styles.leftGroup}>
          {showCheck && selected ? (
            <Ionicons name="checkmark-circle" size={20} color="#ef4444" />
          ) : (
            <Text style={styles.chevron}>‹</Text>
          )}
          <View style={{ width: 8 }} />
          {leftHandle}
        </View>
      </View>
    </Pressable>
  );
});

export default function DependentsListScreen() {
  const router = useRouter();
  const { list, setList, toggleSelect } = useDependents();
  const [deleteMode, setDeleteMode] = useState(false);

  // Load from backend
  const refresh = useCallback(async () => {
    try {
      const rows: DependentRow[] = await fetchDependents();
      const mapped = rows.map((r) => ({
        id: r.id,
        name: r.name,
        relation: CANON_TO_REL[r.relation], // Arabic label
        avatar: r.avatar ?? undefined,
        selected: false,
        priority: r.priority ?? 0,
      }));
      setList(mapped);
    } catch (err) {
      console.error(err);
      Alert.alert("خطأ", "تعذر تحميل قائمة التابعين.");
    }
  }, [setList]);

  useEffect(() => { refresh(); }, [refresh]);

  const data = useMemo(
    () => list.map(x => ({ ...x, avatar: (x as any).avatar || FALLBACK_AVATAR })),
    [list]
  );
  const selectedCount = useMemo(() => list.filter(x => x.selected).length, [list]);

  const handleDragEnd = ({ data: newOrder }: { data: typeof list }) => {
    // local reorder only (if you want to persist priority, add a PATCH endpoint later)
    setList(newOrder.map((item, i) => ({ ...item, priority: i + 1 })));
  };

const askDelete = () => {
  const ids = list.filter(x => x.selected).map(x => x.id);
  if (!ids.length) return Alert.alert("تنبيه", "الرجاء تحديد تابع/تابعين للحذف.");
  Alert.alert("تأكيد الحذف", `سيتم حذف ${ids.length} عنصرًا، هل تريد المتابعة؟`, [
    { text: "إلغاء", style: "cancel" },
    {
      text: "تأكيد",
      style: "destructive",
      onPress: async () => {
        try {
          await deleteDependents(ids);
          // Pull fresh list from API, update screen AND cache
          const rows = await fetchDependents();
          setDependentsCache(rows);
          const mapped = rows.map((r) => ({
            id: r.id,
            name: r.name,
            relation: CANON_TO_REL[r.relation],
            avatar: r.avatar ?? undefined,
            selected: false,
            priority: r.priority ?? 0,
          }));
          setList(mapped);

          // Tell other screens something changed
          emit('dependents:changed', { deleted: ids });

          setDeleteMode(false);
        } catch (err) {
          console.error(err);
          Alert.alert("خطأ", "تعذر حذف التابعين.");
        }
      }
    },
  ]);
};

  const renderItem = ({ item, drag }: RenderItemParams<(typeof list)[number]>) => {
    const handle = !deleteMode ? (
      <Pressable onLongPress={drag} hitSlop={10} style={styles.handleBtn}>
        <Text style={styles.handleIcon}>≡</Text>
      </Pressable>
    ) : null;
    return (
      <DependentCard
        title={`${item.name} (${item.relation})`}
        avatar={(item as any).avatar}
        selected={!!item.selected}
        showCheck={deleteMode}
        onPress={deleteMode ? () => toggleSelect(item.id) : undefined}
        leftHandle={handle}
      />
    );
  };

  return (
    <View style={styles.safe}>
      <TopBar title="قائمة التابعين" onBack={() => (router.canGoBack() ? router.back() : null)} />

      <View style={styles.toolbarRow}>
        <Pressable
          onPress={() => setDeleteMode(v => !v)}
          style={[styles.deletePill, deleteMode && styles.deletePillOn]}
        >
          <Ionicons
            name={deleteMode ? "trash" : "trash-outline"}
            size={16}
            color={deleteMode ? "#fff" : colors.text}
          />
          <Text style={[styles.deleteText, deleteMode && { color: "#fff" }]}>حذف</Text>
        </Pressable>
      </View>

      {deleteMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectedLabel}>{selectedCount} :المحدّد</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={() => setList(list.map(d => ({ ...d, selected: false })))}
              style={styles.ghostBtn}
            >
              <Text style={styles.ghostTxt}>مسح التحديد</Text>
            </Pressable>
            <Pressable
              onPress={() => setList(list.map(d => ({ ...d, selected: true })))}
              style={styles.toolbarBtn}
            >
              <Text style={styles.toolbarTxt}>اختيار الكل</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Text style={styles.hint}>اضغط مطولاً على ≡ لإعادة ترتيب الأولوية.</Text>

      <DraggableFlatList
        keyExtractor={(it) => it.id}
        data={data}
        onDragEnd={handleDragEnd}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          <Pressable onPress={() => router.push("/dependents/add")} style={styles.addTile}>
            <View style={{ flexDirection: "row-reverse", alignItems: "center" }}>
              <Image source={{ uri: "https://img.icons8.com/ios-glyphs/30/add-user-male.png" }} style={styles.addIcon} />
              <Text style={[styles.addText, { marginRight: 8 }]}>إضافة تابع</Text>
            </View>
          </Pressable>
        }
      />

      {deleteMode && selectedCount > 0 && (
        <View style={styles.bottomDeleteBar}>
          <Pressable onPress={askDelete} style={styles.bottomDeleteBtn}>
            <Text style={styles.bottomDeleteTxt}>متابعة الحذف ({selectedCount})</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },

  toolbarRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 10,
  },

  deletePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    gap: 8,
  },
  deletePillOn: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  deleteText: { fontSize: 14, fontWeight: "600", color: colors.text },

  selectionBar: {
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#F6FBFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EAF2FA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedLabel: { color: colors.text, opacity: 0.8, fontSize: 14, fontWeight: "600" },

  hint: { textAlign: "center", color: colors.text, opacity: 0.7, fontSize: 10, marginBottom: 6, marginTop: 6 },

  listContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },

  card: {
    backgroundColor: "#fff",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  cardSelected: { borderColor: "#ef4444", borderWidth: 2, backgroundColor: "rgba(239,68,68,0.08)" },
  row: { flexDirection: "row-reverse", alignItems: "center" },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#EEE", marginLeft: 8 },
  avatarSelected: { borderColor: "#fecaca" },
  name: { fontSize: 18, fontWeight: "700", color: colors.text, textAlign: "right", flexShrink: 1 },
  leftGroup: { flexDirection: "row", alignItems: "center" },
  chevron: { fontSize: 20, color: colors.primary, fontWeight: "700", lineHeight: 20, marginTop: -1 },

  handleBtn: {
    width: 36,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E6EDF5",
    backgroundColor: "#F5F7FB",
    alignItems: "center",
    justifyContent: "center",
  },
  handleIcon: { fontSize: 18, color: "#8C95A8", fontWeight: "700", lineHeight: 18 },

  addTile: {
    marginTop: 8,
    marginBottom: 24,
    minHeight: 64,
    backgroundColor: "#fff",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  addText: { fontSize: 18, fontWeight: "700", color: colors.text },
  addIcon: { width: 22, height: 22, tintColor: colors.text },

  bottomDeleteBar: { position: "absolute", left: 0, right: 0, bottom: 16, paddingHorizontal: 16 },
  bottomDeleteBtn: { backgroundColor: "#ef4444", paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  bottomDeleteTxt: { color: "#fff", fontSize: 16, fontWeight: "800" },

  ghostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6EDF5",
    backgroundColor: "#fff",
  },
  ghostTxt: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F2644",
  },
  toolbarBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#007AC2",
  },
  toolbarTxt: {
    fontSize: 14,
    fontWeight: "800",
    color: "#fff",
  },
});
