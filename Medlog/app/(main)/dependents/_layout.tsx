// app/(main)/dependents/_layout.tsx
import React from "react";
import { Stack } from "expo-router";
import { DependentsProvider } from "../../../contexts/DependentsContext";

export default function DependentsLayout() {
  return (
    <DependentsProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </DependentsProvider>
  );
}
