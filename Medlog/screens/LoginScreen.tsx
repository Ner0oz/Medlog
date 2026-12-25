import React, { useState } from 'react';
import {
  View, Text, Image, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useUser } from '../contexts/UserContext';
import { describeError } from '../services/api';
import { IS_DEMO } from '../services/server';
import { scale } from '../utils/scale';

export default function LoginScreen() {
  const router = useRouter();

  // state
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, startDemo } = useUser();

  const handleDemo = async () => {
    setErr('');
    setLoading(true);
    try {
      await startDemo();
    } catch (e) {
      setErr(describeError(e, { 429: 'بدأت عدة عروض خلال وقت قصير. انتظر دقيقة ثم حاول.', 503: 'يجرّب التطبيق عدد كبير الآن. حاول لاحقاً.' }));
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setErr('');
    if (!email.trim() || !password) {
      setErr('الرجاء إدخال البريد وكلمة السر.');
      return;
    }
    setLoading(true);
    try {
      // The navigation follows the session, so there is nothing to open here.
      await login(email, password);
    } catch (e) {
      setErr(describeError(e, { 400: 'الرجاء إدخال بريد إلكتروني صالح.', 401: 'البريد الإلكتروني أو كلمة السر غير صحيحة.' }));
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: 'padding', android: undefined })}
    >
      {/* Decorations */}
      <View style={styles.topCircleBig} />
      <View style={styles.topCircleSmall} />
      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      {/* Logo */}
      <Image
        source={require('../assets/medlog_logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      {IS_DEMO ? (
        <View style={styles.form}>
          <Text style={styles.demoText}>جرّب التطبيق ببيانات أشخاص غير حقيقيين، دون تسجيل. نسختك خاصة بك وتُحذف بعد 24 ساعة.</Text>
          <Text style={styles.demoTextEn}>Try the app with made-up people. No sign-up. Your copy is private and deleted after 24 hours.</Text>
          {err ? <Text style={styles.errorText}>{err}</Text> : null}
          <TouchableOpacity style={[styles.primaryBtn, loading && { opacity: 0.7 }]} onPress={handleDemo} activeOpacity={0.85} disabled={loading} accessibilityRole="button">
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>جرّب التطبيق · Try the demo</Text>}
          </TouchableOpacity>
        </View>
      ) : (
      <View style={styles.form}>
        {/* Email */}
        <Text style={styles.label}>البريد الإلكتروني</Text>
        <TextInput
          style={styles.input}
          placeholder="name@example.com"
          placeholderTextColor="#6C737F"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="البريد الإلكتروني"
          textAlign="right"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (err) setErr('');
          }}
          returnKeyType="next"
        />

        {/* Password */}
        <Text style={[styles.label, { marginTop: scale(14) }]}>كلمة السر</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, { flex: 1, paddingRight: scale(12), paddingLeft: scale(40) }]}
            placeholder="كلمة السر"
            placeholderTextColor="#6C737F"
            secureTextEntry={!showPassword}
            autoComplete="current-password"
            accessibilityLabel="كلمة السر"
            textAlign="right"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (err) setErr('');
            }}
            onSubmitEditing={handleLogin}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={styles.eyeButton}
            onPress={() => setShowPassword((s) => !s)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
          >
            <Ionicons
              name={showPassword ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color="#6B7280"
            />
          </TouchableOpacity>
        </View>

        {/* Error */}
        {err ? <Text style={styles.errorText}>{err}</Text> : null}

        {/* Login Button */}
        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>تسجيل الدخول</Text>}
        </TouchableOpacity>

        {/* Create account */}
        <View style={styles.createRow}>
          <Text style={styles.createHint}>ليس لديك حساب؟</Text>
          <TouchableOpacity onPress={() => router.push('/register')}>
            <Text style={styles.createLink}>إنشاء حساب</Text>
          </TouchableOpacity>
        </View>
      </View>
      )}
    </KeyboardAvoidingView>
  );
}

/* ===== Styles ===== */
const styles = StyleSheet.create({
  /* Layout */
  container: {
    flex: 1,
    backgroundColor: '#F4F7F9',
    alignItems: 'center',
    overflow: 'hidden',
  },
  form: {
    width: '86%',
    marginTop: scale(8)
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
    bottom: -scale(130),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -scale(90),
    bottom: -scale(70),
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: '#007AC2',
  },

  /* Logo */
  logo: {
    width: scale(250),
    height: scale(192),
    marginTop: scale(80),
    marginBottom: scale(16)
  },

  /* Inputs */
  label: {
    fontSize: scale(14),
    color: '#4B5563',
    textAlign: 'right',
    marginBottom: scale(6)
  },
  input: {
    height: scale(44),
    backgroundColor: '#fff',
    borderRadius: scale(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: scale(12),
    fontSize: scale(14),
    textAlign: 'right',
    color: '#111827'
  },
  inputWrapper: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center'
  },
  eyeButton: {
    position: 'absolute',
    left: scale(10),
    height: '100%',
    justifyContent: 'center'
  },

  /* Links & Texts */
  createRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: scale(10),
  },
  createHint: {
    color: '#4B5563',
    fontSize: scale(14),
    marginLeft: scale(4),
  },
  createLink: {
    color: '#00629C',
    fontWeight: '700',
    fontSize: scale(14),
    paddingVertical: scale(4),
    paddingHorizontal: scale(4),
  },

  /* Buttons */
  primaryBtn: {
    marginTop: scale(16),
    height: scale(48),
    borderRadius: scale(12),
    backgroundColor: '#007AC2',
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: scale(16),
    fontWeight: '700'
  },

  demoText: { color: '#374151', fontSize: scale(16), lineHeight: scale(26), textAlign: 'center', writingDirection: 'rtl' },
  demoTextEn: { color: '#4B5563', fontSize: scale(14), lineHeight: scale(21), textAlign: 'center', marginTop: scale(10) },

  /* Error text */
  errorText: {
    color: '#DC2626',
    fontSize: scale(14),
    marginTop: scale(8),
    textAlign: 'right',
  },
});
