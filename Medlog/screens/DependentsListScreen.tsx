import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, colors, Loaded, Quiet, Screen } from '../components/ui';
import { describeError } from '../services/api';
import { getAvatars } from '../services/avatars';
import { CANON_TO_REL, deleteDependents, type DependentRow } from '../services/dependents';
import { getDependentsCached, saveDependentsOrder } from '../services/dependentsCache';
import { askToConfirm, showMessage } from '../services/dialogs';
import { planReminders } from '../services/reminders';

const AVATAR = require('../assets/images/avatar.png');
type Row = DependentRow & { picture: string | null };

export default function DependentsListScreen() {
  const [state, setState] = useState<{ data?: Row[]; error?: string }>({});

  const reload = useCallback(async () => {
    try {
      const rows = await getDependentsCached(true);
      const pictures = await getAvatars(rows.map((r) => r.id));
      setState({ data: rows.map((r) => ({ ...r, picture: pictures[r.id] })) });
    } catch (e) {
      setState((old) => ({ ...old, error: describeError(e) }));
    }
  }, []);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));

  const moveUp = (rows: Row[], index: number) => {
    const next = [...rows];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    setState({ data: next });
    void saveDependentsOrder(next.map((r) => r.id));
  };

  const unlink = async (row: Row) => {
    const sure = await askToConfirm({
      title: 'إلغاء الربط', message: `لن ترى سجل ${row.name} بعد الآن. يبقى السجل نفسه محفوظًا لصاحبه.`, confirm: 'إلغاء الربط', destructive: true,
    });
    if (!sure) return;
    try {
      await deleteDependents([row.id]);
      await reload();
      planReminders().catch(() => {});
    } catch (e) {
      showMessage('خطأ', describeError(e));
    }
  };

  return (
    <Screen title="التابعون">
      <Loaded from={{ ...state, reload }}>
        {(rows) => (
          <Card>
            {rows.length === 0 && <Quiet>لم تربط أحدًا بعد. اطلب من الشخص رمز الربط من صفحة «حسابي» في تطبيقه.</Quiet>}
            {rows.map((row, i) => (
              <View key={row.id} style={[styles.row, i > 0 && styles.line]}>
                <Image source={row.picture ? { uri: row.picture } : AVATAR} style={styles.picture} />
                <View style={{ flex: 1 }}><Text style={styles.name}>{row.name}</Text><Text style={styles.relation}>{CANON_TO_REL[row.relation]}</Text></View>
                {i > 0 && <Pressable style={styles.icon} onPress={() => moveUp(rows, i)} accessibilityRole="button" accessibilityLabel={`نقل ${row.name} إلى الأعلى`}><Ionicons name="arrow-up" size={20} color={colors.ink} /></Pressable>}
                <Pressable style={styles.icon} onPress={() => unlink(row)} accessibilityRole="button" accessibilityLabel={`إلغاء ربط ${row.name}`}><Ionicons name="trash-outline" size={20} color={colors.danger} /></Pressable>
              </View>
            ))}
          </Card>
        )}
      </Loaded>
      <Button label="إضافة تابع" onPress={() => router.push('/dependents/add')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  line: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  picture: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.bg },
  name: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'right' },
  relation: { fontSize: 14, color: colors.quiet, textAlign: 'right' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
