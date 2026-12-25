import { api } from './api';

export type MetricsPatch = { heightCm?: number; weightKg?: number; hasDiabetes?: boolean; hasHighBp?: boolean };
export type MetricsResponse = {
  subjectId: string; heightCm?: number | null; weightKg?: number | null; hasDiabetes?: boolean; hasHighBp?: boolean; updatedAt?: string;
};

/** Null while nothing has been saved for this person. */
export const getSubjectMetrics = async (subjectId: string) =>
  (await api.get<MetricsResponse | null | ''>(`/subjects/${subjectId}/metrics`)).data || null;

/** Changes only the values that are given. */
export const upsertSubjectMetrics = async (subjectId: string, patch: MetricsPatch) =>
  (await api.put<MetricsResponse>(`/subjects/${subjectId}/metrics`, patch)).data;
