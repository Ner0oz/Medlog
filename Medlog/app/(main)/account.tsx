// app/drug-calendar.tsx
import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, Dimensions, ScrollView,
  TouchableOpacity, Image, Switch, I18nManager
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useUser } from '../../contexts/UserContext';

const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

// 🖼️ Assets
const AVATAR = require('../../assets/images/avatar.png');

export default function AccountScreen() {
  const { user } = (useUser?.() as { user: any }) || { user: null };

  const [remindersOn, setRemindersOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [shareConsent, setShareConsent] = useState(false);
  const [biometric, setBiometric] = useState(false);

  // Name shown in the profile row
  const displayName = useMemo(() => {
    const first = user?.firstName;
    const last = user?.lastName;
    const email = user?.email;
    if (first || last) return [first, last].filter(Boolean).join(' ');
    if (email) return String(email).split('@')[0];
    return 'ضيف';
  }, [user]);

  // Meta line: phone + email, with graceful masking for KSA phones
  const metaLine = useMemo(() => {
    const phone = user?.phone || user?.phoneNumber || '';
    const email = user?.email || '';
    const maskedPhone = phone ? maskKsaPhone(phone) : '';
    return [maskedPhone, email].filter(Boolean).join(' • ');
  }, [user]);

  // Optional avatar URL support
  const avatarSource =
    user?.avatarUrl || user?.photoURL
      ? { uri: user.avatarUrl ?? user.photoURL }
      : AVATAR;

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topCircleBig} />
        <View style={styles.topCircleSmall} />
        <View style={styles.topRow}>
          <Text style={styles.topTitle}>حسابي</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} hitSlop={{top:10,bottom:10,left:10,right:10}}>
            <Ionicons name={I18nManager.isRTL ? "arrow-forward" : "arrow-back"} size={22} color="#073B5B" />
          </TouchableOpacity>
        </View>

        <View style={styles.profileRow}>
          <Image source={avatarSource} style={styles.avatar} />
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.meta}>{metaLine || '—'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('./edit-profile')} style={styles.editPill}>
            <Ionicons name="create-outline" size={16} color="#fff" />
            <Text style={styles.editPillText}>تعديل</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: scale(16), paddingBottom: scale(40) }} showsVerticalScrollIndicator={false}>
        {/* الملف الصحي */}
        <Section title="الملف الصحي" icon={<MaterialCommunityIcons name="medical-bag" size={18} color="#007AC2" />}>
          <Row label="فصيلة الدم" value="O+" />
          <Row label="الحساسيات" value="بنسلين، فول سوداني" />
          <Row label="الأمراض المزمنة" value="—" />
          <Row label="جهة اتصال للطوارئ" value="حسن الغامدي • 059xxxxxxx" last />
          <PrimaryButton label="تعديل الملف الصحي" onPress={() => router.push('./health-profile')} />
        </Section>

        {/* التذكيرات والتنبيهات */}
        <Section title="التذكيرات والتنبيهات" icon={<Ionicons name="notifications-outline" size={18} color="#007AC2" />}>
          <ToggleRow label="تشغيل التذكيرات" value={remindersOn} onValueChange={setRemindersOn} />
          <ToggleRow label="الصوت والاهتزاز" value={soundOn} onValueChange={setSoundOn} last />
          <SmallNote text="يمكنك تخصيص أوقات التذكير الافتراضية من إعدادات الأدوية." />
        </Section>

        {/* التابعون */}
        <Section title="التابعون" icon={<Ionicons name="people-outline" size={18} color="#007AC2" />}>
          <Row label="عدد التابعين" value="2" />
          <Row label="آخر تحديث" value="قبل يومين" last />
          <PrimaryButton label="إدارة التابعين" onPress={() => router.push('./dependents')} />
        </Section>

        {/* الخصوصية والبيانات */}
        <Section title="الخصوصية والبيانات" icon={<Ionicons name="shield-checkmark-outline" size={18} color="#007AC2" />}>
          <ToggleRow label="موافقة مشاركة البيانات مع مزوّدي الرعاية" value={shareConsent} onValueChange={setShareConsent} />
          <LinkRow label="تصدير السجل الطبي (PDF/CSV)" onPress={() => { /* TODO */ }} />
          <LinkRow label="حذف جميع بياناتي" danger onPress={() => { /* TODO: تأكيد قبل الحذف */ }} last />
        </Section>

        {/* إعدادات التطبيق */}
        <Section title="إعدادات التطبيق" icon={<Ionicons name="settings-outline" size={18} color="#007AC2" />}>
          <LinkRow label="اللغة" value="العربية" onPress={() => router.push('./language')} />
          <LinkRow label="المظهر" value="افتراضي" onPress={() => router.push('./theme')} />
          <ToggleRow label="تسجيل الدخول بالقياسات الحيوية" value={biometric} onValueChange={setBiometric} last />
        </Section>

        {/* الدعم والمساعدة */}
        <Section title="الدعم والمساعدة" icon={<Ionicons name="help-circle-outline" size={18} color="#007AC2" />}>
          <LinkRow label="الأسئلة الشائعة" onPress={() => router.push('./faq')} />
          <LinkRow label="تواصل معنا" onPress={() => router.push('./support')} />
          <Row label="إصدار التطبيق" value="v1.0.0" last />
        </Section>
      </ScrollView>
    </View>
  );
}

