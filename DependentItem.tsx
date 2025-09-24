import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, radius } from '../theme';

type Props = { title: string; avatar?: string };

export default function DependentItem({ title, avatar }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.arrow}>‹</Text>
        <Text style={styles.title}>{title}</Text>
        <Image
          source={{ uri: avatar || 'https://via.placeholder.com/80x80.png?text=DP' }}
          style={styles.avatar}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.xl,
    borderWidth: 1, borderColor: colors.border,
    paddingVertical: 14, paddingHorizontal: 12, marginBottom: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text , textAlign: 'left' },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#EEE' },
  arrow: { color: colors.primary, fontSize: 22, paddingHorizontal: 6 },
});
