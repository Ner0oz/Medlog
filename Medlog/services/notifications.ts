// app/services/notifications.ts
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// 🔔 شكل الإشعار لما يوصل (يدعم iOS 18 / SDK 54)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    // الإضافات الجديدة في NotificationBehavior
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * يطلب صلاحية الإشعارات (لو ما هي موجودة) ويرجع true/false
 */
export async function ensureNotificationPermissions(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  let status = settings.status;

  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }

  return status === "granted";
}

/**
 * يحدد إشعار محلي في وقت معيّن
 * when = تاريخ ووقت الجرعة
 */
export async function scheduleLocalNotificationAt(
  when: Date,
  title: string,
  body: string
): Promise<string | null> {
  const allowed = await ensureNotificationPermissions();
  if (!allowed) {
    console.warn("[Notifications] Permission not granted — skipping schedule.");
    return null;
  }

  try {
    const id: string = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: Platform.OS === "ios" ? "default" : undefined,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
      },
    });
    console.log(`[Notifications] Scheduled "${title}" at ${when.toISOString()} → id=${id}`);
    return id;
  } catch (err) {
    console.error("[Notifications] scheduleNotificationAsync failed:", err);
    return null;
  }
}

/**
 * يلغي كل الإشعارات المجدولة
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}