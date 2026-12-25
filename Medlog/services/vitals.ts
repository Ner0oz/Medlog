import type { Vital, VitalType } from '../utils/readings';
import { api } from './api';

export type NewVital = {
  type: VitalType; subtype?: string; value1: number; value2: number | null; value3: number | null; unit: string; recordedAt: string;
};

// Every call names the person. Without it the server would use the signed-in user, also when looking after someone else.
export const VitalsService = {
  list: async (subjectId: string) => (await api.get<Vital[]>('/vitals', { params: { subjectId } })).data,
  create: async (subjectId: string, vital: NewVital) => (await api.post<Vital>('/vitals', vital, { params: { subjectId } })).data,
};
