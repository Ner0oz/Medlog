import { api } from './api';

export type VitalType = 'BloodPressure' | 'BloodSugar';

export interface CreateVitalDto {
  type: VitalType;
  value1: number;
  value2?: number | null;
  value3?: number | null;
  unit?: string;
  recordedAt: string;
}

export const VitalsService = {
  getMyVitals: async () => {
    const response = await api.get('/vitals');
    return response.data;
  },

  createVital: async (data: CreateVitalDto) => {
    const response = await api.post('/vitals', data);
    return response.data;
  },

  deleteVital: async (id: string) => {
    await api.delete(`/vitals/${id}`);
  }
};