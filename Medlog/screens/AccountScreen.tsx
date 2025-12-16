// screens/AccountScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, Dimensions, ScrollView,
  TouchableOpacity, Image, Switch, I18nManager, Alert, Vibration, Share, Modal, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useUser } from '../contexts/UserContext';
import { createLinkCode } from '../services/dependents';
import { createAvatarUploadUrl, uploadAvatarFile, uploadAvatarAndRefresh, deleteAvatarAndRefresh } from '../services/avatars';
import { removeLocalAvatar, cacheAvatarFromApi } from '../services/avatarCache';
import { useAvatarCache } from '../init/AvatarBootGate'; 
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { logout } from '../services/auth';
import { clearAllAppData } from '../services/appCache';
import { getDependentsCached } from '../services/dependentsCache';
import { getCachedMetrics, hydrateMetrics } from '../services/metricsCache';
import { getSelectedSubjectId } from '../services/subjectSelection';
import { emit } from '../services/events';
import { on } from '../services/events';

const AVATAR = require("../assets/images/avatar.png");

const pickImagesOnly =
  // New API (SDK 51+): array of MediaType enums
  (ImagePicker as any).MediaType
    ? { mediaTypes: [(ImagePicker as any).MediaType.Images] }
    // Old API (your current types): single MediaTypeOptions enum
    : {
        mediaTypes: ImagePicker.MediaTypeOptions.Images
      };

const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

type TargetSize = 512;

