import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import FooterTabs from '../src/components/FooterTabs';
import { useDependents } from '../src/context/DependentsContext';
import { colors, radius } from '../src/theme';

export default function AddDependentScreen() {
  const { addDependent } = useDependents();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pid, setPid] = useState('');

  const onAdd = () => {
    if (!email.trim() || !pid.trim()) {
      Alert.alert('حقول ناقصة', 'ادخل الايميل والرمز الخاص بالمريض.');
      return;
    }
    addDependent({ id: pid.trim(), email: email.trim() });
    router.replace('/'); // رجوع للرئيسية
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={{ flex: 1 }}>
        <View style={styles.container}>
          <Text style={styles.backHint}>الرجوع ›</Text>
          <Text style={styles.title}>التسجيل كمراقب عائلي</Text>

          <TextInput
            placeholder="ادخل الايميل الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            textAlign="right"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            placeholder="ادخل الرمز الخاص بالمريض"
            placeholderTextColor="#B0B8C3"
            style={styles.input}
            textAlign="right"
            value={pid}
            onChangeText={setPid}
          />

          <Pressable onPress={onAdd} style={{ marginTop: 18 }}>
            <LinearGradient colors={[colors.gradientFrom, colors.gradientTo]} style={styles.btn}>
              <Text style={styles.btnText}>إضافة التابع</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <FooterTabs />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  backHint: { textAlign: 'right', color: colors.primary, fontWeight: '700', marginBottom: 8 },
  title: { textAlign: 'center', fontSize: 18, fontWeight: '800', color: colors.text, marginVertical: 18 },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: 14, paddingHorizontal: 16,
    marginBottom: 12,
  },
  btn: { borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 18 },
});
