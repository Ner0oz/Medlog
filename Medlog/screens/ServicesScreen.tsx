import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Chip, Chips, colors, Loaded, Screen } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { getPeople } from '../services/subjectNames';
import { setSelectedSubjectId } from '../services/subjectSelection';

type Service = { label: string; text: string; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; path: string; onlySelf?: boolean };

const SERVICES: Service[] = [
  { label: 'إضافة دواء', text: 'حدد الأوقات والمدة، وسنذكّرك بكل جرعة.', icon: 'pill', path: '/drug-calendar' },
  { label: 'تسجيل قراءة', text: 'سجّل ضغط الدم أو سكر الدم.', icon: 'heart-pulse', path: '/vitals-bloodpressure' },
  { label: 'السجل الطبي', text: 'الأدوية والقراءات والبيانات الصحية في مكان واحد.', icon: 'clipboard-text-outline', path: '/medical-record' },
  { label: 'التابعون', text: 'تابع أدوية أفراد عائلتك وقراءاتهم من حسابك.', icon: 'account-group-outline', path: '/dependents', onlySelf: true },
];

export default function ServicesScreen() {
  const people = useSubjectData(async (current) => ({ current, list: await getPeople() }));
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <Screen title="الخدمات" back={false}>
      <Loaded from={people}>
        {({ current, list }) => {
          const id = chosen && list.some((p) => p.id === chosen) ? chosen : current;
          return (
            <>
              {list.length > 1 && (
                <View style={{ gap: 8 }}>
                  <Text style={styles.for}>لمن هذه الخدمة؟</Text>
                  <Chips>{list.map((p) => <Chip key={p.id} label={p.name} active={p.id === id} onPress={() => { setChosen(p.id); void setSelectedSubjectId(p.id); }} />)}</Chips>
                </View>
              )}
              {SERVICES.filter((s) => !s.onlySelf || id === list[0]?.id).map((s) => (
                <Pressable key={s.path} style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]} accessibilityRole="button"
                  onPress={() => router.push({ pathname: s.path, params: s.onlySelf ? {} : { subjectId: id } } as Href)}>
                  <View style={styles.icon}><MaterialCommunityIcons name={s.icon} size={30} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{s.label}</Text>
                    <Text style={styles.text}>{s.text}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-left" size={24} color="#5B6675" />
                </Pressable>
              ))}
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}

const styles = StyleSheet.create({
  for: { fontSize: 15, color: colors.quiet, textAlign: 'right' },
  card: { flexDirection: 'row-reverse', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, minHeight: 104 },
  icon: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'right' },
  text: { fontSize: 15, lineHeight: 23, color: colors.quiet, textAlign: 'right', marginTop: 2 },
});
