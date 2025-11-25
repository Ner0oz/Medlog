// services/metrics.ts
import { api } from './api';

export type MetricsPatch = {
  heightCm?: number;
  weightKg?: number;
};

export type MetricsResponse = {
  subjectId: string;
  heightCm?: number | null;
  weightKg?: number | null;
  updatedAt?: string;
};

export async function getSubjectMetrics(subjectId: string): Promise<MetricsResponse> {
  const { data } = await api.get(`/subjects/${subjectId}/metrics`);
  return data as MetricsResponse;
}

// Both optional; at least one must be provided
export async function upsertSubjectMetrics(
  subjectId: string,
  patch: MetricsPatch
): Promise<MetricsResponse> {
  const body: MetricsPatch = {};
  if (patch.heightCm != null) body.heightCm = Number(patch.heightCm);
  if (patch.weightKg != null) body.weightKg = Number(patch.weightKg);
  const { data } = await api.put(`/subjects/${subjectId}/metrics`, body);
  return data as MetricsResponse;
}
