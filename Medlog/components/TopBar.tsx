//components/TopBar.tsx
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { scale } from "react-native-size-matters";

type Props = {
  title: string;
  onBack?: () => void; // لو مرّرت دالة، يظهر السهم ويرجع لها
};

export default function TopBar({ title, onBack }: Props) {
  return (
    <View style={styles.topBar}>
      {/* الخلفيات الدائرية */}
      <View style={styles.topCircleBig} />
      {/* <View style={styles.topCircleSmall} /> */}

      {/* يسار: زر رجوع (اختياري) */}
      <View style={styles.sideBox}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* العنوان بالنص */}
      <Text style={styles.title} numberOfLines={1}>{title}</Text>

      {/* يمين: بلِيسهولدر بنفس العرض عشان التوسيط يكون دقيق */}
      <View style={styles.sideBox} />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: scale(80),
    backgroundColor: "#007bc287",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    paddingHorizontal: scale(12),
  },
  topCircleBig: {
    position: "absolute",
    top: -150,
    left: -100,
    width: 260,
    height: 280,
    borderRadius: 120,
    backgroundColor: "#007AC2",
  },
  topCircleSmall: {
    position: "absolute",
    top: -120,
    left: 20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#007bc287",
    opacity: 0.9,
  },
  title: {
    position: "absolute",
    top: scale(50),
    fontSize: scale(18),
    fontWeight: "bold",
    color: "#fff",
  },
  sideBox: {
    position: "absolute",
    top: scale(46),
    left: scale(12),
    width: scale(44),
    height: scale(44),
  },
  backBtn: {
    width: scale(44),
    height: scale(30),
    alignItems: "center",
    justifyContent: "center",
  },
});
