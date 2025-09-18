// app/index.js أو screens/WelcomeScreen.js (حسب هيكل مشروعك)
import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View, Text, Image, ScrollView, Dimensions,
  StyleSheet, TouchableOpacity, Pressable, I18nManager, Animated
} from 'react-native';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n) => (width / BASE) * n;

/* ------------ نصوص الشاشة باللغتين ------------ */
const MESSAGES = {
  ar: {
    body:
      'مرحبًا بكم في تطبيقنا الذكي لإدارة الأدوية والكشف عن التفاعلات الدوائية؛ نقدّم لكم نظامًا شاملاً لتحسين جودة عنايتكم الصحية، من خلال متابعة أدويتكم والاحتمالات الدوائية مثل السكر وضغط الدم مع نصائح ذكية تحميكم من المخاطر.\n\nشكرًا لثقتكم، ونتمنى لكم صحة دائمة.',
    next: 'الصفحة التالية',
    langLeft: 'E',
    langRight: 'ع',
    dir: 'rtl',
    align: 'center',
  },
  en: {
    body:
      'Welcome to our smart app for medication management and drug interaction detection. We provide a comprehensive system to improve your healthcare quality by tracking your medications and health risks such as diabetes and blood pressure, with smart tips to keep you safe.\n\nThank you for your trust, and we wish you lasting health.',
    next: 'Continue',
    langLeft: 'E',
    langRight: 'ع',
    dir: 'ltr',
    align: 'center',
  },
};

export default function WelcomeScreen() {
  const [lang, setLang] = useState('ar'); // 'ar' | 'en'
  const t = useMemo(() => MESSAGES[lang], [lang]);

  // سلايدر الزر المتحرك (Animated)
  const pillWidth = scale(120);
  const knobWidth = scale(52);
  const knobAnim = useRef(new Animated.Value(lang === 'ar' ? pillWidth - knobWidth - scale(6) : scale(6))).current;

  useEffect(() => {
    const to = lang === 'ar' ? (pillWidth - knobWidth - scale(6)) : scale(6);
    Animated.spring(knobAnim, {
      toValue: to,
      useNativeDriver: true,
      friction: 7,
      tension: 90,
    }).start();
  }, [lang]);

  // تغيير اللغة (فوري للشاشة)
  const toggleLang = (nextLang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    // ملاحظة: لو حبيت تعكس RTL على مستوى التطبيق كله استخدم I18nManager.forceRTL(..) وتعيد تشغيل التطبيق.
    // هنا نكتفي بتعديل writingDirection والمحاذاة محليًا للشاشة.
  };

  return (
    <View style={styles.container}>
      {/* زخارف */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      {/* المحتوى */}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Image source={require('../assets/medlog_logo.png')} style={styles.logo} resizeMode="contain" />

        <Text
          style={[
            styles.paragraph,
            { writingDirection: t.dir, textAlign: t.align },
          ]}
        >
          {t.body}
        </Text>
      </ScrollView>

      {/* اللوحة السفلية */}
      <View style={styles.bottomPanel}>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/login')}>
          <Text style={styles.primaryBtnText}>{t.next}</Text>
        </TouchableOpacity>

        {/* زر اللغة المحسّن */}
        <View style={[styles.langToggle, { width: pillWidth }]}>
          <Animated.View
            style={[
              styles.langKnob,
              { width: knobWidth, transform: [{ translateX: knobAnim }] },
            ]}
          />
          <Pressable style={styles.langSide} onPress={() => toggleLang('en')} hitSlop={8}>
            <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>{t.langLeft}</Text>
          </Pressable>

          <View style={styles.langDivider} />

          <Pressable style={styles.langSide} onPress={() => toggleLang('ar')} hitSlop={8}>
            <Text style={[styles.langText, lang === 'ar' && styles.langTextActive]}>{t.langRight}</Text>
          </Pressable>
        </View>
      </View>

      {/* زخرفة تحتية خفيفة وحامل Home */}
      <View style={styles.homeIndicator} />
    </View>
  );
}

/* ===== Styles ===== */
const styles = StyleSheet.create({
  /* Layout */
  container: {
    flex: 1,
    backgroundColor: '#F4F7F9',
    alignItems: 'center',
  },
  content: {
    paddingTop: scale(48),
    paddingHorizontal: scale(24),
    paddingBottom: scale(180),
    alignItems: 'center',
  },
  bottomPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: scale(48),
    alignItems: 'center',
    gap: scale(14),
  },

  /* Decorations */
  topCircleBig: {
    position: 'absolute',
    top: -scale(90),
    left: -scale(140),
    width: scale(240),
    height: scale(240),
    borderRadius: scale(120),
    backgroundColor: '#007AC2',
  },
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
    bottom: -scale(150),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -scale(90),
    bottom: -scale(90),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: '#007AC2',
  },

  /* Logo & Text */
  logo: {
    width: scale(280),
    height: scale(250),
    marginTop: scale(16),
  },
  paragraph: {
    color: '#1F2A37',
    fontSize: scale(13),
    lineHeight: scale(22),
    marginTop: scale(8),
    fontWeight: '500',
  },

  /* Primary Button */
  primaryBtn: {
    width: scale(279),
    height: scale(48),
    backgroundColor: '#2E86C1',
    paddingVertical: scale(12),
    borderRadius: scale(12),
    marginBottom: scale(60),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: scale(16),
    fontWeight: '700',
  },

  /* Language Toggle */
  langToggle: {
    height: scale(36),
    borderRadius: scale(18),
    backgroundColor: '#2EA5DA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(6),
    position: 'relative',
    overflow: 'hidden',
  },
  langSide: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  langKnob: {
    position: 'absolute',
    top: scale(4),
    bottom: scale(4),
    borderRadius: scale(14),
    backgroundColor: '#fff',
    zIndex: 1,
  },
  langText: {
    color: '#fff',
    fontSize: scale(14),
    fontWeight: '700',
  },
  langTextActive: {
    color: '#2EA5DA',
  },
  langDivider: {
    width: 1,
    height: scale(16),
    backgroundColor: 'rgba(255,255,255,0.6)',
    zIndex: 2,
  },

  // /* Home indicator */
  // homeIndicator: {
  //   position: 'absolute',
  //   bottom: scale(8),
  //   alignSelf: 'center',
  //   width: scale(140),
  //   height: scale(5),
  //   borderRadius: scale(3),
  //   backgroundColor: '#D1D5DB',
  // },
});
