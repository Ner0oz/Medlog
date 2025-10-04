// app/(main)/vitals.tsx
import React from "react";
import { View, StyleSheet } from "react-native";
import TopBar from "../../components/TopBar";
import VitalsScreen from "../../screens/VitalsScreen";

export default function VitalsRoute() {
  return (
    <View style={styles.screen}>
      <TopBar title="المؤشرات الحيوية" />
      <VitalsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7FAFC" },
});
