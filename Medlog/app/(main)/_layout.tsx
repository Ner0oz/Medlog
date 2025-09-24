// app/(main)/_layout.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';
import BottomNav from '../../components/BottomNav';

export default function MainLayout() {
  return (
    <View style={styles.container}>
      <View style={styles.page}>
        <Slot />
      </View>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  page: { flex: 1, paddingBottom: 64 }, // مساحة للبار
});
