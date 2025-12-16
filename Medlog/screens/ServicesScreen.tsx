// screens/ServicesScreen.tsx
import React, { useMemo, useEffect, useRef, useState, JSX } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions, I18nManager,
  ScrollView, Image, Modal, FlatList, ActivityIndicator
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useUser } from '../contexts/UserContext';
import { useAvatarCache } from '../init/AvatarBootGate';
import { useFocusEffect } from '@react-navigation/native';
import { getSelectedSubjectId } from '../services/subjectSelection';

import { fetchDependents, type DependentRow } from '../services/dependents';
import { getSelfSubjectIdCached } from '../services/selfSubjectIdCache';
import { cacheAvatarFromApi } from '../services/avatarCache';
import { setSelectedSubjectId as saveSelectedSubjectId } from '../services/subjectSelection';
import { on } from '../services/events';

const ion = (name: React.ComponentProps<typeof Ionicons>['name']) =>
  ({ lib: 'Ionicons' as const, name });

const mci = (name: React.ComponentProps<typeof MaterialCommunityIcons>['name']) =>
  ({ lib: 'MaterialCommunityIcons' as const, name });


type IconSpec =
  | { lib: 'Ionicons'; name: React.ComponentProps<typeof Ionicons>['name'] }
  | { lib: 'MaterialCommunityIcons'; name: React.ComponentProps<typeof MaterialCommunityIcons>['name'] };

type ServiceItem = {
  label: string;
  icon: IconSpec;
  desc: string;
  onPress: () => void;
};

type SubjectOption = { id: string | null; name: string; avatarUri: string | null };

function TopBar({
  name = 'ضيف',
  avatarUri,
  showArrow,
  menuOpen,
  onPressName,
}: {
  name?: string;
  avatarUri?: string | null;
  showArrow?: boolean;
  menuOpen?: boolean;
  onPressName?: () => void;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topCircleBig} />

      <TouchableOpacity
        activeOpacity={showArrow ? 0.8 : 1}
        onPress={showArrow ? onPressName : undefined}
        style={styles.greetingWrap}
        disabled={!showArrow}
      >
        <View style={styles.nameRow}>
          <Text style={styles.greeting} numberOfLines={1}>{name || '—'}</Text>
          {showArrow ? (
            <Ionicons
              name="chevron-down"
              size={18}
              color="#111827"
              style={{ marginHorizontal: 6, opacity: 0.9, transform: [{ rotate: menuOpen ? '180deg' : '0deg' }] }}
            />
          ) : null}
        </View>
      </TouchableOpacity>

      <Image
        source={avatarUri ? { uri: avatarUri } : require('../assets/images/avatar.png')}
        style={styles.avatar}
      />
    </View>
  );
}

function SubjectPickerModal({
  visible,
  options,
  selectedId,
  loading,
  onClose,
  onSelect,
}: {
  visible: boolean;
  options: SubjectOption[];
  selectedId: string | null;
  loading: boolean;
  onClose: () => void;
  onSelect: (opt: SubjectOption) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose}>
        <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
          <Text style={styles.modalTitle}>اختر الحساب</Text>

          {loading ? (
            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: '#6C737F' }}>جاري التحميل…</Text>
            </View>
          ) : null}

          <FlatList
            data={options}
            keyExtractor={(o, idx) => (o.id ?? 'self') + '-' + idx}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => {
              const active = item.id === selectedId;
              return (
                <TouchableOpacity
                  style={[styles.optRow, active && styles.optRowActive]}
                  onPress={() => { onSelect(item); onClose(); }}
                  activeOpacity={0.8}
                >
                  <Image
                    source={item.avatarUri ? { uri: item.avatarUri } : require('../assets/images/avatar.png')}
                    style={styles.optAvatar}
                  />
                  <Text style={[styles.optName, active && styles.optNameActive]} numberOfLines={1}>
                    {item.name || '—'}
                  </Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <Text style={{ textAlign: 'center', color: '#6C737F', paddingVertical: 12 }}>
                لا توجد عناصر
              </Text>
            }
          />
          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.modalCloseTxt}>إغلاق</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

