// app/_layout.tsx
import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { UserProvider } from "../contexts/UserContext";
import AvatarBootGate from "../init/AvatarBootGate";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <UserProvider>
        <AvatarBootGate>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="home" />
            <Stack.Screen name="register" />
            <Stack.Screen name="(main)" />
          </Stack>
        </AvatarBootGate>
      </UserProvider>
    </GestureHandlerRootView>
  );
}
