import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';
import { useUser } from '../contexts/UserContext';
import { getProfile } from '../services/profile';
import { useAvatarCache } from '../init/AvatarBootGate';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { fetchDependents } from '../services/dependents';
import { cacheAvatarFromApi, cacheMany } from '../services/avatarCache';

export default function LoginScreen() {
  const router = useRouter();

  // state
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  // unused في الوقت الحالي، لذلك غيرت الاسم لتفادي التحذير فقط
  const { refreshSelf: _refreshSelf } = useAvatarCache();
  const { setUser } = useUser();

  const handleLogin = async () => {
    setErr('');
    if (!email.trim() || !password) {
      setErr('الرجاء إدخال البريد وكلمة السر.');
      return;
    }

    try {
      setLoading(true);

      // 1) Login
      const { data } = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      const token =
        data?.accessToken ??
        data?.token ??
        data?.jwt ??
        data?.result?.accessToken ??
        null;

      if (!token) {
        console.log('Login response had no token. Body:', data);
        throw new Error('لم يتم استلام رمز الدخول.');
      }

      // 2) Save token
      await AsyncStorage.setItem('auth_token', String(token));
      api.defaults.headers.common.Authorization = `Bearer ${token}`;

      // 3) Fetch profile and update context
      try {
        const profile = await getProfile();
        setUser(profile ?? null);
      } catch (err) {
        console.warn('Failed to fetch profile after login:', err);
        setUser(null);
      }

      // 4) Prewarm avatars (self first, then dependents)
      try {
        const selfId = await getSelfSubjectIdCached();
        if (selfId) {
          await cacheAvatarFromApi(selfId, { force: true });
        }

        const deps = await fetchDependents();
        await cacheMany(deps.map((d) => d.id));
      } catch (e) {
        console.warn('[login] warm cache failed', e);
      }

      // 5) Redirect
router.replace('/home'); // يفتح route: app/(main)/home.tsx
    } catch (e: any) {
      const msg =
        e?.response?.data?.error ||
        e?.response?.data?.message ||
        e?.message ||
        'فشل تسجيل الدخول.';
      setErr(typeof msg === 'string' ? msg : 'فشل تسجيل الدخول.');
    } finally {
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

      {/* Form */}
      <View style={styles.form}>
        {/* Email */}
        <Text style={styles.label}>البريد الإلكتروني</Text>
        <TextInput
          testID="email" // 🔹 لأغراض الاختبار
          style={styles.input}
          placeholder="name@example.com"
          placeholderTextColor="#9CA3AF"
          keyboardType="email-address"
          autoCapitalize="none"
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
            testID="password" // 🔹 لأغراض الاختبار
            style={[
              styles.input,
              { flex: 1, paddingRight: scale(12), paddingLeft: scale(40) },
            ]}
            placeholder="********"
            placeholderTextColor="#9CA3AF"
            secureTextEntry={!showPassword}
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

        {/* Links */}
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.forgot}>نسيت كلمة السر؟</Text>
        </TouchableOpacity>

        {/* Error */}
        {err ? <Text style={styles.errorText}>{err}</Text> : null}

        {/* Login Button */}
        <TouchableOpacity
          testID="login-button" // 🔹 لأغراض الاختبار
          style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator />
          ) : (
            <Text style={styles.primaryBtnText}>تسجيل الدخول</Text>
          )}
        </TouchableOpacity>

        {/* Create account */}
        <View style={styles.createRow}>
          <Text style={styles.createHint}>ليس لديك حساب؟</Text>
          <TouchableOpacity onPress={() => router.push('./register')}>
            <Text style={styles.createLink}>إنشاء حساب</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ===== Styles ===== */
const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

const styles = StyleSheet.create({
  /* Layout */
  container: {
    flex: 1,
    backgroundColor: '#F4F7F9',
    alignItems: 'center',
  },
  form: {
    width: '86%',
    marginTop: scale(8),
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
    marginBottom: scale(16),
  },

  /* Inputs */
  label: {
    fontSize: scale(12),
    color: '#6B7280',
    textAlign: 'right',
    marginBottom: scale(6),
  },
  input: {
    height: scale(44),
    backgroundColor: '#fff',
    borderRadius: scale(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: scale(12),
    fontSize: scale(14),
    color: '#111827',
  },
  inputWrapper: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeButton: {
    position: 'absolute',
    left: scale(10),
    height: '100%',
    justifyContent: 'center',
  },

  /* Links & Texts */
  forgot: {
    color: '#2E86C1',
    fontSize: scale(12),
    textAlign: 'right',
    marginTop: scale(8),
  },
  createRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: scale(10),
    writingDirection: 'rtl',
  },
  createHint: {
    color: '#6B7280',
    fontSize: scale(12),
    marginLeft: scale(4),
  },
  createLink: {
    color: '#2E86C1',
    fontWeight: '700',
    fontSize: scale(12),
    paddingVertical: scale(4),
    paddingHorizontal: scale(4),
  },

  /* Buttons */
  primaryBtn: {
    marginTop: scale(16),
    height: scale(48),
    borderRadius: scale(12),
    backgroundColor: '#2E86C1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: scale(16),
    fontWeight: '700',
  },

  /* Error text */
  errorText: {
    color: '#DC2626',
    fontSize: scale(12),
    marginTop: scale(8),
    textAlign: 'right',
  },
});
