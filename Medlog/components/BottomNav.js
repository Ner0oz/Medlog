// components/BottomNav.js
import React from 'react';
import { View, Text, Pressable, StyleSheet, I18nManager, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const TABS = [
  { href: '/',              label: 'الرئيسية',          icon: { lib: 'Ionicons', name: 'home-outline' } },
  { href: '/transactions',  label: 'المعاملات',          icon: { lib: 'MaterialCommunityIcons', name: 'file-document-outline' } },
  { href: '/e-services',    label: 'الخدمات الإلكترونية', icon: { lib: 'MaterialCommunityIcons', name: 'apps' } },
  { href: '/more',          label: 'المزيد',             icon: { lib: 'Ionicons', name: 'ellipsis-horizontal' } },
];

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View style={styles.nav}>
      {TABS.map((t) => {
        const Icon = t.icon.lib === 'Ionicons' ? Ionicons : MaterialCommunityIcons;
        const active = pathname === t.href;
        return (
          <Pressable
            key={t.href}
            onPress={() => router.push(t.href)}
            android_ripple={{ radius: 120 }}
            style={styles.item}
          >
            <View style={[styles.indicator, active && styles.indicatorActive]} />
            <Icon name={t.icon.name} size={22} color={active ? '#067647' : '#6C737F'} />
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10, // مساحة للأمان
    justifyContent: 'space-between',
    ...(Platform.OS === 'android'
      ? { elevation: 12 }
      : { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } }),
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 2,
  },
  indicator: { height: 3, width: 24, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 4 },
  indicatorActive: { backgroundColor: '#067647' },
  label: {
    fontSize: 11,
    color: '#6C737F',
    textAlign: 'center',
    writingDirection: I18nManager.isRTL ? 'rtl' : 'ltr',
  },
  labelActive: { color: '#111827', fontWeight: '600' },
});
