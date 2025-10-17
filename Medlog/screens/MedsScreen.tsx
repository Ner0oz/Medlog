// screens/MedsScreen.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function MedsScreen() {
  return (
    <View style={styles.body}>
      <Text style={styles.text}>هنا شاشة الأدوية — نكمل تصميمها لاحقًا ✍️</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 16, color: "#333" },
});
