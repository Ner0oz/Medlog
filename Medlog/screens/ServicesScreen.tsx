// screens/ServicesScreen.tsx
import React, { useMemo, useEffect, useState, JSX } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  I18nManager,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useUser } from '../contexts/UserContext';
import { cacheAvatarFromApi, getLocalAvatarUri } from '../services/avatarCache';
import { getSelfSubject } from '../services/subjects';

type IconSpec =
  | { lib: 'Ionicons'; name: React.ComponentProps<typeof Ionicons>['name'] }
  | { lib: 'MaterialCommunityIcons'; name: React.ComponentProps<typeof MaterialCommunityIcons>['name'] };

type ServiceItem = {
  label: string;
  icon: IconSpec;
  desc: string;
  onPress: () => void;
};

function TopBar({
  name = 'ضيف',
  avatarUri,
  onSupportPress,
}: {
  name?: string;
  avatarUri?: string | null;
  onSupportPress: () => void;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topCircleBig} />
      <TouchableOpacity onPress={onSupportPress} style={styles.supportBtn} activeOpacity={0.8}>
        <Ionicons name="headset-outline" size={22} color="#073B5B" />
      </TouchableOpacity>
      <View style={styles.greetingWrap}>
        <Text style={styles.greeting}>
          Hello {name} <Text>👋</Text>
        </Text>
      </View>
      <Image
        source={avatarUri ? { uri: avatarUri } : require('../assets/images/avatar.png')}
        style={styles.avatar}
      />
    </View>
  );
}

export default function ServicesScreen(): JSX.Element {
  const router = useRouter();
  const { user } = useUser() || { user: null };

  const [selfAvatarUri, setSelfAvatarUri] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const self = await getSelfSubject(); // -> { id: string }
        if (!self?.id) return;
        let uri = await getLocalAvatarUri(self.id);
        if (!uri) uri = await cacheAvatarFromApi(self.id);
        setSelfAvatarUri(uri);
      } catch {
        // ignore; keep fallback
      }
    })();
  }, []);

  const displayName = useMemo(() => {
    const first = (user as any)?.firstName as string | undefined;
    if (first) return first;
    return 'Guest';
  }, [user]);

  const items: ServiceItem[] = [
    {
      label: 'إدارة الأدوية',
      icon: { lib: 'MaterialCommunityIcons', name: 'pill' },
      desc: 'نظّم أدويتك عبر تقويم ذكي: أضف/عدّل/احذف الجرعات، حدِّد مدة الاستخدام، واحصل على تذكيرات وسجّل تناولك.',
      onPress: () => router.push('/drug-calendar'),
    },
    {
      label: 'إدارة التابعين',
      icon: { lib: 'Ionicons', name: 'people' },
      desc: 'إدارة حسابات التابعين بإضافة بياناتهم ومتابعة أدويتهم ومؤشراتهم بسهولة من حساب واحد.',
      onPress: () => router.push('/dependents'),
    },
    {
      label: 'إدارة المؤشرات الحيوية',
      icon: { lib: 'MaterialCommunityIcons', name: 'heart-pulse' },
      desc: 'اعرض وسجّل قراءات الضغط والسكر مع تنبيهات عند الخروج عن المعدّل الطبيعي.',
      onPress: () => router.push('/(main)/vitals-bloodpressure'),
    },
    {
      label: 'السجل الطبي الشامل',
      icon: { lib: 'MaterialCommunityIcons', name: 'clipboard-text' },
      desc: 'استعرض سجلك الطبي المصرَّح به وشارك البيانات مع الجهات الطبية عند الحاجة.',
      onPress: () => router.push('/(main)/medical-record'),
    },
  ];

  return (
    <View style={styles.screen}>
      <TopBar name={displayName} avatarUri={selfAvatarUri} onSupportPress={() => {}} />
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
            <Text style={styles.title} numberOfLines={1}>
              {label}
            </Text>
            <Text
              style={styles.subtitle}
              numberOfLines={2}
              testID={`subtitle-${label}`}
              accessibilityLabel={`subtitle-${label}`}
            >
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
  screen: {
    flex: 1,
    backgroundColor: '#F4F7F9',
  },

  /* ---------- Top Bar ---------- */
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
    position: 'absolute',
    top: -150,
    left: -100,
    width: 260,
    height: 280,
    borderRadius: 120,
    backgroundColor: '#007AC2',
  },
  topCircleSmall: {
    position: 'absolute',
    top: -120,
    left: 20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleBig: {
    position: 'absolute',
    right: -20,
    bottom: -130,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#007bc287',
    opacity: 0.9,
  },
  bottomCircleSmall: {
    position: 'absolute',
    right: -90,
    bottom: -70,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#007AC2',
  },
  supportBtn: {
    position: 'absolute',
    left: scale(16),
    top: scale(34),
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    position: 'absolute',
    right: scale(16),
    top: scale(52),
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  greetingWrap: {
    alignSelf: 'flex-end',
    marginRight: scale(50),
    top: scale(18),
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'right',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },

  /* ---------- List ---------- */
  listContent: {
    paddingTop: scale(16),
    paddingHorizontal: scale(16),
    gap: scale(16),
    alignItems: 'center',
  },

  /* ---------- Cards ---------- */
  cardShadowOuter: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardShadowInner: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: scale(16),
    overflow: 'hidden',
  },
  iconCircle: {
    alignSelf: 'flex-end',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007AC2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scale(8),
  },
  textBlock: {
    flex: 1,
    width: '100%',
    alignItems: 'flex-end',
    marginTop: scale(4),
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 0,
  },
  subtitle: {
    fontSize: 14,
    color: '#6C737F',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: scale(6),
    lineHeight: 20,
  },
  ctaRow: {
    flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginTop: scale(12),
  },
  primaryBtn: {
    backgroundColor: '#007bc287',
    paddingVertical: scale(8),
    paddingHorizontal: scale(14),
    borderRadius: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