/* ------- Helpers ------- */
function maskKsaPhone(raw: string): string {
  const digits = (raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  let local = digits;
  if (digits.startsWith('00966')) local = digits.slice(5);
  else if (digits.startsWith('966')) local = digits.slice(3);
  if (local.startsWith('05')) local = local.slice(1); // 5xxxxxxxx
  if (!local) return '';
  // +966 5x xxx xxxx (minimal masking)
  return `+966 ${local[0]}${local[1] ?? 'x'} xxx xxxx`;
}

/* ------- Reusable UI ------- */
function Section({ title, icon, children }: { title: string; icon?: React.ReactElement; children: React.ReactNode }) {
  return (
    <View style={styles.cardShadowOuter}>
      <View style={styles.cardShadowInner}>
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {icon ? <View style={styles.sectionIcon}>{icon}</View> : null}
          </View>
          {children}
        </View>
      </View>
    </View>
  );
}

function Row({ label, value, last }: { label: string; value?: string; last?: boolean }) {
  return (
    <View style={[styles.row, last && { marginBottom: 0 }]}>
      <Text style={styles.rowValue}>{value ?? ''}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
      {!last && <View style={styles.rowDivider} />}
    </View>
  );
}

function ToggleRow({ label, value, onValueChange, last }:{
  label: string; value: boolean; onValueChange: (v:boolean)=>void; last?: boolean;
}) {
  return (
    <View style={[styles.row, last && { marginBottom: 0 }]}>
      <Switch value={value} onValueChange={onValueChange} />
      <Text style={styles.rowLabel}>{label}</Text>
      {!last && <View style={styles.rowDivider} />}
    </View>
  );
}

function LinkRow({ label, value, onPress, danger, last }:{
  label: string; value?: string; onPress: ()=>void; danger?: boolean; last?: boolean;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[styles.row, last && { marginBottom: 0 }]}>
      <Ionicons name="chevron-back" size={18} color="#9CA3AF" style={{ transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] }} />
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text style={[styles.rowLabel, danger && { color: '#B91C1C', fontWeight: '700' }]}>{label}</Text>
        {value ? <Text style={styles.rowValueSmall}>{value}</Text> : null}
      </View>
      {!last && <View style={styles.rowDivider} />}
    </TouchableOpacity>
  );
}

function SmallNote({ text }:{ text: string }) {
  return <Text style={styles.note}>{text}</Text>;
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{
      backgroundColor: '#007AC2',
      borderRadius: 8,
      paddingVertical: 10,
      alignItems: 'center',
      marginTop: 10,
      marginBottom: 4,
    }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </TouchableOpacity>
  );
}

/* ----------------- Styles ----------------- */
const CARD_W = scale(343);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },

  topBar: {
    height: scale(150),
    backgroundColor: '#007bc287',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    paddingHorizontal: scale(16),
    paddingTop: scale(20),
    justifyContent: 'flex-end',
  },
  topCircleBig: {
    position: 'absolute', top: -150, left: -100, width: 260, height: 280, borderRadius: 120, backgroundColor: '#007AC2',
  },
  topCircleSmall: {
    position: 'absolute', top: -120, left: 20, width: 200, height: 200, borderRadius: 100, backgroundColor: '#007bc287', opacity: 0.9,
  },
  topRow: {
    position: 'absolute', top: scale(18), left: scale(16), right: scale(16), flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  topTitle: { fontSize: 18, fontWeight: '700', color: '#073B5B' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  profileRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: scale(16),
  },
  avatar: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: '#fff', marginRight: scale(12) },
  name: { fontSize: 18, fontWeight: '700', color: '#111827', textAlign: 'right' },
  meta: { fontSize: 12, color: '#6C737F', textAlign: 'right', marginTop: 2 },
  editPill: {
    flexDirection: 'row', backgroundColor: '#007AC2', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 999, alignItems: 'center', gap: 6, marginLeft: scale(12),
  },
  editPillText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  cardShadowOuter: {
    width: CARD_W, borderRadius: 16, backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2,
    alignSelf: 'center', marginTop: scale(16),
  },
  cardShadowInner: {
    borderRadius: 16, backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 4,
  },
  card: { borderRadius: 16, backgroundColor: '#FFFFFF', padding: scale(16) },

  sectionHeader: { flexDirection: 'row-reverse', alignItems: 'center', marginBottom: scale(8) },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginLeft: 8 },
  sectionIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E6F3FA', alignItems: 'center', justifyContent: 'center' },

  row: { marginBottom: scale(12) },
  rowLabel: { fontSize: 14, color: '#111827', textAlign: 'right' },
  rowValue: { fontSize: 14, color: '#6C737F', textAlign: 'right', marginBottom: 6 },
  rowValueSmall: { fontSize: 12, color: '#6C737F', textAlign: 'right' },
  rowDivider: { height: 1, backgroundColor: '#E5E7EB', marginTop: scale(12) },

  note: { fontSize: 12, color: '#6C737F', textAlign: 'right', marginTop: scale(4) },
});
