import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useDependents } from '../src/context/DependentsContext';
import DependentItem from '../src/components/DependentItem';
import FooterTabs from '../src/components/FooterTabs';
import { colors } from '../src/theme';

export default function RemoveDependentSelect() {
  const { dependents } = useDependents();
  const [selected, setSelected] = useState<string | null>(null);
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.container}>
        <Text style={styles.backHint}>الرجوع ›</Text>
        <FlatList
          data={dependents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable onPress={() => setSelected(item.id)} style={{ opacity: selected === item.id ? 0.8 : 1 }}>
              <DependentItem title={`${item.name} (${item.relation || ''})`.trim()} avatar={item.avatar} />
            </Pressable>
          )}
          ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.subtext }}>لا توجد عناصر للحذف</Text>}
          contentContainerStyle={{ paddingTop: 6 }}
        />

        <Pressable
          style={[styles.deletePill, !selected && { opacity: 0.5 }]}
          disabled={!selected}
          onPress={() => router.push({ pathname: '/confirm', params: { id: selected! } })}
        >
          <Text style={styles.deleteText}>متابعة الحذف</Text>
        </Pressable>
      </View>
      <FooterTabs />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#FDFEFF' },
  backHint: { textAlign: 'right', color: colors.primary, fontWeight: '700', marginBottom: 8 },
  deletePill: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1, borderColor: '#FCA5A5',
    paddingVertical: 12, borderRadius: 999, alignItems: 'center', marginTop: 8,
  },
  deleteText: { color: '#B91C1C', fontWeight: '800' },
});