export default function AccountScreen() {
  // ---- user display name ----
  const { user, loading } = useUser();
  const displayName =
    loading ? '...' :
    (user && ([user.firstName, user.lastName].filter(Boolean).join(' ') || user.email)) || 'Guest';

  // ---- self subject id (fetched from API) ----
  const [selfSubjectId, setSelfSubjectId] = useState<string | null>(null);
  const [selfLoading, setSelfLoading] = useState(true);
  const [selfFileUri, setSelfFileUri] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setSelfLoading(true);
        const id = await getSelfSubjectIdCached();   // ← cached across mounts
        if (!cancelled) setSelfSubjectId(id);
      } finally {
        if (!cancelled) setSelfLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

// Convert self avatar to a stable local file path (no signed URL)
useEffect(() => {
  let cancelled = false;
  (async () => {
    if (!selfSubjectId) { setSelfFileUri(null); return; }
    try {
      const uri = await cacheAvatarFromApi(selfSubjectId); // downloads to file:// and caches
      if (!cancelled) setSelfFileUri(uri ?? null);
    } catch {
      if (!cancelled) setSelfFileUri(null);
    }
  })();
  return () => { cancelled = true; };
}, [selfSubjectId]);

  // ---- avatar (signed view URL) ----
  // ---- PICK / PREVIEW / RESIZE / UPLOAD ----
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [targetSize, setTargetSize] = useState<TargetSize>(512);
  const [uploadBusy, setUploadBusy] = useState(false);

  async function choosePhoto() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('الإذن مطلوب', 'اسمح بالوصول للصور لاختيار صورة شخصية.');
        return;
      }

      const picked = await ImagePicker.launchImageLibraryAsync({
        ...pickImagesOnly,
        quality: 1,                                    // keep quality, we’ll resize
        allowsEditing: true,                           // system crop UI
        aspect: [1, 1],                                // square
      });

      if (picked.canceled || !picked.assets?.length) return;

      setPreviewUri(picked.assets[0].uri);
      setTargetSize(512);
      setModalOpen(true);
    } catch (e: any) {
      console.error(e);
      Alert.alert('خطأ', e?.message ?? 'تعذر اختيار الصورة.');
    }
  }

  async function confirmUpload() {
    
    if (!previewUri) return;
    if (!selfSubjectId) {
      if (selfLoading) return;
      Alert.alert('خطأ', 'لا يمكن تحديد الملف الشخصي.');
      return;
    }

    try {
      setUploadBusy(true);

      // 1) Resize/crop to chosen size (square)
      const manipulated = await ImageManipulator.manipulateAsync(
        previewUri,
        [{ resize: { width: targetSize, height: targetSize } }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      // 2) Prepare file data
      const fileUri = manipulated.uri;
      const contentType = 'image/jpeg';
      const fileName = `avatar_${targetSize}.jpg`;

      // 3) Ask backend for upload URL
      const { uploadUrl, path } = await createAvatarUploadUrl(selfSubjectId, fileName);

      // 4) Upload bytes (use fetch for absolute URLs; helper handles both)
          await uploadAvatarFile(uploadUrl, fileUri, contentType);

    // 5) Persist storage path on the profile
  const fresh = await uploadAvatarAndRefresh(selfSubjectId, fileUri, contentType, fileName);
  setSelfFileUri(fresh ?? null);
  emit('avatar:changed', { subjectId: selfSubjectId }); 
    setModalOpen(false);
    setPreviewUri(null);
    Alert.alert('تم', 'تم تحديث صورتك الشخصية.');
  } catch (e: any) {
    console.error(e);
    Alert.alert('خطأ', e?.message ?? 'تعذر رفع الصورة.');
  } finally {
    setUploadBusy(false);  const fresh = await cacheAvatarFromApi(selfSubjectId);
  setSelfFileUri(fresh ?? null);
  }
}

  function handleRemovePhoto() {
    Alert.alert(
      'تأكيد',
      'إزالة الصورة الشخصية؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إزالة',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!selfSubjectId) return;
              const fresh = await deleteAvatarAndRefresh(selfSubjectId);
              setSelfFileUri(fresh ?? null);                          // null => placeholder
              emit('avatar:changed', { subjectId: selfSubjectId }); 
              Alert.alert('تم', 'تم حذف صورتك الشخصية.');
            } catch (e: any) {
              console.error(e);
              Alert.alert('خطأ', e?.message ?? 'تعذر حذف الصورة.');
            }
          }
        }
      ]
    );
  }

  function onPressAvatar() {
    Alert.alert(
      'الصورة الشخصية',
      'اختر إجراءًا',
      [
        { text: 'تغيير الصورة', onPress: choosePhoto },
        { text: 'إزالة الصورة', onPress: handleRemovePhoto, style: 'destructive' },
        { text: 'إلغاء', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }

// --- METRICS DISPLAY LOGIC ---
const [heightText, setHeightText] = useState('—');
const [weightText, setWeightText] = useState('—');
const [bloodText, setBloodText]   = useState('—');
const [diabetesText, setDiabetesText] = useState('—');
const [bpText, setBpText] = useState('—');

async function loadBasicsOnce() {
  const sid = await getSelfSubjectIdCached();
  if (!sid) return;
  // Prefer cache; if empty, hydrate once (will fetch then cache)
  const m = (await getCachedMetrics(sid)) ?? (await hydrateMetrics(sid));
  
  if (m?.heightCm != null) setHeightText(`${m.heightCm} سم`);
  if (m?.weightKg != null) setWeightText(`${m.weightKg} كجم`);
  if (m?.bloodType) setBloodText(m.bloodType);
  if (m?.hasDiabetes !== undefined) setDiabetesText(m.hasDiabetes ? 'نعم' : 'لا');
  if (m?.hasHighBp !== undefined) setBpText(m.hasHighBp ? 'نعم' : 'لا');
}

// load on mount and whenever screen focused (but from cache)
useEffect(() => { loadBasicsOnce(); }, []);
useFocusEffect(React.useCallback(() => { loadBasicsOnce(); }, []));


  // ---- reminders / sound / language ----
  const [remindersOn, setRemindersOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [lang, setLang] = useState<'ar' | 'en'>(I18nManager.isRTL ? 'ar' : 'en');

  const handleToggleReminders = async (v: boolean) => {
    setRemindersOn(v);
    if (v) {
      Alert.alert('تم التفعيل', 'سيتم تفعيل تذكيرات الأدوية.');
      try {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('لم يتم منح الإذن', 'فعّل أذونات الإشعارات من إعدادات النظام.');
        }
      } catch (e) { console.warn('Notifications error', e); }
    } else {
      Alert.alert('تم الإيقاف', 'تم إيقاف تذكيرات الأدوية.');
      try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch {}
    }
  };
  const handleToggleSound = (v: boolean) => { setSoundOn(v); if (v) Vibration.vibrate(60); };
  const handleChangeLanguage = (next: 'ar' | 'en') => {
    if (next === lang) return;
    setLang(next);
    const wantRTL = next === 'ar';
    if (I18nManager.isRTL !== wantRTL) {
      try { I18nManager.allowRTL(wantRTL); I18nManager.forceRTL(wantRTL); } catch {}
      Alert.alert(
        next === 'ar' ? 'تغيير اللغة' : 'Language Change',
        next === 'ar'
          ? 'يحتاج التطبيق لإعادة التشغيل لتطبيق الاتجاه العربي (RTL). أعد تشغيل التطبيق.'
          : 'The app needs to restart to apply LTR. Please restart the app.'
      );
    }
  };

  // ---- link code (dependents) ----
  const [codeBusy, setCodeBusy] = useState(false);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const onGenerateCode = async () => {
    try {
      setCodeBusy(true);
      const res = await createLinkCode({ ttlMinutes: 30 });
      setLinkCode(res.code);
      setExpiresAt(res.expiresAt);
      Alert.alert('تم الإنشاء', 'تم إنشاء رمز ربط التابع.');
    } catch (e: any) {
      console.error(e);
      Alert.alert('خطأ', e?.response?.data?.error || 'تعذر إنشاء الرمز.');
    } finally {
      setCodeBusy(false);
    }
  };
  const onCopyCode = async () => { if (linkCode) { await Clipboard.setStringAsync(linkCode); Alert.alert('تم النسخ', 'تم نسخ الرمز إلى الحافظة.'); } };
  const onShareCode = async () => {
    if (!linkCode) return;
    try {
      await Share.share({
        message: `رمز ربط التابع: ${linkCode}\n${expiresAt ? `ينتهي: ${new Date(expiresAt).toLocaleString()}` : ''}`,
      });
    } catch {}

  };

  const [depCount, setDepCount] = useState<number>(0);

useEffect(() => {
  let cancelled = false;
  (async () => {
    try {
      const rows = await getDependentsCached(false); // read from cache (fast)
      if (!cancelled) setDepCount(rows.length);
    } catch {
      if (!cancelled) setDepCount(0);
    }
  })();
  return () => { cancelled = true; };
}, []);

const refreshDepCount = useCallback(async (force = false) => {
  try {
    const rows = await getDependentsCached(force);
    setDepCount(rows.length);
  } catch { setDepCount(0); }
}, []);

// on mount + focus
useEffect(() => { refreshDepCount(false); }, [refreshDepCount]);
useFocusEffect(React.useCallback(() => { refreshDepCount(true); }, [refreshDepCount]));

// on dependents change event
useEffect(() => {
  const unsub = on('dependents:changed', async () => { await refreshDepCount(true); });
  return unsub;
}, [refreshDepCount]);

  function confirmLogout() {
  Alert.alert(
    'تأكيد الخروج',
    'هل تريد تسجيل الخروج ومسح البيانات المؤقتة من هذا الجهاز؟',
    [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'تسجيل الخروج',
        style: 'destructive',
        onPress: async () => {
          try {
            // 1) cancel local scheduled stuff (best effort)
            try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch {}

            // 2) clear local caches (avatars dir, cached ids, local prefs…)
            await clearAllAppData();

            // 3) clear avatar local file state
            try {
              if (selfSubjectId) await removeLocalAvatar(selfSubjectId);
            } catch {}
            setSelfFileUri(null);

            // 4) clear auth (headers + tokens)
            await logout();

            // 5) go to login and replace history
            router.replace('/login');
          } catch (e: any) {
            console.warn('Logout error', e);
            Alert.alert('خطأ', 'تعذر إتمام تسجيل الخروج. حاول مرة أخرى.');
          }
        }
      }
    ]
  );
}

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topCircleBig} />
        <View style={styles.topCircleSmall} />
        <View style={styles.topRow}>
        </View>

        <View style={styles.profileRow}>
          <TouchableOpacity onPress={onPressAvatar} activeOpacity={0.9}>
            <Image
              key={(selfFileUri ?? 'placeholder') + ''}
              source={selfFileUri ? { uri: selfFileUri } : AVATAR}
  style={styles.avatar}
  onError={(e) => {
    console.log('Avatar <Image> error:', e.nativeEvent?.error);
    // optional: fallback to placeholder
    // no need to clear cache here; keep UI as-is
  }}
/>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={styles.name}>{displayName}</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: scale(16), paddingBottom: scale(40) }} showsVerticalScrollIndicator={false}>
        {/* Account basics */}
        <Section title="حسابي" icon={<Ionicons name="person-circle-outline" size={18} color="#007AC2" />}>
            <Row label={heightText} value="الطول :" />
            <Row label={weightText} value="الوزن :" />
            <Row label={bloodText} value="فصيلة الدم :"/>
            <Row label={diabetesText} value="داء السكري :" />
            <Row label={bpText} last value="ضغط الدم :" />
            <PrimaryButton label="تعديل" onPress={() => router.push('./edit-health')} />
        </Section>

        {/* Link code */}
        <Section title="رمز ربط التابع" icon={<Ionicons name="link-outline" size={18} color="#007AC2" />}>
          {!linkCode ? (
            <>
              <Text style={styles.note}>أنشئ رمزًا لمشاركته مع المراقب العائلي لإضافة نفسك كتابع.</Text>
              <TouchableOpacity
                onPress={onGenerateCode}
                activeOpacity={0.9}
                style={[styles.primaryBtn, codeBusy && { opacity: 0.6 }]}
                disabled={codeBusy}
              >
                <Text style={styles.primaryBtnText}>{codeBusy ? 'جاري الإنشاء...' : 'إنشاء رمز'}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.codeCard}>
              <Text style={styles.codeValue}>{linkCode}</Text>
              {expiresAt && <Text style={styles.codeExpire}>ينتهي في: {new Date(expiresAt).toLocaleString()}</Text>}
              <View style={styles.codeActions}>
                <TouchableOpacity onPress={onCopyCode} style={styles.ghostBtn} activeOpacity={0.9}>
                  <Ionicons name="copy-outline" size={16} color="#0F2644" />
                  <Text style={styles.ghostTxt}>نسخ</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onShareCode} style={styles.toolbarBtn} activeOpacity={0.9}>
                  <Ionicons name="share-outline" size={16} color="#fff" />
                  <Text style={styles.toolbarTxt}>مشاركة</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                onPress={() => { setLinkCode(null); setExpiresAt(null); }}
                style={[styles.ghostBtn, { alignSelf: 'center', marginTop: 8 }]}
                activeOpacity={0.9}
              >
                <Ionicons name="refresh-outline" size={16} color="#0F2644" />
                <Text style={styles.ghostTxt}>إنشاء رمز جديد</Text>
              </TouchableOpacity>
            </View>
          )}
        </Section>

        {/* Dependents (placeholder stats) */}
        <Section title="التابعون" icon={<Ionicons name="people-outline" size={18} color="#007AC2" />}>
  <View style={styles.statBox}>
    <Text style={styles.statLabel}>عدد التابعين</Text>
    <Text style={styles.statValue}>{depCount}</Text>
    {/* Optional: show when last refreshed, or hide this line */}
    {/* <Text style={styles.statHint}>آخر تحديث: الآن</Text> */}
  </View>
