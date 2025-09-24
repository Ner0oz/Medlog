import React from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, SafeAreaView, ScrollView } from 'react-native';
import { Link } from 'expo-router';
import { useDependents } from '../src/context/DependentsContext';
import DependentItem from '../src/components/DependentItem';
import FooterTabs from '../src/components/FooterTabs';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../src/theme';

export default function DependentListScreen() {
  const { dependents } = useDependents();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.pageTitle}>التابعين ›</Text>

        <FlatList
          data={dependents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <DependentItem title={`${item.name} (${item.relation || ''})`.trim()} avatar={item.avatar} />
          )}
          contentContainerStyle={{ paddingTop: 8 }}
          scrollEnabled={false}
        />

        <Link href="/add" asChild>
          <Pressable style={{ marginTop: 10 }}>
            <LinearGradient colors={[colors.gradientFrom, colors.gradientTo]} style={styles.btn}>
              <Text style={styles.btnText}>أضف تابع</Text>
            </LinearGradient>
          </Pressable>
        </Link>

        <Link href="/remove-select" asChild>
          <Pressable style={{ marginTop: 14 }}>
            <LinearGradient colors={[colors.gradientFrom, colors.gradientTo]} style={styles.btn}>
              <Text style={styles.btnText}>حذف تابع</Text>
            </LinearGradient>
          </Pressable>
        </Link>
      </ScrollView>

      <FooterTabs />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  pageTitle: {
    fontSize: 28, fontWeight: '800', color: colors.primary, textAlign: 'right', marginVertical: 8,
  },
  btn: { borderRadius: radius.xl, paddingVertical: 16, alignItems: 'center', elevation: 2 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 18 },
});
