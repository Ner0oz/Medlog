// app/(main)/meds.tsx
import React from "react";
import { View, StyleSheet } from "react-native";
import TopBar from "../../components/TopBar";
import MedsScreen from "../../screens/MedsScreen";

export default function MedsRoute() {
  return (
    <View style={styles.screen}>
      <TopBar title="الأدوية" />
      <MedsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7FAFC" },
});
