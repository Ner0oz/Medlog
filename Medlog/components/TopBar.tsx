import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The blue bar at the top. `back` goes to the previous screen, or to `backTo` when the app was opened right here. */
export default function TopBar({ title, back, backTo = '/services' }: { title: string; back?: boolean; backTo?: '/services' | '/home' | '/account' }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <View style={styles.circle} />
      <View style={styles.row}>
        {back
          ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))} style={styles.side} accessibilityRole="button" accessibilityLabel="رجوع">
              <Ionicons name="chevron-forward" size={26} color="#fff" />
            </Pressable>
          : <View style={styles.side} />}
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
        <View style={styles.side} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: '#1E8BCB', overflow: 'hidden' },
  circle: { position: 'absolute', top: -150, left: -100, width: 260, height: 280, borderRadius: 130, backgroundColor: '#007AC2' },
  row: { height: 58, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 8 },
  side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 19, fontWeight: '700' },
});