</Section>


        {/* Notifications */}
        <Section title="التذكيرات والتنبيهات" icon={<Ionicons name="notifications-outline" size={18} color="#007AC2" />}>
          <ToggleRow label="تشغيل التذكيرات" value={remindersOn} onValueChange={handleToggleReminders} />
          <ToggleRow label="الصوت والاهتزاز" value={soundOn} onValueChange={setSoundOn} last />
          <SmallNote text="تم ربط التبديلات بإشعارات النظام (طلب إذن + مثال إلغاء)." />
        </Section>

        {/* App settings */}
        <Section title="إعدادات التطبيق" icon={<Ionicons name="settings-outline" size={18} color="#007AC2" />}>
          <View style={styles.langRow}>
            <Text style={styles.rowLabel}>اللغة</Text>
            <View style={styles.langOptions}>
              <LangChip label="العربية" selected={lang === 'ar'} onPress={() => handleChangeLanguage('ar')} />
              <LangChip label="English" selected={lang === 'en'} onPress={() => handleChangeLanguage('en')} />
            </View>
          </View>
        </Section>

        {/* Support */}
        <Section title="الدعم والمساعدة" icon={<Ionicons name="help-circle-outline" size={18} color="#007AC2" />}>
  <LinkRow label="تواصل معنا" onPress={() => router.push('./support')} />
  <Row label="إصدار التطبيق" value="v1.0.0" />
  <LinkRow label="تسجيل الخروج" onPress={confirmLogout} danger last />
