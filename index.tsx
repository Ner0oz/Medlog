// app/index.tsx
// ============================
// شاشة إدارة التابعين (القائمة الرئيسية)
// - عرض قائمة التابعين مع السحب لإعادة الترتيب
// - وضع حذف يسمح بتحديد عناصر ثم حذفها
// - بطاقة "إضافة تابع" أسفل القائمة مع أيقونة على اليمين
// ============================

import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import React, { memo, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";

import { colors, radius } from "../src/theme";
import type { Dependent } from "./_layout";
import { useDependents } from "./_layout";

/** صورة افتراضية لأي تابع ليس لديه صورة شخصية */
const FALLBACK_AVATAR =
  "https://i.pinimg.com/736x/63/6e/19/636e192a59f3c62f718ea4ae5e9afff4.jpg";

/* =========================================================
   بطاقة عنصر تابع واحد (الاسم + الصورة + السهم/علامة ✓ + مقبض السحب)
   تستخدم داخل DraggableFlatList
========================================================= */
type ItemProps = {
  title: string;              // النص المعروض (الاسم + القرابة)
  avatar?: string;            // رابط الصورة (اختياري)
  selected?: boolean;         // هل العنصر محدد (في وضع الحذف)
  showCheck?: boolean;        // في وضع الحذف نعرض ✓ بدل السهم
  onPress?: () => void;       // حدث الضغط على البطاقة (يستخدم لتبديل التحديد في وضع الحذف)
  leftHandle?: React.ReactNode; // عنصر مقبض السحب يُمرّره الأب
};

const DependentItem = memo(function DependentItem({
  title,
  avatar,
  selected = false,
  showCheck = false,
  onPress,
  leftHandle,
}: ItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[itemStyles.card, selected && itemStyles.cardSelected]} // إبراز البطاقة عند التحديد
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View style={itemStyles.row}>
        {/* الصورة على اليمين (بسبب RTL استخدمنا row-reverse) */}
        <Image
          source={{ uri: avatar || FALLBACK_AVATAR }}
          style={[itemStyles.avatar, selected && itemStyles.avatarSelected]}
        />

        {/* الاسم ملاصق للصورة */}
        <Text numberOfLines={1} style={itemStyles.name}>
          {title}
        </Text>

        {/* فاصل لدفع عناصر اليسار (السهم/✓ + المقبض) للجهة اليسرى */}
        <View style={{ flex: 1 }} />

        {/* يسار البطاقة: سهم أو علامة ✓ + مقبض السحب */}
        <View style={itemStyles.leftGroup}>
          {/* إذا كنا في وضع الحذف والعنصر محدد نعرض ✓، غير ذلك نعرض سهم رجوع لليسار */}
          {showCheck && selected ? (
            <Ionicons name="checkmark-circle" size={20} color="#ef4444" />
          ) : (
            <Text style={itemStyles.chevron}>‹</Text>
          )}
          {/* مسافة صغيرة بين الأيقونة والمقبض */}
          <View style={{ width: 8 }} />
          {/* مقبض السحب يأتي من الأب (قد يكون null في وضع الحذف) */}
          {leftHandle}
        </View>
      </View>
    </Pressable>
  );
});

/* أنماط البطاقة الفردية */
const itemStyles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  cardSelected: {
    borderColor: "#ef4444",
    borderWidth: 2,
    backgroundColor: "rgba(239,68,68,0.08)", // خلفية وردية خفيفة عند التحديد
  },
  row: {
    flexDirection: "row-reverse", // RTL: الصورة يمين واليسار للسهم/المقبض
    alignItems: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#EEE",
    marginLeft: 8, // مسافة بين الصورة والاسم
  },
  avatarSelected: {
    borderColor: "#fecaca", // لمسة وردية عند التحديد
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    textAlign: "right",
    flexShrink: 1, // لا يكسر تخطيط السطر
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
  },
  chevron: {
    fontSize: 20,
    color: colors.primary,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: -1,
  },
});

