import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

function NavItem({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity style={styles.navItem} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.navIcon}>
        {React.cloneElement(icon, { color: active ? '#007AC2' : '#9CA3AF' })}
      </View>
      <Text style={[styles.navLabel, active && { color: '#007AC2', fontWeight: '700' }]}>
        {label}
      </Text>
      <View style={[styles.navUnderline, active ? { opacity: 1 } : { opacity: 0 }]} />
    </TouchableOpacity>
  );
}

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const isHome = pathname === '/home' || pathname.startsWith('/home/');
  const isServices = pathname === '/services' || pathname.startsWith('/services/');
  const isDrugInt = pathname === '/drug-interaction' || pathname.startsWith('/drug-interaction/');
  const isAccount = pathname === '/account' || pathname.startsWith('/account/');

  const go = (href) => {
    if (pathname !== href) router.push(href);
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.safe}>
      <View style={styles.bottomNav}>
        <NavItem
          label="الرئيسية"
          icon={<Ionicons name="chatbubble-ellipses-outline" size={22} />}
          active={isHome}
          onPress={() => go('/home')}
        />
        <NavItem
          label="الخدمات"
          icon={<Ionicons name="grid-outline" size={22} />}
          active={isServices}
          onPress={() => go('/services')}
        />
        <NavItem
          label="فحص التفاعلات"
          icon={<MaterialCommunityIcons name="clipboard-plus-outline" size={22} />}
          active={isDrugInt}
          onPress={() => go('/drug-interaction')}
        />
        <NavItem
          label="حسابي"
          icon={<Ionicons name="person-outline" size={22} />}
          active={isAccount}
          onPress={() => go('/account')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,    // ✅ لا تستخدم -18
    backgroundColor: '#FFFFFF',
    zIndex: 9999,
    elevation: 120,
    // borderTopWidth: 11,
    // borderTopColor: '#E5E7EB',
  },
  bottomNav: {
    height: 48,                      // ✅ يطابق BAR_H
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingBottom: -9,
    paddingTop: 11,
    backgroundColor: '#FFFFFF',
  },
  navItem: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  navIcon: { marginBottom: 4 },
  navLabel: { fontSize: 12, color: '#9CA3AF' },
  navUnderline: { marginTop: 4, width: 48, height: 3, borderRadius: 3, backgroundColor: '#007AC2' },
});
