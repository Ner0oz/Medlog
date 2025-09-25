// app/_layout.tsx
import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DependentsProvider } from '../stores/dependents';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DependentsProvider>
        <Stack
          screenOptions={{
            headerShown: false,   // نخفي الهيدر الافتراضي (عندك توب بار خاص بك)
          }}
        />
      </DependentsProvider>
    </SafeAreaProvider>
  );
}
