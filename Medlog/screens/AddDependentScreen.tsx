import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { Button, Card, Chip, Chips, colors, ErrorText, Quiet, Screen } from '../components/ui';
import { describeError } from '../services/api';
import { CANON_TO_REL, linkDependentByCode, type CanonRelation } from '../services/dependents';
import { clearDependentsCache } from '../services/dependentsCache';
import { showMessage } from '../services/dialogs';

const RELATIONS = Object.keys(CANON_TO_REL) as CanonRelation[];

export default function AddDependentScreen() {
  const [code, setCode] = useState('');
  const [relation, setRelation] = useState<CanonRelation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    if (!code.trim()) return setError('أدخل رمز الربط.');
    if (!relation) return setError('اختر صلة القرابة.');
    setBusy(true);
    setError(null);
    try {
      const { name } = await linkDependentByCode({ code: code.trim().toUpperCase(), relation });
      clearDependentsCache();
      showMessage('تم الربط', `يمكنك الآن متابعة سجل ${name}.`);
      router.back();
    } catch (e) {
      setError(describeError(e, { 400: 'الرمز غير صحيح أو انتهت صلاحيته أو استُخدم من قبل. اطلب رمزًا جديدًا.' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="إضافة تابع">
      <Quiet>ينشئ الشخص رمز الربط من صفحة «حسابي» في تطبيقه، ويعمل الرمز مرة واحدة لمدة 30 دقيقة.</Quiet>
      <Card title="رمز الربط">
        <TextInput style={styles.input} value={code} onChangeText={(v) => { setCode(v); setError(null); }} autoCapitalize="characters" autoCorrect={false} maxLength={8} accessibilityLabel="رمز الربط" />
      </Card>
      <Card title="ما صلته بك؟">
        <Chips>{RELATIONS.map((r) => <Chip key={r} label={CANON_TO_REL[r]} active={relation === r} onPress={() => { setRelation(r); setError(null); }} />)}</Chips>
      </Card>
      {!!error && <ErrorText>{error}</ErrorText>}
      <Button label="ربط" busy={busy} onPress={add} />
      <Text style={styles.space} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { height: 58, borderWidth: 1, borderColor: '#AEBCCB', borderRadius: 12, fontSize: 24, fontWeight: '700', letterSpacing: 4, textAlign: 'center', color: colors.text },
  space: { height: 8 },
});
