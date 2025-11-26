// screens/vitals-bloodpressuregraphScreen.tsx
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import TopBar from "../components/TopBar";
import BottomNav from "../components/BottomNav";

const BG = "#F7FAFC";

export default function VitalsBloodPressureGraphScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={BG} barStyle="dark-content" />

      <TopBar title="ضغط الدم" onBack={() => router.replace("/(main)/vitals")} />

      <SafeAreaView style={styles.safe}>
        {/* ديكورات */}
        <View style={styles.backgroundDecorations}>
          <View style={styles.bottomCircleBig} />
          <View style={styles.bottomCircleSmall} />
        </View>



      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  safe: { flex: 1 },
  backgroundDecorations: { ...StyleSheet.absoluteFillObject, zIndex: -1 },
  bottomCircleBig: {
    position: "absolute",
    right: -20,
    bottom: -130,
    width: 200,
    height: 200,
    backgroundColor: "#007bc287",
    borderRadius: 100,
  },
  bottomCircleSmall: {
    position: "absolute",
    right: -90,
    bottom: -70,
    width: 180,
    height: 180,
    backgroundColor: "#007AC2",
    borderRadius: 100,
  },

});
