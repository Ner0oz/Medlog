// screens/VitalsScreen.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function VitalsScreen() {
  return (
    <View style={styles.body}>
      <Text style={styles.text}>هنا شاشة المؤشرات الحيوية — نكمل تصميمها لاحقًا 👌</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 16, color: "#333" },
});
