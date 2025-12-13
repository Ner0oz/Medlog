// services/vitals.ts
import { api } from './api';

export type VitalType = 'BloodPressure' | 'BloodSugar';

export interface CreateVitalDto {
  type: VitalType;
  value1: number;
  value2?: number | null;
  value3?: number | null;
  unit?: string;
  recordedAt: string; // ISO string
}

// ---- Backward-compatible (kept) ----
export const VitalsService = {
  // Old self-only endpoints (kept so nothing else crashes if used somewhere)
  getMyVitals: async () => {
    const { data } = await api.get('/vitals');
    return data;
  },

  createVital: async (data: CreateVitalDto) => {
    const { data: out } = await api.post('/vitals', data);
    return out;
  },

  deleteVital: async (id: string) => {
    await api.delete(`/vitals/${id}`);
  },

  // ---- NEW subject-aware endpoints ----
  /** Get vitals for a specific subject (self or dependent) */
  getVitalsBySubject: async (subjectId: string) => {
    const { data } = await api.get('/vitals', { params: { subjectId } });
    return data as any[];
  },

  /** Create a vital record for a specific subject */
  createVitalForSubject: async (payload: CreateVitalDto & { subjectId: string }) => {
    const { data } = await api.post('/vitals', payload);
    return data;
  },
};
