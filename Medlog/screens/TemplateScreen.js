import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export default function TemplateScreen() {
  const [active, setActive] = useState(1); // 0 الرئيسية - 1 الخدمات - 2 فحص التفاعلات - 3 حسابي

  return (
    <View style={styles.container}>
      {/* Decorative Circles (Overlapped) */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      {/* المحتوى الرئيسي */}
      <View style={styles.content}>
        {/* 1) مستطيل 95x95 (قابل للضغط) */}
        <TouchableOpacity style={styles.square} activeOpacity={0.7}>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.12)']}
            style={styles.overlay}
          />
        </TouchableOpacity>

        {/* 2) الزر 279x48 */}
        <TouchableOpacity style={styles.button} activeOpacity={0.7}>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.12)']}
            style={styles.overlay}
          />
          <Text style={styles.buttonText}>زر تجريبي</Text>
        </TouchableOpacity>

        {/* 3) TextField 279x46 */}
        <TextInput
          style={styles.input}
          placeholder="أدخل النص هنا"
          placeholderTextColor="#9CA3AF"
        />
      </View>

      {/* Bottom Nav (UI فقط) */}
      <View style={styles.bottomNavWrapper}>
        <View style={styles.bottomNav}>
          <NavItem
            label="الرئيسية"
            icon={<Ionicons name="chatbubble-ellipses-outline" size={22} />}
            active={active === 0}
            onPress={() => setActive(0)}
          />
          <NavItem
            label="الخدمات"
            icon={<Ionicons name="grid-outline" size={22} />}
            active={active === 1}
            onPress={() => setActive(1)}
          />
          <NavItem
            label="فحص التفاعلات"
            icon={<MaterialCommunityIcons name="clipboard-plus-outline" size={22} />}
            active={active === 2}
            onPress={() => setActive(2)}
          />
          <NavItem
            label="حسابي"
            icon={<Ionicons name="person-outline" size={22} />}
            active={active === 3}
            onPress={() => setActive(3)}
          />
        </View>
      </View>

      {/* Home Indicator */}
      <View style={styles.homeIndicator} />
    </View>
  );
}

/* عنصر الآيتم في الشريط */
function NavItem({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity style={styles.navItem} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.navIcon}>
        {React.cloneElement(icon, { color: active ? '#007AC2' : '#9CA3AF' })}
      </View>
      <Text style={[styles.navLabel, active && { color: '#007AC2', fontWeight: '700' }]}>{label}</Text>
      {/* مؤشر أسفل النص للعنصر النشط */}
      <View style={[styles.navUnderline, active ? { opacity: 1 } : { opacity: 0 }]} />
    </TouchableOpacity>
  );
}

/* ===== Styles ===== */
const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n) => (width / BASE) * n;

const styles = StyleSheet.create({
  container: { 
    flex: 1,
    backgroundColor: '#F4F7F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Decorations (overlapped circles) فوق في الزاوية يسار*/
  topCircleBig: {
    position: 'absolute',
    top: -scale(90),
    left: -scale(140),
    width: scale(240),
    height: scale(240),
    borderRadius: scale(120),
    backgroundColor: '#007AC2',
  },
  /**الي فوقها */
  topCircleSmall: {
    position: 'absolute',
    top: -scale(120),
    left: scale(20),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleBig: {
    position: 'absolute',
    right: -scale(20),
    bottom: -scale(60),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -scale(90),
    bottom: -scale(10),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: '#007AC2',
  },

  /* المحتوى */
  content: {
    alignItems: 'center',
    gap: 16,
    marginBottom: scale(120), // مساحة للشريط السفلي
  },

  // 95x95 لون 007AC2 وتقوس 25
  square: {
    width: 95,
    height: 95,
    backgroundColor: '#007AC2',
    borderRadius: 25,
    overflow: 'hidden',
  },

  // زر 279x48 نفس اللون وتقوس 10
  button: {
    width: 279,
    height: 48,
    backgroundColor: '#007AC2',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    position: 'absolute',
  },

  // TextField 279x46 وبوردر 1
  input: {
    width: 279,
    height: 46,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    textAlign: 'right',
    backgroundColor: '#FFFFFF',
  },

  // Overlay للـ gradient الأبيض 12%
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },

  /* Bottom Nav */
  bottomNavWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  bottomNav: {
    height: scale(64),
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: scale(12),
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },

  navIcon: {
    marginBottom: 4,
  },
  navLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  navUnderline: {
    marginTop: 4,
    width: scale(48),
    height: 3,
    borderRadius: 3,
    backgroundColor: '#007AC2',
  },

  /* Home Indicator */
  homeIndicator: { 
    position: 'absolute', 
    bottom: scale(4), 
    alignSelf: 'center', 
    width: scale(140), 
    height: scale(5), 
    borderRadius: scale(3), 
    backgroundColor: '#D1D5DB',
  },
});
