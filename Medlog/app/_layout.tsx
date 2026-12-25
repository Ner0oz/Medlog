import { Stack } from 'expo-router';
import React from 'react';
import { ActivityIndicator, I18nManager, View } from 'react-native';
import DialogHost from '../components/DialogHost';
import { UserProvider, useUser } from '../contexts/UserContext';

// The screens are laid out from right to left by hand. Letting an Arabic phone mirror them would turn them back.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

export default function RootLayout() {
  return (
    <UserProvider>
      <Screens />
      <DialogHost />
    </UserProvider>
  );
}

function Screens() {
  const { user, loading } = useUser();
  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color="#007AC2" /></View>;
  }
  // Signing in, signing out and an expired session all move between these two groups by themselves.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(main)" />
      </Stack.Protected>
    </Stack>
  );
}
