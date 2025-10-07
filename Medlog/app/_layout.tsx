// app/_layout.tsx
import "react-native-gesture-handler"; // يفضّل إضافتها أعلى الملف
import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { UserProvider } from "../contexts/UserContext"; // لو عندك هذا المزود

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <UserProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="home" />
          <Stack.Screen name="register" />
        </Stack>
      </UserProvider>
    </GestureHandlerRootView>
  );
}
