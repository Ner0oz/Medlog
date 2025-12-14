// services/metrics.ts
import { api } from './api';

export type MetricsPatch = {
  heightCm?: number;
  weightKg?: number;
  // --- NEW FIELDS ---
  hasDiabetes?: boolean;
  hasHighBp?: boolean;
};

export type MetricsResponse = {
  subjectId: string;
  heightCm?: number | null;
  weightKg?: number | null;
  // --- NEW FIELDS ---
  hasDiabetes?: boolean;
  hasHighBp?: boolean;
  updatedAt?: string;
};

export const MetricsService = {
  getSubjectMetrics: async (subjectId: string): Promise<MetricsResponse | null> => {
    try {
      const { data } = await api.get(`/subjects/${subjectId}/metrics`);
      return data as MetricsResponse;
    } catch (e: any) {
      if (e.response?.status === 404) return null;
      throw e;
    }
  },

  upsertSubjectMetrics: async (
    subjectId: string,
    patch: MetricsPatch
  ): Promise<MetricsResponse> => {
    const body: any = {};
    if (patch.heightCm != null) body.heightCm = Number(patch.heightCm);
    if (patch.weightKg != null) body.weightKg = Number(patch.weightKg);
    
    if (patch.hasDiabetes !== undefined) body.hasDiabetes = patch.hasDiabetes;
    if (patch.hasHighBp !== undefined) body.hasHighBp = patch.hasHighBp;

    // --- FIX IS HERE: Changed from api.post to api.put ---
    const { data } = await api.put(`/subjects/${subjectId}/metrics`, body); 
    
    return data as MetricsResponse;
  },
  
  // Alias used by new screens
  getMetrics: async (): Promise<MetricsResponse | null> => {
     const { getSelfSubjectIdCached } = require('./selfSubjectIdCache');
     const sid = await getSelfSubjectIdCached(); // Fixed import usage
     if (!sid) return null;
     
     try {
       const { data } = await api.get(`/subjects/${sid}/metrics`);
       return data as MetricsResponse;
     } catch (e) { return null; }
  },
  
  // Alias used by new screens
  upsertMetrics: async (patch: MetricsPatch) => {
     const { getSelfSubjectIdCached } = require('./selfSubjectIdCache');
     const sid = await getSelfSubjectIdCached();
     if (!sid) throw new Error("No subject ID");
     return MetricsService.upsertSubjectMetrics(sid, patch);
  }
};

// Maintain standalone exports for compatibility
export async function getSubjectMetrics(subjectId: string): Promise<MetricsResponse> {
  const { data } = await api.get(`/subjects/${subjectId}/metrics`);
  return data as MetricsResponse;
}

export async function upsertSubjectMetrics(
  subjectId: string,
  patch: MetricsPatch
): Promise<MetricsResponse> {
  const body: any = {};
  if (patch.heightCm != null) body.heightCm = Number(patch.heightCm);
  if (patch.weightKg != null) body.weightKg = Number(patch.weightKg);
  if (patch.hasDiabetes !== undefined) body.hasDiabetes = patch.hasDiabetes;
  if (patch.hasHighBp !== undefined) body.hasHighBp = patch.hasHighBp;

  // --- FIX IS HERE: Changed from api.post to api.put ---
  const { data } = await api.put(`/subjects/${subjectId}/metrics`, body);
  return data as MetricsResponse;
}