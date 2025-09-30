// app/(main)/_layout.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';
import BottomNav from '../../components/BottomNav';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BAR_H = 48;

export default function MainLayout() {
  const insets = useSafeAreaInsets();
  const spacerH = BAR_H + insets.bottom;

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={[styles.page, { paddingBottom: spacerH }]} pointerEvents="box-none">
        <Slot />
      </View>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  page: { flex: 1 },
});
