// services/metrics.js
import { api } from './api';

export async function getSubjectMetrics(subjectId) {
  const { data } = await api.get(`/subjects/${subjectId}/metrics`);
  // Expected { subjectId, heightCm, weightKg, updatedAt } or null fields
  return data;
}

export async function upsertSubjectMetrics(subjectId, { heightCm, weightKg }) {
  // Both optional; at least one must be provided
  const { data } = await api.put(`/subjects/${subjectId}/metrics`, {
    ...(heightCm != null ? { heightCm: Number(heightCm) } : {}),
    ...(weightKg != null ? { weightKg: Number(weightKg) } : {}),
  });
  return data;
}
