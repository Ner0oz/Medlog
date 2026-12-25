import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, colors, ErrorText, Loaded, Quiet, Screen, Tabs } from '../components/ui';
import { useSubjectData } from '../hooks/useSubject';
import { describeError } from '../services/api';
import { checkCurrentMedicines, checkInteractions, uniqueNames, type InteractionCheck, type Severity } from '../services/drugInteractions';

const LEVELS: Record<Severity, { label: string; color: string }> = {
  high: { label: 'خطر مرتفع', color: '#B91C1C' }, moderate: { label: 'خطر متوسط', color: '#B45309' }, low: { label: 'خطر منخفض', color: '#15803D' },
};

export default function DrugInteractionScreen() {
  const [tab, setTab] = useState<'search' | 'mine'>('search');
  return (
    <Screen title="تفاعلات الأدوية" back={false} top={<Tabs value={tab} onChange={setTab} options={[{ value: 'search', label: 'فحص أدوية' }, { value: 'mine', label: 'أدويتي الحالية' }]} />}>
      {tab === 'search' ? <Search /> : <Mine />}
      <Quiet>هذه المعلومات لا تغني عن استشارة الطبيب أو الصيدلي.</Quiet>
    </Screen>
  );
}

function Search() {
  const [names, setNames] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ of: string; check?: InteractionCheck; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = names.join('|');

  useEffect(() => {
    if (names.length < 2) return;
    let current = true;
    checkInteractions(names).then(
      (check) => { if (current) setResult({ of: key, check }); },
      (e) => { if (current) setResult({ of: key, error: describeError(e) }); });
    return () => { current = false; };
    // `key` stands for the names.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const add = () => {
    setNames((all) => uniqueNames([...all, ...text.split(/[,،\n]/)]));
    setText('');
  };
  const shown = result?.of === key ? result : null;

  return (
    <>
      <Card>
        <Text style={styles.label}>أضف دواءين أو أكثر</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.input} value={text} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done"
            placeholder="Warfarin" placeholderTextColor="#6C737F" autoCorrect={false} accessibilityLabel="اسم الدواء" />
          <View style={{ width: 88 }}><Button label="إضافة" onPress={add} disabled={!text.trim()} /></View>
        </View>
        {names.length > 0 && (
          <View style={styles.names}>
            {names.map((name) => (
              <Pressable key={name} style={styles.name} onPress={() => setNames((all) => all.filter((n) => n !== name))} accessibilityRole="button" accessibilityLabel={`إزالة ${name}`}>
                <Text style={styles.nameText}>{name}</Text><Ionicons name="close" size={16} color={colors.quiet} />
              </Pressable>
            ))}
          </View>
        )}
      </Card>
      {names.length >= 2 && !shown && <ActivityIndicator color={colors.primary} />}
      {names.length >= 2 && !!shown?.error && <><ErrorText>{shown.error}</ErrorText><Button kind="plain" label="حاول مرة أخرى" onPress={() => { setResult(null); setAttempt((n) => n + 1); }} /></>}
      {names.length >= 2 && !!shown?.check && <Results check={shown.check} />}
    </>
  );
}

function Mine() {
  const page = useSubjectData((subjectId) => checkCurrentMedicines(subjectId));
  return (
    <Loaded from={page}>
      {({ names, ...check }) => (
        <>
          <Card title="الأدوية المفحوصة">{names.length ? <Text style={styles.list}>{names.join('، ')}</Text> : <Quiet>لا توجد أدوية حالية.</Quiet>}</Card>
          {names.length === 1 && <Quiet>يحتاج الفحص إلى دواءين على الأقل.</Quiet>}
          {names.length >= 2 && <Results check={check} />}
        </>
      )}
    </Loaded>
  );
}

function Results({ check: { interactions, notChecked } }: { check: InteractionCheck }) {
  return (
    <>
      {interactions.map((x) => (
        <View key={`${x.drug1}-${x.drug2}`} style={styles.result}>
          <View style={[styles.level, { backgroundColor: LEVELS[x.severity].color }]}><Text style={styles.levelText}>{LEVELS[x.severity].label}</Text></View>
          <Text style={styles.pair}>{x.drug1} + {x.drug2}</Text>
          <Text style={styles.text}>{x.description || 'قد يحدث تفاعل بين هذين الدواءين. استشر الطبيب.'}</Text>
        </View>
      ))}
      {notChecked.length > 0 && (
        <View style={[styles.result, styles.unknown]}>
          <Text style={styles.pair}>لم نتمكن من فحص: {notChecked.join('، ')}</Text>
          <Text style={styles.text}>لا توجد بيانات عن هذه الأدوية هنا. لا يعني ذلك أنها آمنة معاً، فاسأل الطبيب أو الصيدلي.</Text>
        </View>
      )}
      {interactions.length === 0 && notChecked.length === 0 && <Card><Text style={styles.text}>لم نجد تفاعلات معروفة بين هذه الأدوية.</Text></Card>}
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  inputRow: { flexDirection: 'row-reverse', gap: 10 },
  input: { flex: 1, minWidth: 0, height: 48, borderWidth: 1, borderColor: '#AEBCCB', borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: colors.text, textAlign: 'right' },
  names: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  name: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#E6F3FA' },
  nameText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  list: { fontSize: 16, lineHeight: 26, color: colors.text, textAlign: 'right' },
  result: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 8, alignItems: 'flex-end' },
  unknown: { backgroundColor: '#FFF8E6', borderColor: '#EBCF8B' },
  level: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  levelText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  pair: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'right' },
  text: { fontSize: 15, lineHeight: 24, color: '#374151', textAlign: 'right' },
});
