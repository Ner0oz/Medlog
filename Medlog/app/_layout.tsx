// app/_layout.tsx
import { Stack } from "expo-router";
import { UserProvider } from "../contexts/UserContext"; // 👈 import

export default function RootLayout() {
  return (
    <UserProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="home" />
        <Stack.Screen name="register" />
      </Stack>
    </UserProvider>
  );
}