</Section>
      </ScrollView>

      {/* ---- PREVIEW / SIZE MODAL ---- */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => !uploadBusy && setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>معاينة الصورة</Text>

            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="cover" />
            ) : (
              <View style={[styles.previewImage, { alignItems: 'center', justifyContent: 'center' }]}>
                <Text>لا توجد صورة</Text>
              </View>
            )}
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => !uploadBusy && setModalOpen(false)} style={styles.ghostBtn} disabled={uploadBusy}>
                <Text style={styles.ghostTxt}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmUpload} style={styles.toolbarBtn} disabled={uploadBusy}>
                {uploadBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.toolbarTxt}>تأكيد ورفع</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------- Reusable parts ------- */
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

function LangChip({ label, selected, onPress }:{
  label: string; selected?: boolean; onPress: ()=>void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.langChip, selected && styles.langChipSelected]}
      activeOpacity={0.9}
    >
      <Text style={[styles.langChipText, selected && styles.langChipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: ()=>void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.primaryBtn}>
      <Text style={styles.primaryBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

/* ----------------- Styles ----------------- */
const CARD_W = scale(343);
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },

  topBar: {
    height: scale(110),
    backgroundColor: '#007bc287',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    paddingHorizontal: scale(16),
    paddingTop: scale(20),
    justifyContent: 'flex-end',
  },
  topCircleBig: {
    position: 'absolute', top: -150, left: -100, width: 260, height: 280,
    borderRadius: 120, backgroundColor: '#007AC2',
  },
  topCircleSmall: {
    position: 'absolute', top: -120, left: 20, width: 200, height: 200,
    borderRadius: 100, backgroundColor: '#007bc287', opacity: 0.9,
  },
  topRow: {
    position: 'absolute', top: scale(18), left: scale(16), right: scale(16),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
 
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: scale(16) },
  avatar: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: '#fff', marginRight: scale(12), backgroundColor: '#EEE' },
  name: { fontSize: 25, fontWeight: '700', color: '#111827', textAlign: 'right', marginRight: 10 },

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
  rowLabel: { fontSize: 15, color: '#6C737F', textAlign: 'right' },
  rowValue: { fontSize: 15, color: '#000000ff', textAlign: 'right', marginBottom: 6 },
  rowValueSmall: { fontSize: 12, color: '#6C737F', textAlign: 'right' },
  rowDivider: { height: 1, backgroundColor: '#E5E7EB', marginTop: scale(12) },

  note: { fontSize: 12, color: '#6C737F', textAlign: 'right', marginTop: 4 },

  langRow: { marginBottom: scale(12) },
  langOptions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end', marginTop: 8 },
  langChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
    borderColor: '#D1D5DB', backgroundColor: '#FFF',
  },
  langChipSelected: { backgroundColor: '#007AC2' },
  langChipText: { fontSize: 13, color: '#111827' },
  langChipTextSelected: { color: '#FFF', fontWeight: '700' },

  statBox: { alignItems: 'center', paddingVertical: 8 },
  statLabel: { fontSize: 13, color: '#6C737F', marginBottom: 6 },
  statValue: { fontSize: 28, fontWeight: '800', color: '#111827', marginBottom: 4 },
  statHint: { fontSize: 12, color: '#6C737F' },

  primaryBtn: { backgroundColor: '#007AC2', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },

  // code card
  codeCard: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 12, backgroundColor: '#fff', marginTop: 8 },
  codeValue: { textAlign: 'center', fontSize: 22, fontWeight: '800', letterSpacing: 2, color: '#0F2644' },
  codeExpire: { textAlign: 'center', marginTop: 6, color: '#6C737F', fontSize: 12 },
  codeActions: { marginTop: 12, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  ghostBtn: {
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1,
    borderColor: '#E6EDF5', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 8
  },
  ghostTxt: { fontSize: 14, fontWeight: '700', color: '#0F2644' },
  toolbarBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: '#007AC2', flexDirection: 'row', alignItems: 'center', gap: 8 },
  toolbarTxt: { fontSize: 14, fontWeight: '800', color: '#fff' },

  // modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', borderRadius: 16, backgroundColor: '#fff', padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F2644', textAlign: 'center', marginBottom: 10 },
  previewImage: { width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: '#EEE' },
  modalSubtitle: { marginTop: 12, fontSize: 14, color: '#111827', textAlign: 'right' },
  sizeRow: { marginTop: 8, flexDirection: 'row-reverse', gap: 8 },
  sizeChip: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff' },
  sizeChipOn: { backgroundColor: '#007AC2', borderColor: '#007AC2' },
  sizeChipTxt: { color: '#111827' },
  sizeChipTxtOn: { color: '#fff', fontWeight: '700' },
  modalActions: { marginTop: 14, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
});