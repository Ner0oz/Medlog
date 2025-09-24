// app/_layout.tsx
import { Stack } from 'expo-router';
import { DependentsProvider } from '../src/context/DependentsContext';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <DependentsProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Dependent list' }} />
        <Stack.Screen name="add" options={{ title: 'Add Dependent' }} />
        <Stack.Screen name="remove-select" options={{ title: 'Remove Dependent' }} />
        <Stack.Screen name="confirm" options={{ title: 'Confirm deletion' }} />
      </Stack>
    </DependentsProvider>
  );
}


