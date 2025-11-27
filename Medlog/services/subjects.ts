// services/subjects.ts
import { api } from './api';

// موجودة مسبقًا – أبقيناها كما هي
export type SelfSubjectResponse = { id: string };

export async function getSelfSubject(): Promise<SelfSubjectResponse> {
  const { data } = await api.get('/subjects/self'); // -> { id: "<guid>" }
  return data;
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
