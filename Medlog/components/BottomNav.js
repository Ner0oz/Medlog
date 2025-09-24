// components/BottomNav.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';

function NavItem({
  label,
  icon,
  active,
  onPress,
}) {
  return (
    <TouchableOpacity style={styles.navItem} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.navIcon}>
        {React.cloneElement(icon, { color: active ? '#007AC2' : '#9CA3AF' })}
      </View>
      <Text style={[styles.navLabel, active && { color: '#007AC2', fontWeight: '700' }]}>{label}</Text>
      <View style={[styles.navUnderline, active ? { opacity: 1 } : { opacity: 0 }]} />
    </TouchableOpacity>
  );
}

export default function BottomNav() {
  const pathname = usePathname();

  // تحديد العنصر النشط حسب المسار الحالي
  const isHome = pathname === '/home' || pathname === '/(main)/home';
  const isServices = pathname === '/services' || pathname === '/(main)/services';
  const isDrugCal = pathname === '/drug-calendar' || pathname === '/(main)/drug-calendar';
  const isDrugInt = pathname === '/drug-interaction' || pathname === '/(main)/drug-interaction';

  return (
    <View style={styles.bottomNavWrapper}>
      <View style={styles.bottomNav}>
        <NavItem
          label="الرئيسية"
          icon={<Ionicons name="chatbubble-ellipses-outline" size={22} />}
          active={isHome}
          onPress={() => router.replace('/home')}
        />
        <NavItem
          label="الخدمات"
          icon={<Ionicons name="grid-outline" size={22} />}
          active={isServices}
          onPress={() => router.replace('/services')}
        />
        <NavItem
          label="فحص التفاعلات"
          icon={<MaterialCommunityIcons name="clipboard-plus-outline" size={22} />}
          active={isDrugInt}
          onPress={() => router.replace('/drug-interaction')}
        />
        <NavItem
          label="حسابي"
          icon={<Ionicons name="person-outline" size={22} />}
          active={false /* ما عندنا شاشة حسابي حالياً */}
          onPress={() => {
            // لما تضيف شاشة حسابي لاحقًا خل مسارها مثلاً /account then:
            // router.replace('/account')
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNavWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingBottom: Platform.select({ ios: 8, android: 0 }), // دعم بسيط للـ safe area
  },
  bottomNav: {
    height: 64,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  navIcon: { marginBottom: 4 },
  navLabel: { fontSize: 12, color: '#9CA3AF' },
  navUnderline: {
    marginTop: 4,
    width: 48,
    height: 3,
    borderRadius: 3,
    backgroundColor: '#007AC2',
  },
});
