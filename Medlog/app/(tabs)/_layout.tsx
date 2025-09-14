import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="drug-interaction"
        options={{
          title: 'فحص التفاعلات',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="pills.fill" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="vitals-bloodpressure"
        options={{
          title: 'إدارة المؤشرات الحيوية',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="heart" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