export default function ServicesScreen(): JSX.Element {
  const router = useRouter();
  const { user } = useUser() || { user: null };
  const { selfLocalUri } = useAvatarCache();
  const [selfId, setSelfId] = useState<string | null>(null);
const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
const [idsReady, setIdsReady] = useState(false);

// Ensure we have a valid selfId once (even after switching accounts)
useFocusEffect(
  React.useCallback(() => {
    let canceled = false;
    (async () => {
      if (!selfId) {
        const sid = await getSelfSubjectIdCached({ force: true });
        if (!canceled && sid) {
          setSelfId(sid);
          setSelectedSubjectId(prev => prev ?? sid); // first-time default to self
        }
      }
    })();
    return () => { canceled = true; };
  }, [selfId])
);

// Fetch avatar when ids change (not only on focus)
useEffect(() => {
  let dead = false;
  (async () => {
    const sid = selectedSubjectId ?? selfId ?? null;
    if (!sid) return;
    const uri = await cacheAvatarFromApi(sid); // uses cached file:// if present
    if (!dead) {
      setOptions(prev => prev.map(o => (o.id === sid ? { ...o, avatarUri: uri ?? null } : o)));
    }
  })();
  return () => { dead = true; };
}, [selectedSubjectId, selfId]);


  const displayName = useMemo(() => {
    const first = (user as any)?.firstName as string | undefined;
    if (first && first.trim()) return first;
    const email = (user as any)?.email as string | undefined;
    return first || email || 'Guest';
  }, [user]);

  // selection
  const [selectedName, setSelectedName] = useState<string>(displayName);
  
useFocusEffect(
  React.useCallback(() => {
    let cancelled = false;
    (async () => {
      try {
        const [me, saved] = await Promise.all([
          getSelfSubjectIdCached(),
          getSelectedSubjectId(),
        ]);
        if (!cancelled) {
          setSelfId(me ?? null);
          // If nothing selected yet, default to self
          setSelectedSubjectId((saved ?? me) ?? null);
        }
      } finally {
        if (!cancelled) setIdsReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [])
);

  // dropdown state/data
  const [menuOpen, setMenuOpen] = useState(false);
   const [options, setOptions] = useState<SubjectOption[]>(
   [{ id: null, name: displayName, avatarUri: null }]
 );
  const [loadingOptions, setLoadingOptions] = useState(true);
  const primedOnce = useRef(false);

  // prime avatars with one call then cache
  async function primeAvatar(subjectId: string | null): Promise<string | null> {
    if (!subjectId) return selfLocalUri ?? null;
    return await cacheAvatarFromApi(subjectId);
  }

  // load self + dependents once; keep placeholder visible meanwhile
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (primedOnce.current) return;
      primedOnce.current = true;
      try {
        setLoadingOptions(true);

        // self id
        const sid = await getSelfSubjectIdCached().catch(() => null);
        if (cancelled) return;

        // prime self avatar (one call then cached)
        const selfUri = await primeAvatar(sid);
        const me: SubjectOption = {
          id: sid,
          name: displayName,
          avatarUri: selfUri ?? null,
        };

        // optimistic selection
        setSelectedSubjectId(sid);
        setSelectedName(me.name);

        // dependents
        const deps: DependentRow[] = await fetchDependents().catch(() => []);
        const depIds = deps.map(d => d.id);
        const depUris = await Promise.all(depIds.map(id => primeAvatar(id)));
        const depOptions: SubjectOption[] = deps.map((d, i) => ({
          id: d.id,
          name: d.name || '—',
          avatarUri: depUris[i] ?? null,
        }));

        const all = [me, ...depOptions];
        if (!cancelled) setOptions(all);
      } catch (e) {
        console.log('[Services] load error', e);
        // keep the seeded "Me" option
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    })();
    return () => { cancelled = true; };
  }, [displayName, selfLocalUri]);

useEffect(() => {
  const unsub = on('avatar:changed', async ({ subjectId }) => {
    // if the changed subject is currently selected, refresh its URI
    const targetId = selectedSubjectId ?? selfId ?? null;
    if (!targetId || subjectId !== targetId) return;

    const uri = await cacheAvatarFromApi(subjectId, { force: true });
    // update options array with the new uri
    setOptions(prev =>
      prev.map(o => (o.id === targetId ? { ...o, avatarUri: uri ?? null } : o))
    );
  });
  return unsub;
}, [selectedSubjectId, selfId]);

const [avatarLoading, setAvatarLoading] = useState(false);

// Optional: ensure freshness whenever screen gains focus
useFocusEffect(
  React.useCallback(() => {
    let dead = false;
    (async () => {
      const targetId = selectedSubjectId ?? selfId ?? null;
      if (!targetId) return;
      setAvatarLoading(true);
      const uri = await cacheAvatarFromApi(targetId, { force: true });
      if (!dead) {
        setOptions(prev => prev.map(o => (o.id === targetId ? { ...o, avatarUri: uri ?? null } : o)));
        setAvatarLoading(false);
      }
    })();
    return () => { dead = true; };
  }, [selectedSubjectId, selfId])
);

  // show arrow only if we actually have dependents (more than 1 option)
  const showArrow = options.length > 1;

  // your services (unchanged except we pass subjectId)
const isSelf = !selectedSubjectId || (selfId && selectedSubjectId === selfId);
const activeSubjectId = selectedSubjectId ?? selfId ?? '';

const items: ServiceItem[] = [
  {
    label: 'إدارة الأدوية',
    icon: mci('pill'),
    desc: 'نظّم أدويتك عبر تقويم ذكي: أضف/عدّل/احذف الجرعات، حدِّد مدة الاستخدام، واحصل على تذكيرات وسجّل تناولك.',
    onPress: () => router.push({ pathname: '/drug-calendar', params: { subjectId: activeSubjectId } }),
  },
  // يظهر فقط عند اختيار نفسك
  ...(isSelf ? [{
    label: 'إدارة التابعين',
    icon: ion('people'),
    desc: 'إدارة حسابات التابعين بإضافة بياناتهم ومتابعة أدويتهم ومؤشراتهم بسهولة من حساب واحد.',
    onPress: () => router.push({ pathname: '/dependents', params: { subjectId: activeSubjectId } }),
  }] as ServiceItem[] : []),
  {
    label: 'إدارة المؤشرات الحيوية',
    icon: mci('heart-pulse'),
    desc: 'اعرض وسجّل قراءات الضغط والسكر مع تنبيهات عند الخروج عن المعدّل الطبيعي.',
    onPress: () => router.push({ pathname: '/(main)/vitals-bloodpressure', params: { subjectId: activeSubjectId } }),
  },
  {
    label: 'السجل الطبي الشامل',
    icon: mci('clipboard-text'),
    desc: 'استعرض سجلك الطبي المصرَّح به وشارك البيانات مع الجهات الطبية عند الحاجة.',
    onPress: () => router.push({ pathname: '/(main)/medical-record', params: { subjectId: activeSubjectId } }),
  },
];

// after your other hooks
useEffect(() => {
  const opt =
    options.find(o => o.id === selectedSubjectId) ??
    options.find(o => o.id === selfId); // fallback to self
  if (opt && opt.name) setSelectedName(opt.name);
}, [options, selectedSubjectId, selfId]);

const currentOption = useMemo(() => {
  // if selectedSubjectId is null/empty, treat as self
  const targetId = selectedSubjectId ?? selfId ?? null;
  if (!targetId) return null;
  return options.find(o => o.id === targetId) ?? null;
}, [options, selectedSubjectId, selfId]);

const currentAvatarUri =
  currentOption?.avatarUri || null;

  return (
    <View style={styles.screen}>
      <TopBar
        name={selectedName}
        avatarUri={!avatarLoading ? (currentAvatarUri || null) : null}
        showArrow={showArrow}
        menuOpen={menuOpen}
        onPressName={() => setMenuOpen(true)}
      />

<SubjectPickerModal
  visible={menuOpen}
  options={options}
  selectedId={selectedSubjectId}
  loading={loadingOptions}
  onClose={() => setMenuOpen(false)}
  onSelect={async (opt) => {
    const nextId = opt.id ?? null;
    setSelectedSubjectId(nextId);
    setSelectedName(opt.name || '—');
    await saveSelectedSubjectId(nextId); // <-- persist the chosen subject
  }}
/>

      <View style={styles.bottomCircleBig} />
      <View style={styles.bottomCircleSmall} />

      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {items.map((it) => (
          <ServiceCardLarge
            key={it.label}
            label={it.label}
            icon={it.icon}
            desc={it.desc}
            onPress={it.onPress}
          />
        ))}
        <View style={{ height: scale(24) }} />
      </ScrollView>
    </View>
  );
}

function ServiceCardLarge({ label, icon, desc, onPress }: ServiceItem) {
  const IconComp = icon.lib === 'Ionicons' ? Ionicons : MaterialCommunityIcons;
  return (
    <View style={styles.cardShadowOuter}>
      <View style={styles.cardShadowInner}>
        <TouchableOpacity activeOpacity={0.85} style={styles.card} onPress={onPress}>
          <View style={styles.iconCircle} accessibilityLabel={`icon-${label}`}>
            <IconComp name={icon.name as any} size={24} color="#FFFFFF" />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.title} numberOfLines={1}>{label}</Text>
            <Text style={styles.subtitle} numberOfLines={2} testID={`subtitle-${label}`} accessibilityLabel={`subtitle-${label}`}>
              {desc}
            </Text>
          </View>
          <View style={styles.ctaRow}>
            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={onPress}>
              <Text style={styles.primaryBtnText}>تفاصيل الخدمة</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ===== Styles & tokens ===== */
const { width } = Dimensions.get('window');
const BASE = 375;
const scale = (n: number) => (width / BASE) * n;

const CARD_W = scale(343);
const CARD_H = scale(220);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },

  /* Top bar */
  topBar: {
    height: scale(110),
    backgroundColor: '#007bc287',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    justifyContent: 'center',
    paddingHorizontal: scale(16),
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  topCircleBig: {
    position: 'absolute', top: -150, left: -100, width: 260, height: 280,
    borderRadius: 120, backgroundColor: '#007AC2',
  },
  bottomCircleBig: {
    position: 'absolute', right: -20, bottom: -130, width: 200, height: 200,
    borderRadius: 100, backgroundColor: '#007bc287', opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute', right: -90, bottom: -70, width: 180, height: 180,
    borderRadius: 90, backgroundColor: '#007AC2',
  },
  avatar: {
    position: 'absolute', right: scale(16), top: scale(52),
    width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#FFFFFF',
  },

  greetingWrap: {
    alignSelf: 'flex-end',
    marginRight: scale(50),
    top: scale(18),
    padding: 6, borderRadius: 8,
  },
  nameRow: {
    flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row',
    alignItems: 'center', gap: 6,
  },
  greeting: {
    fontSize: 20, fontWeight: '700', color: '#111827', textAlign: 'right',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
    maxWidth: width - scale(140),
  },

  /* List */
  listContent: { paddingTop: scale(16), paddingHorizontal: scale(16), gap: scale(16), alignItems: 'center' },

  /* Cards */
  cardShadowOuter: {
    width: CARD_W, height: CARD_H, borderRadius: 16, backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  cardShadowInner: {
    flex: 1, borderRadius: 16, backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 4,
  },
  card: { flex: 1, borderRadius: 16, backgroundColor: '#FFFFFF', padding: scale(16), overflow: 'hidden' },
  iconCircle: {
    alignSelf: 'flex-end', width: 48, height: 48, borderRadius: 24, backgroundColor: '#007AC2',
    alignItems: 'center', justifyContent: 'center', marginBottom: scale(8),
  },
  textBlock: { flex: 1, width: '100%', alignItems: 'flex-end', marginTop: scale(4) },
  title: { fontSize: 16, fontWeight: '600', color: '#111827', textAlign: 'right', writingDirection: 'rtl' },
  subtitle: { fontSize: 14, color: '#6C737F', textAlign: 'right', writingDirection: 'rtl', marginTop: scale(6), lineHeight: 20 },
  ctaRow: {
    flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
    justifyContent: 'flex-start', alignItems: 'center', marginTop: scale(12),
  },
  primaryBtn: { backgroundColor: '#007AC2', paddingVertical: scale(8), paddingHorizontal: scale(14), borderRadius: 8 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },

  /* Modal */
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', maxHeight: '70%', borderRadius: 16, backgroundColor: '#fff', padding: 14, alignSelf: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F2644', textAlign: 'center', marginBottom: 10 },
  optRow: {
    flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row',
    alignItems: 'center', gap: 12, padding: 10, borderRadius: 10, backgroundColor: '#F7F9FB',
  },
  optRowActive: { backgroundColor: '#E6F3FA' },
  optAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EEE' },
  optName: { flex: 1, fontSize: 14, color: '#111827', textAlign: I18nManager.isRTL ? 'right' : 'left' },
  optNameActive: { fontWeight: '700' },
  modalCloseBtn: { marginTop: 10, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#007AC2' },
  modalCloseTxt: { color: '#fff', fontWeight: '800' },
});
