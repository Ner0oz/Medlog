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
    // المستخدم رافض الإشعارات
    return null;
  }

  // نلفّ استدعاء expo بـ any عشان نرتاح من تعارض الأنواع
  const notificationsAny = Notifications as any;

  const id: string = await notificationsAny.scheduleNotificationAsync({
    content: {
      title,
      body,
      // على iOS نفعّل الصوت الافتراضي، أندرويد يتجاهل هذا الحقل لو مو مدعوم
      sound: Platform.OS === "ios" ? "default" : undefined,
    },
    // expo فعلياً يدعم تمرير Date مباشرة، حتى لو التايب-سكريبت زعلان
    trigger: when,
  });

  return id;
}

/**
 * يلغي كل الإشعارات المجدولة
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
