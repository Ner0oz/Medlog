import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, ImageBackground, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../contexts/UserContext';
import { useAvatar } from '../hooks/useAvatar';
import { describeError } from '../services/api';
import { getAvatars } from '../services/avatars';
import { CANON_TO_REL } from '../services/dependents';
import { getDependentsCached } from '../services/dependentsCache';
import { showMessage } from '../services/dialogs';
import { planReminders } from '../services/reminders';
import { updateDoseStatus } from '../services/schedules';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { getReminders, type ReminderItem } from '../services/subjects';
import { getSelectedSubjectId, setSelectedSubjectId } from '../services/subjectSelection';
import { formatDate, formatTime, ymd } from '../utils/dates';
import { inArabic, leftToRight } from '../utils/sampleTexts';

const AVATAR = require('../assets/images/avatar.png');
const HEADER = require('../assets/images/header-jeddah.jpg');
const PILL = require('../assets/images/pill.png');
const SYRUP = require('../assets/images/syrup.png');
const NEEDLE = require('../assets/images/needle.png');

type Person = { id: string; name: string; relation?: string; avatar: string | null };

function chooseIcon({ name, dosage }: ReminderItem['medication']) {
  const text = `${name} ${dosage ?? ''}`.toLowerCase();
  if (/needle|injection|insulin|إبرة|حقن|أنسولين|إنسولين/.test(text)) return NEEDLE;
  return /syrup|\bml\b|شراب|مل/.test(text) ? SYRUP : PILL;
}

