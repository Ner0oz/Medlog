import * as Clipboard from 'expo-clipboard';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Platform, Share, StyleSheet, Switch, Text, View } from 'react-native';
import app from '../app.json';
import { Button, Card, colors, Quiet, Screen } from '../components/ui';
import { useUser } from '../contexts/UserContext';
import { useAvatar } from '../hooks/useAvatar';
import { useSubjectData } from '../hooks/useSubject';
import { describeError } from '../services/api';
import { changeAvatar, removeAvatar } from '../services/avatars';
import { createLinkCode } from '../services/dependents';
import { askToConfirm, showMessage } from '../services/dialogs';
import { getReminderSettings, saveReminderSettings, planReminders, type ReminderSettings } from '../services/reminders';
import { IS_DEMO } from '../services/server';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { formatTime } from '../utils/dates';

const AVATAR = require('../assets/images/avatar.png');

export default function AccountScreen() {
  const { user, logout } = useUser();
  const { data: selfId } = useSubjectData(() => getSelfSubjectIdCached());
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');

  const signOut = async () => {
    if (await askToConfirm({ title: 'تسجيل الخروج', message: IS_DEMO ? 'سينتهي هذا العرض، ويمكنك بدء عرض جديد متى شئت.' : 'ستُمسح بياناتك من هذا الجهاز وتبقى محفوظة في حسابك.', confirm: 'تسجيل الخروج', destructive: true })) await logout();
  };

  return (
    <Screen title="حسابي" back={false}>
      <Card>
        <Picture subjectId={selfId ?? null} />
        <Text style={styles.name}>{name || user?.email}</Text>
        {!!name && !!user?.email && <Text style={styles.email}>{user.email}</Text>}
        <Button kind="plain" label="بياناتي الصحية" onPress={() => router.push('/edit-health')} />
      </Card>
      <LinkCode />
      <Reminders />
      <Button kind="plain" label="تسجيل الخروج" onPress={signOut} />
      <Text style={styles.version}>MedLog {app.expo.version}</Text>
    </Screen>
  );
}

function Picture({ subjectId }: { subjectId: string | null }) {
  const uri = useAvatar(subjectId);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      showMessage('خطأ', describeError(e, { 503: 'حفظ الصور غير متاح على هذا الخادم.' }));
    } finally {
      setBusy(false);
    }
  };

  const change = () => run(async () => {
    if (!subjectId) return;
    // The system's picker only hands over the chosen photo, so no permission is needed.
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
    if (picked.canceled) return;
    const small = await ImageManipulator.manipulateAsync(picked.assets[0].uri, [{ resize: { width: 512 } }], { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG });
    await changeAvatar(subjectId, small.uri);
  });
  const remove = async () => {
    if (subjectId && await askToConfirm({ title: 'إزالة الصورة', message: 'هل تريد إزالة صورتك الشخصية؟', confirm: 'إزالة', destructive: true })) await run(() => removeAvatar(subjectId));
  };

  return (
    <View style={styles.pictureRow}>
      <Image source={uri ? { uri } : AVATAR} style={styles.picture} />
      {/* Demos have nowhere to keep pictures. */}
      {!IS_DEMO && <View style={{ flex: 1, gap: 8 }}>
        <Button kind="plain" label="تغيير الصورة" busy={busy} disabled={!subjectId} onPress={change} />
        {!!uri && <Button kind="plain" label="إزالة الصورة" disabled={busy} onPress={remove} />}
      </View>}
    </View>
  );
}

function LinkCode() {
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      setCode(await createLinkCode());
    } catch (e) {
      showMessage('خطأ', describeError(e));
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => { if (code) { await Clipboard.setStringAsync(code.code); showMessage('تم النسخ', 'نُسخ رمز الربط.'); } };
  const share = () => code && Share.share({ message: `رمز الربط في MedLog: ${code.code}` }).catch(() => {});

  return (
    <Card title="رمز الربط">
      <Quiet>أعطِ هذا الرمز لمن يتابع صحتك. سيتمكن من رؤية سجلك وتعديله.</Quiet>
      {code && (
        <View style={styles.codeBox}>
          <Text style={styles.code} selectable>{code.code}</Text>
          <Text style={styles.email}>صالح حتى {formatTime(new Date(code.expiresAt))}، ويُستخدم مرة واحدة</Text>
        </View>
      )}
      {code && <View style={styles.pair}><View style={{ flex: 1 }}><Button label="نسخ" onPress={copy} /></View>
        {Platform.OS !== 'web' && <View style={{ flex: 1 }}><Button kind="plain" label="مشاركة" onPress={share} /></View>}</View>}
      <Button kind={code ? 'plain' : 'primary'} label={code ? 'إنشاء رمز جديد' : 'إنشاء رمز'} busy={busy} onPress={create} />
    </Card>
  );
}

function Reminders() {
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  useEffect(() => { getReminderSettings().then(setSettings).catch(() => {}); }, []);
  if (!settings) return null;

  const update = async (change: Partial<ReminderSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    try {
      await saveReminderSettings(next);
      if (next.on && !(await planReminders())) showMessage('الإشعارات متوقفة', 'فعّل إشعارات MedLog من إعدادات الجهاز لتصلك التذكيرات.');
    } catch {
      showMessage('لم تُحدّث التذكيرات', 'حُفظ اختيارك، وستُحدّث التذكيرات عند الاتصال بالإنترنت.');
    }
  };

  return (
    <Card title="تذكيرات الأدوية">
      <Toggle label="تذكيري بمواعيد الجرعات" value={settings.on} onChange={(on) => update({ on })} />
      <Toggle label="مع صوت" value={settings.sound} disabled={!settings.on} onChange={(sound) => update({ sound })} />
      {Platform.OS === 'web' && <Quiet>تصل التذكيرات على الهاتف فقط.</Quiet>}
    </Card>
  );
}

const Toggle = ({ label, value, disabled, onChange }: { label: string; value: boolean; disabled?: boolean; onChange: (v: boolean) => void }) => (
  <View style={styles.toggle}><Text style={[styles.toggleText, disabled && { opacity: 0.5 }]}>{label}</Text>
    <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: colors.primary, false: '#AEBCCB' }} thumbColor="#fff" accessibilityLabel={label} /></View>
);

const styles = StyleSheet.create({
  pictureRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 16 },
  picture: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.bg },
  name: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'right' },
  email: { fontSize: 14, color: colors.quiet, textAlign: 'right' },
  codeBox: { backgroundColor: '#E6F3FA', borderRadius: 12, padding: 16, alignItems: 'center', gap: 6 },
  code: { fontSize: 30, fontWeight: '700', letterSpacing: 5, color: colors.ink },
  pair: { flexDirection: 'row-reverse', gap: 10 },
  toggle: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  toggleText: { fontSize: 16, color: colors.text },
  version: { textAlign: 'center', color: colors.quiet, fontSize: 14 },
});
