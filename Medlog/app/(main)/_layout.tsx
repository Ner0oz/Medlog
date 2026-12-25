import { Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import BottomNav from '../../components/BottomNav';

export default function MainLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flex: 1 }}><Stack screenOptions={{ headerShown: false }} /></View>
      <BottomNav />
    </View>
  );
}
