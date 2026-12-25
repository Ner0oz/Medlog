// services/schedules.ts
import { api } from './api';

/* ========= Types ========= */

export type DoseStatus = 'pending' | 'taken' | 'missed' | 'skipped';

export interface QuickScheduleRequest {
  subjectId: string;
  timezone: string;
  medication: {
    name: string;
    dosage: string;
    instructions?: string | null;
  };
  rule: {
    times: string[];          // أمثلة: ["08:00", "21:30"]
    daysOfWeek: string[];     // أمثلة: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
  };
  period: {
    startDate: string;        // "YYYY-MM-DD"
    endDate: string | null;   // null: علاج مستمر
  };
}

export interface QuickScheduleResponse {
  scheduleId: string;
  scheduleItemId: string;
  medicationId: string;
  generatedDoses: number;
}

export interface UpdateDoseStatusBody {
  id: string;                 // doseId
  status: DoseStatus;         // 'pending' | 'taken' | 'missed' | 'skipped'
  note?: string | null;       // اختياري
}

/* ========= API calls ========= */

// POST /api/v1/schedules/quick
export async function createQuickSchedule(
  body: QuickScheduleRequest
): Promise<QuickScheduleResponse> {
  const { data } = await api.post('/schedules/quick', body);
  return data as QuickScheduleResponse;
}

// POST /api/v1/schedules/doses/status
export async function updateDoseStatus(
  body: UpdateDoseStatusBody
): Promise<void> {
  await api.post('/schedules/doses/status', body);
}