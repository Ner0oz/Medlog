import React from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDependents } from '../src/context/DependentsContext';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../src/theme';
import FooterTabs from '../src/components/FooterTabs';

export default function ConfirmDeletion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { removeById } = useDependents();
  const router = useRouter();

  const onYes = () => {
    if (id) removeById(String(id));
    router.replace('/'); // رجوع للقائمة
  };

  const onNo = () => router.back();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.container}>
        <Text style={styles.title}>التابعين ›</Text>

        <View style={styles.card}>
          <Text style={styles.msg}>هل انت متأكد من حذف هذا التابع؟</Text>
        </View>

        <View style={styles.row}>
          <Pressable onPress={onYes} style={{ flex: 1, marginRight: 6 }}>
            <LinearGradient colors={[colors.gradientFrom, colors.gradientTo]} style={styles.btn}>
              <Text style={styles.btnText}>نعم</Text>
            </LinearGradient>
          </Pressable>

          <Pressable onPress={onNo} style={{ flex: 1, marginLeft: 6 }}>
            <LinearGradient colors={[colors.gradientFrom, colors.gradientTo]} style={styles.btn}>
              <Text style={styles.btnText}>لا</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
      <FooterTabs />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 28, fontWeight: '800', color: colors.primary, textAlign: 'right', marginBottom: 24 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 24,
  },
  msg: { fontSize: 16, color: colors.text, textAlign: 'right' },
  row: { flexDirection: 'row-reverse', alignItems: 'center' },
  btn: { borderRadius: radius.xl, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 18 },
});