export default function HomeScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const [selfId, setSelfId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [family, setFamily] = useState<Person[]>([]);
  const selfAvatar = useAvatar(selfId);

  const [doses, setDoses] = useState<{ of: string; items: ReminderItem[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Runs whenever the screen opens, so new medicines and family members show up without restarting the app.
  const load = useCallback(async () => {
    try {
      const self = await getSelfSubjectIdCached();
      const rows = await getDependentsCached(true);
      const saved = await getSelectedSubjectId();
      const pictures = await getAvatars(rows.map((r) => r.id));
      setSelfId(self);
      setFamily(rows.map((r) => ({ id: r.id, name: r.name, relation: CANON_TO_REL[r.relation], avatar: pictures[r.id] })));
      // The chosen person may have been unlinked on another screen.
      setSelectedId(saved && rows.some((r) => r.id === saved) ? saved : self);
      setError(null);
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  const loadDoses = useCallback(async (of: string) => {
    try {
      const { reminders } = await getReminders({ subjectId: of, date: ymd(new Date()) });
      setDoses({ of, items: reminders });
      setError(null);
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    planReminders().catch(() => { /* Offline. The doses planned earlier stay in place. */ });
  }, [load]));
  useFocusEffect(useCallback(() => { if (selectedId) void loadDoses(selectedId); }, [loadDoses, selectedId]));
  useEffect(() => { if (selectedId) void setSelectedSubjectId(selectedId); }, [selectedId]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    if (selectedId) await loadDoses(selectedId);
    setRefreshing(false);
  };

  const take = async (dose: ReminderItem) => {
    try {
      await updateDoseStatus({ id: dose.doseId, status: 'taken' });
      setDoses((all) => all && { ...all, items: all.items.map((d) => (d.doseId === dose.doseId ? { ...d, status: 'taken' } : d)) });
      planReminders().catch(() => {});
    } catch (e) {
      showMessage('خطأ', describeError(e));
    }
  };

  const people: Person[] = selfId ? [{ id: selfId, name: 'حسابي', avatar: selfAvatar }, ...family] : [];
  // Another person's doses must never show under the chosen name while loading.
  const items = doses && doses.of === selectedId ? doses.items : null;
  const taken = items?.filter((d) => d.status === 'taken').length ?? 0;

  return (
    <View style={styles.container}>
      <ImageBackground source={HEADER} style={[styles.header, { paddingTop: insets.top + 60 }]} resizeMode="cover" imageStyle={styles.headerImage}>
        <View style={styles.headerShade} />
        <View style={styles.headerRow}>
          <Image source={selfAvatar ? { uri: selfAvatar } : AVATAR} style={styles.headerAvatar} />
          <View>
            <Text style={styles.welcome}>مرحبًا {user?.firstName ?? ''}</Text>
            <Text style={styles.date}>{formatDate(new Date())}</Text>
          </View>
        </View>
      </ImageBackground>

      <View style={styles.family}>
        <FlatList
          data={people}
          keyExtractor={(p) => p.id}
          horizontal
          inverted
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.familyContent}
          extraData={selectedId}
          renderItem={({ item }) => {
            const chosen = item.id === selectedId;
            return (
              <Pressable onPress={() => setSelectedId(item.id)} style={styles.person} accessibilityRole="button" accessibilityState={{ selected: chosen }}>
                <Image source={item.avatar ? { uri: item.avatar } : AVATAR} style={[styles.personAvatar, chosen && styles.personChosen]} />
                <Text style={[styles.personName, chosen && styles.personNameChosen]} numberOfLines={1}>{item.name}</Text>
                {!!item.relation && <Text style={styles.personRelation} numberOfLines={1}>{item.relation}</Text>}
              </Pressable>
            );
          }}
        />
      </View>

      <ScrollView contentContainerStyle={styles.doses} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>جرعات اليوم</Text>
          {!!items?.length && <Text style={styles.progress}>أُخذت {taken} من {items.length}</Text>}
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!items && !error && <ActivityIndicator color="#007AC2" style={{ paddingVertical: 32 }} />}
        {items?.length === 0 && <Text style={styles.empty}>لا توجد جرعات اليوم.</Text>}
        {items?.map((dose) => {
          const done = dose.status === 'taken';
          return (
            <View key={dose.doseId} style={styles.card}>
              <Image source={chooseIcon(dose.medication)} style={styles.icon} />
              <View style={styles.cardText}>
                <Text style={styles.time}>{formatTime(new Date(dose.plannedAtUtc))}</Text>
                <Text style={styles.name} numberOfLines={1}>{dose.medication.name}</Text>
                <Text style={styles.detail} numberOfLines={2}>{[dose.medication.dosage && leftToRight(dose.medication.dosage), inArabic(dose.medication.instructions ?? '')].filter(Boolean).join(' · ')}</Text>
              </View>
              <Pressable style={[styles.take, done && styles.taken]} disabled={done} onPress={() => take(dose)} accessibilityRole="button"
                accessibilityLabel={done ? `تم أخذ ${dose.medication.name}` : `تسجيل أخذ ${dose.medication.name}`}>
                <Text style={styles.takeText}>{done ? '✓ أُخذت' : 'أخذتها'}</Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6FA' },
  header: { justifyContent: 'flex-end', overflow: 'hidden' },
  headerImage: { width: '100%', height: '100%' },
  headerShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,30,55,0.42)' },
  headerRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, padding: 16 },
  headerAvatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#fff', backgroundColor: '#fff' },
  welcome: { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'right' },
  date: { color: '#fff', fontSize: 14, marginTop: 2, textAlign: 'right' },

  family: { backgroundColor: '#fff', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E4E9F0' },
  // On Android and iPhone the strip starts at the right edge, like the text.
  familyContent: { flexGrow: 1, paddingHorizontal: 16, gap: 16 },
  person: { width: 72, alignItems: 'center' },
  personAvatar: { width: 54, height: 54, borderRadius: 27, borderWidth: 3, borderColor: '#E4E9F0', backgroundColor: '#fff' },
  personChosen: { borderColor: '#007AC2' },
  personName: { marginTop: 6, fontSize: 13, color: '#374151' },
  personNameChosen: { color: '#00629C', fontWeight: '700' },
  personRelation: { fontSize: 12, color: '#5B6675' },

  doses: { padding: 16, paddingBottom: 32, gap: 12 },
  titleRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: 20, fontWeight: '700', color: '#0F2644' },
  progress: { fontSize: 14, color: '#4B5563' },
  error: { color: '#B91C1C', textAlign: 'right', lineHeight: 22 },
  empty: { color: '#4B5563', textAlign: 'center', paddingVertical: 24, fontSize: 15 },
  card: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#E4E9F0' },
  icon: { width: 60, height: 60, borderRadius: 12 },
  cardText: { flex: 1, alignItems: 'flex-end' },
  time: { fontSize: 14, color: '#00629C', fontWeight: '700' },
  name: { fontSize: 17, fontWeight: '700', color: '#111827', marginTop: 1 },
  detail: { fontSize: 13, color: '#4B5563', textAlign: 'right', writingDirection: 'rtl' },
  take: { minHeight: 44, minWidth: 84, paddingHorizontal: 14, borderRadius: 22, backgroundColor: '#007AC2', alignItems: 'center', justifyContent: 'center' },
  taken: { backgroundColor: '#15803D' },
  takeText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
