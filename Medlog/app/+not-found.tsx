// app/+not-found.tsx
import { Link } from "expo-router";
import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unmatched Route</Text>
      <Text style={styles.subtitle}>Page could not be found.</Text>

      <View style={{ height: 16 }} />

      <View style={styles.row}>
        <Link href="./" style={styles.link}>Go back</Link>
        <Text style={styles.dot}> • </Text>
        <Link href="./_sitemap" style={styles.link}>Sitemap</Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:{ flex:1, alignItems:"center", justifyContent:"center", padding:24, backgroundColor:"#000" },
  title:{ color:"#fff", fontSize:24, fontWeight:"800" },
  subtitle:{ color:"#aaa", marginTop:8, fontSize:14, textAlign:"center" },
  row:{ flexDirection:"row", alignItems:"center" },
  link:{ color:"#60a5fa", fontSize:14, fontWeight:"600" },
  dot:{ color:"#555", marginHorizontal:6 }
});
