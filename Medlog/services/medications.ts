import { api } from './api';

export type MedicationSummaryItem = {
  scheduleItemId: string; medicationId: string; name: string; dosage?: string;
  startDate?: string | null; endDate?: string | null;
  /** The doctor's name when it was prescribed at a Mawid visit. */
  prescribedBy?: string | null;
};
export type MedicationsSummaryResponse = { current: MedicationSummaryItem[]; completed: MedicationSummaryItem[] };

export async function getMedicationsSummary(body: { subjectId: string }): Promise<MedicationsSummaryResponse> {
  return (await api.post<MedicationsSummaryResponse>('/subjects/medications/summary', body)).data;
}
