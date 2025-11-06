// services/medications.ts
import { api } from './api';

export type MedicationSummaryItem = {
  scheduleItemId: string;
  medicationId: string;
  name: string;
  dosage?: string;
  startDate: string;     // "YYYY-MM-DD"
  endDate?: string | null;
};

export type MedicationsSummaryResponse = {
  current: MedicationSummaryItem[];
  completed: MedicationSummaryItem[];
};

/**
 * POST /api/v1/subjects/medications/summary
 * body: { subjectId: string }
 */
export async function getMedicationsSummary(body: { subjectId: string }): Promise<MedicationsSummaryResponse> {
  const { data } = await api.post('/subjects/medications/summary', body);
  return data as MedicationsSummaryResponse;
}
