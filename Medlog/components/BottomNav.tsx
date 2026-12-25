import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ITEMS = [
  { href: '/home', label: 'الرئيسية', icon: (color: string) => <Ionicons name="home-outline" size={23} color={color} /> },
  { href: '/services', label: 'الخدمات', icon: (color: string) => <Ionicons name="grid-outline" size={22} color={color} /> },
  { href: '/drug-interaction', label: 'التفاعلات', icon: (color: string) => <MaterialCommunityIcons name="clipboard-plus-outline" size={23} color={color} /> },
  { href: '/account', label: 'حسابي', icon: (color: string) => <Ionicons name="person-outline" size={22} color={color} /> },
] as const;

// Everything else is opened from the services page.
const OTHER = ['/home', '/drug-interaction', '/account', '/edit-health'];

export default function BottomNav() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const isActive = (href: string) => pathname === href || (href === '/services' && !OTHER.includes(pathname)) || (href === '/account' && pathname === '/edit-health');

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {ITEMS.map(({ href, label, icon }) => {
        const active = isActive(href);
        return (
          <Pressable key={href} style={styles.item} onPress={() => pathname !== href && router.replace(href as Href)} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            {active && <View style={styles.line} />}
            {icon(active ? '#007AC2' : '#5B6675')}
            <Text style={[styles.label, active && styles.labelOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row-reverse', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E1E7EE' },
  item: { flex: 1, height: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
  line: { position: 'absolute', top: 0, width: 44, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: '#007AC2' },
  label: { fontSize: 12, color: '#5B6675' },
  labelOn: { color: '#00629C', fontWeight: '700' },
});
