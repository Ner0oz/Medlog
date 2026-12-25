import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>هذه الصفحة غير موجودة</Text>
      <Link href="/" replace style={styles.link}>العودة إلى البداية</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: '#fff' },
  title: { color: '#0F2644', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  link: { color: '#007AC2', fontSize: 17, fontWeight: '600', padding: 12 },
});