/* =========================================================
   شاشة التابعين: تعرض القائمة + شريط علوي + أدوات الحذف + زر إضافة
========================================================= */
export default function DependentsScreen() {
  const router = useRouter();
  // المزود العام للقائمة وإجراءاتها من _layout
  const { list, setList, toggleSelect, removeMany } = useDependents();

  // حالة وضع الحذف (عند التفعيل يمكن تحديد عناصر)
  const [deleteMode, setDeleteMode] = useState(false);

  // تجهيز البيانات للعرض وإعطاء صورة بديلة لمن ليس لديه صورة
  const listData = useMemo(
    () =>
      list.map((x) => ({
        ...x,
        avatar: (x as any).avatar || (x as any).avatar2 || FALLBACK_AVATAR,
      })),
    [list]
  );

  // عدد العناصر المحددة (في وضع الحذف)
  const selectedCount = useMemo(
    () => list.filter((x) => x.selected).length,
    [list]
  );

  /** عند انتهاء السحب: نحفظ أولوية العناصر حسب الترتيب الجديد */
  const handleDragEnd = ({ data: newOrder }: { data: Dependent[] }) => {
    setList(
      newOrder.map((item, index) => ({
        ...item,
        priority: index + 1, // 1..n
      }))
    );
  };

  /** تلميح لمس المقبض (غير مستخدم حالياً ولكن محفوظ للتوسعة) */
  const showReorderHint = () => {};

  /** تأكيد حذف العناصر المحددة */
  const askDelete = () => {
    const ids = list.filter((x) => x.selected).map((x) => x.id);
    if (!ids.length) {
      Alert.alert("تنبيه", "الرجاء تحديد تابع/تابعين للحذف.");
      return;
    }
    Alert.alert("تأكيد الحذف", `سيتم حذف ${ids.length} عناصر، هل تريد المتابعة؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "تأكيد",
        style: "destructive",
        onPress: () => {
          removeMany(ids);     // حذف فعلي من السياق
          setDeleteMode(false); // الخروج من وضع الحذف
        },
      },
    ]);
  };

  /** تحديد جميع العناصر */
  const selectAll = () => setList(list.map((d) => ({ ...d, selected: true })));

  /** إلغاء تحديد الجميع */
  const clearSelection = () => setList(list.map((d) => ({ ...d, selected: false })));

  /** دالّة رسم عنصر واحد للقائمة */
  const renderItem = ({ item, drag }: RenderItemParams<Dependent>) => {
    // مقبض السحب (يختفي في وضع الحذف)
    const handle =
      !deleteMode ? (
        <Pressable
          onLongPress={drag}
          onPressIn={showReorderHint}
          hitSlop={10}
          style={styles.handleBtn}
        >
          <Text style={styles.handleIcon}>≡</Text>
        </Pressable>
      ) : null;

    return (
      <DependentItem
        title={`${item.name} (${item.relation})`}
        avatar={(item as any).avatar}
        selected={!!item.selected}
        showCheck={deleteMode}                       // عند الحذف نعرض ✓ للعناصر المحددة
        onPress={deleteMode ? () => toggleSelect(item.id) : undefined} // تبديل التحديد
        leftHandle={handle}
      />
    );
  };

  return (
    <View style={styles.screen}>
      {/* ————— الشريط العلوي: رجوع يمين + زر تفعيل الحذف يسار ————— */}
      <View style={styles.topBarSpacer} />
      <View style={styles.topBar}>
        <View style={styles.topRow}>
          {/* زر الرجوع (على اليمين لواجهة RTL) */}
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : null)}
            hitSlop={10}
          >
            <View style={styles.backRow}>
              <Text style={styles.backText}>الرجوع</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </View>
          </Pressable>

          {/* زر تفعيل/إلغاء وضع الحذف */}
          <Pressable
            onPress={() => setDeleteMode((v) => !v)}
            style={[styles.deletePill, deleteMode && styles.deletePillOn]}
          >
            <Ionicons
              name={deleteMode ? "trash" : "trash-outline"}
              size={16}
              color={deleteMode ? "#fff" : colors.text}
            />
            <Text style={[styles.deleteText, deleteMode && { color: "#fff" }]}>
              حذف
            </Text>
          </Pressable>
        </View>

        {/* شريط أدوات الحذف: يظهر فقط عند تفعيل وضع الحذف */}
        {deleteMode && (
          <View style={styles.selectionToolbar}>
            <Text style={styles.selectedLabel}>{selectedCount} :المحدّد</Text>

            {/* أزرار مساعدة: مسح التحديد / اختيار الكل */}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable onPress={clearSelection} style={styles.toolbarBtnGhost}>
                <Text style={styles.toolbarBtnGhostTxt}>مسح التحديد</Text>
              </Pressable>
              <Pressable onPress={selectAll} style={styles.toolbarBtn}>
                <Text style={styles.toolbarBtnTxt}>اختيار الكل</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* تلميح للاستخدام (سحب لإعادة الترتيب) */}
      <Text style={styles.hint}>
        للتعديل على الأولوية: اضغط مطولاً على أيقونة السحب (≡) ثم اسحب العنصر للأعلى أو للأسفل.
      </Text>

      {/* ————— القائمة القابلة للسحب ————— */}
      <DraggableFlatList
        keyExtractor={(item) => item.id}
        data={listData}
        onDragEnd={handleDragEnd}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        // عنصر تذييل القائمة: بطاقة "إضافة تابع"
        ListFooterComponent={
          <Pressable onPress={() => router.push("/add")} style={styles.addTile}>
            {/* RTL: الأيقونة في أقصى اليمين ثم النص */}
            <View style={{ flexDirection: "row-reverse", alignItems: "center" }}>
              {/* صورة تدل على إضافة تابع (يمكن استبدالها بصورة محلية إذا رغبت) */}
              <Image
                source={{
                  uri: "https://img.icons8.com/ios-glyphs/30/add-user-male.png",
                }}
                style={styles.addIcon}
              />
              <Text style={[styles.addText, { marginRight: 8 }]}>إضافة تابع</Text>
            </View>
          </Pressable>
        }
      />

      {/* زر متابعة الحذف أسفل الشاشة (يظهر فقط عند وجود عناصر محددة) */}
      {deleteMode && selectedCount > 0 && (
        <View style={styles.bottomDeleteBar}>
          <Pressable onPress={askDelete} style={styles.bottomDeleteBtn}>
            <Text style={styles.bottomDeleteTxt}>
              متابعة الحذف ({selectedCount})
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* =========================================================
   أنماط الشاشة العامة
========================================================= */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg, // لون خلفية عام من الثيم
  },

  /* الشريط العلوي */
  topBarSpacer: { height: 2 }, // مسافة صغيرة أعلى الشريط
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 80,
    paddingBottom: 6,
  },
  topRow: {
    flexDirection: "row-reverse", // RTL: عناصر الشريط من اليمين إلى اليسار
    alignItems: "center",
    justifyContent: "space-between",
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
    marginLeft: 6,
  },

  /* زر الحذف العلوي (كبسولة) */
  deletePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  deletePillOn: {
    backgroundColor: "#ef4444",
    borderColor: "#ef4444",
  },
  deleteText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  badge: {
    marginStart: 6,
    backgroundColor: "#fff",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeTxt: {
    color: "#ef4444",
    fontSize: 12,
    fontWeight: "700",
  },

  /* شريط أدوات الحذف */
  selectionToolbar: {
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
  selectedLabel: {
    color: colors.text,
    opacity: 0.8,
    fontSize: 14,
    fontWeight: "600",
  },
  toolbarBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  toolbarBtnTxt: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
  },
  toolbarBtnGhost: {
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  toolbarBtnGhostTxt: {
    color: "#b91c1c",
    fontWeight: "700",
    fontSize: 14,
  },

  /* تلميح أعلى القائمة */
  hint: {
    textAlign: "center",
    color: colors.text,
    opacity: 0.7,
    fontSize: 10,
    marginBottom: 6,
  },

  /* تباعد محتوى القائمة */
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },

  /* مقبض السحب (زر صغير على اليسار) */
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
  handleIcon: {
    fontSize: 18,
    color: "#8C95A8",
    fontWeight: "700",
    lineHeight: 18,
  },

  /* بطاقة "إضافة تابع" أسفل القائمة */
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
  addText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  addIcon: {
    width: 22,
    height: 22,
    tintColor: colors.text, // توحيد لون الأيقونة مع النص
  },

  /* زر متابعة الحذف المثبّت أسفل الشاشة */
  bottomDeleteBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 16,
    paddingHorizontal: 16,
  },
  bottomDeleteBtn: {
    backgroundColor: "#ef4444",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  bottomDeleteTxt: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
});
