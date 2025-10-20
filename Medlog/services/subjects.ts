// services/subjects.ts
import { api } from './api';

/* ==================== Self Subject ==================== */

// موجودة مسبقًا – أبقيناها كما هي
export type SelfSubjectResponse = { id: string };

/** يجلب subject الخاص بالمستخدم الحالي */
export async function getSelfSubject(): Promise<SelfSubjectResponse> {
  const { data } = await api.get('/subjects/self'); // -> { id: "<guid>" }
  return data as SelfSubjectResponse;
}

/* ==================== Reminders (اليوم/تاريخ محدد) ==================== */

export type DoseStatus = 'pending' | 'taken' | 'missed' | 'skipped';

export interface MedicationBrief {
  id: string;
  name: string;
  dosage?: string;
  instructions?: string | null;
}

export interface ReminderItem {
  /** معرف الجرعة (Dose) لاستخدامه مع /schedules/doses/status */
  doseId: string;
  /** ScheduleItem المرتبط */
  scheduleItemId: string;

  /** وقت الخطة بتوقيت UTC (كما من الخادم) */
  plannedAtUtc: string;

  /** وقت محوّل محليًا، جاهز للعرض (يجي من الخادم بصيغة "yyyy-MM-dd HH:mm") */
  plannedAtLocal: string;

  /** حالة الجرعة */
  status: DoseStatus;

  /** معلومات مختصرة عن الدواء */
  medication: MedicationBrief;
}

export interface RemindersResponse {
  /** اليوم الذي طلبته بصيغة "YYYY-MM-DD" */
  day: string;
  /** قائمة التذكيرات لذلك اليوم */
  reminders: ReminderItem[];
}

/**
 * يجلب تذكيرات يوم معيّن لموضوع محدد.
 * body = { subjectId: string; date: "YYYY-MM-DD" }
 */
export async function getReminders(
  body: { subjectId: string; date: string }
): Promise<RemindersResponse> {
  const { data } = await api.post('/subjects/reminders', body);
  return data as RemindersResponse;
}

/* ==================== NEW: Reminders (اليوم) ==================== */

// نفس القيم اللي يرجّعها الباك-إند بعد التعديل
export type DoseStatus = 'pending' | 'taken' | 'missed' | 'skipped';

export interface MedicationBrief {
  id: string;
  name: string;
  dosage?: string;
  instructions?: string | null;
}

export interface ReminderItem {
  doseId: string;
  scheduleItemId: string;
  plannedAtUtc: string;    // ISO string من الخادم
  plannedAtLocal: string;  // "yyyy-MM-dd HH:mm" من الخادم (جاهز للعرض)
  status: DoseStatus;
  medication: MedicationBrief;
}

export interface RemindersResponse {
  day: string;                 // "YYYY-MM-DD"
  reminders: ReminderItem[];   // قائمة التذكيرات لهذا اليوم
}

/**
 * يجلب تذكيرات اليوم (جرعات اليوم مع اسم الدواء والجرعة والوقت المحلي)
 * body = { subjectId: string; date: "YYYY-MM-DD" }
 */
export async function getReminders(body: { subjectId: string; date: string }): Promise<RemindersResponse> {
  const { data } = await api.post('/subjects/reminders', body);
  return data as RemindersResponse;
}
