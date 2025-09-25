// app/(main)/_layout.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';
import BottomNav from '../../components/BottomNav';

const NAV_HEIGHT = 64; // نفس ارتفاع البار

export default function MainLayout() {
  return (
    <View style={styles.container}>
      <View style={styles.page}>
        <Slot />
      </View>

      {/* Spacer يمنع تداخل المحتوى مع البار بدون ظهور شريط إضافي */}
      <View style={{ height: NAV_HEIGHT }} />

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  page: { flex: 1 }, // ✅ لا paddingBottom هنا
});
