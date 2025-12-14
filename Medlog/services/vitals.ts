// services/vitals.ts
import { api } from './api';

export type VitalType = 'BloodPressure' | 'BloodSugar';

export interface CreateVitalDto {
  type: VitalType;
  subtype?: string; // <--- Added your field here
  value1: number;
  value2?: number | null;
  value3?: number | null;
  unit?: string;
  recordedAt: string; // ISO string
}

export const VitalsService = {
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

  getVitalsBySubject: async (subjectId: string) => {
    const { data } = await api.get('/vitals', { params: { subjectId } });
    return data as any[];
  },

  /** ✅ IMPORTANT: subjectId goes in query params, not body */
  createVitalForSubject: async (
    payload: CreateVitalDto & { subjectId: string }
  ) => {
    const { subjectId, ...body } = payload;
    // The 'body' object will now automatically include 'subtype' if it is present in the payload
    const { data } = await api.post('/vitals', body, { params: { subjectId } });
    return data;
  },
};