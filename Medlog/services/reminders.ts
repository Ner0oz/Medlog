import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, ymd } from '../utils/dates';
import { getDependentsCached } from './dependentsCache';
import { getSelfSubjectIdCached } from './selfSubjectIdCache';
import { getReminders } from './subjects';

const SETTINGS_KEY = 'reminder_settings';
const CHANNEL = 'doses';
const DAYS_AHEAD = 4;
// iPhones keep at most 64 planned notifications for an app.
const MOST = 60;

export type ReminderSettings = { on: boolean; sound: boolean };

// Browsers can't plan notifications.
const available = Platform.OS !== 'web';

if (available) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  return { on: true, sound: true, ...JSON.parse((await AsyncStorage.getItem(SETTINGS_KEY)) ?? '{}') };
}

export async function saveReminderSettings(settings: ReminderSettings) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  await planReminders();
}

export async function cancelReminders() {
  if (available) await Notifications.cancelAllScheduledNotificationsAsync();
}

async function isAllowed() {
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
}

let running: Promise<boolean> = Promise.resolve(true);

/**
 * Plans a notification for every coming dose, for the user and the people they look after.
 * Returns false when the phone doesn't allow notifications. Runs one at a time, so two calls can't plan doses twice.
 */
export function planReminders(): Promise<boolean> {
  running = running.catch(() => true).then(plan);
  return running;
}

async function plan(): Promise<boolean> {
  if (!available) return true;
  const { on, sound } = await getReminderSettings();
  if (!on) {
    await cancelReminders();
    return true;
  }
  if (!(await isAllowed())) return false;

  const self = await getSelfSubjectIdCached();
  const people = [{ id: self, name: '' }, ...(await getDependentsCached()).map((d) => ({ id: d.id as string | null, name: d.name }))];
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => ymd(addDays(new Date(), i)));
  const doses = (await Promise.all(people.flatMap(({ id, name }) => (id ? days.map(async (date) =>
    (await getReminders({ subjectId: id, date })).reminders.map((r) => ({ ...r, person: name, at: new Date(r.plannedAtUtc) }))) : [])))).flat();
  const coming = doses
    .filter((d) => d.status === 'pending' && d.at > new Date())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MOST);

  // Android decides the sound per channel, and a channel's sound can't be changed later.
  const channelId = sound ? CHANNEL : `${CHANNEL}-silent`;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channelId, {
      name: sound ? 'مواعيد الأدوية' : 'مواعيد الأدوية (صامت)',
      importance: sound ? Notifications.AndroidImportance.HIGH : Notifications.AndroidImportance.LOW,
    });
  }

  // Everything is loaded by now, so a failed request above leaves the old plan in place.
  await cancelReminders();
  for (const dose of coming) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `حان موعد ${dose.medication.name}`,
        body: [dose.person, dose.medication.dosage, dose.medication.instructions].filter(Boolean).join(' · ') || 'لا تنسَ جرعتك.',
        sound,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dose.at, channelId },
    });
  }
  return true;
}
