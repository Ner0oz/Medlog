// services/metricsCache.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSubjectMetrics, upsertSubjectMetrics } from './metrics';

export type SubjectMetrics = {
  heightCm?: number;
  weightKg?: number;
  bloodType?: string;   // local-only until API supports it
  updatedAt?: string;
  hasDiabetes?: boolean;
  hasHighBp?: boolean;
};

const key = (sid: string) => `metrics/${sid}`;

/** Read from local cache only */
export async function getCachedMetrics(subjectId: string): Promise<SubjectMetrics | null> {
  const raw = await AsyncStorage.getItem(key(subjectId));
  return raw ? (JSON.parse(raw) as SubjectMetrics) : null;
}

/** Write to local cache only */
export async function setCachedMetrics(subjectId: string, data: SubjectMetrics): Promise<void> {
  await AsyncStorage.setItem(key(subjectId), JSON.stringify(data ?? {}));
}

/** One-time hydrate: try cache, otherwise fetch once then cache */
export async function hydrateMetrics(subjectId: string): Promise<SubjectMetrics> {
  const cached = await getCachedMetrics(subjectId);
  if (cached) return cached;

  // fetch from API (height/weight/conditions)
  const apiData = await getSubjectMetrics(subjectId); 
  // apiData now returns hasDiabetes, hasHighBp, heightCm, weightKg from the updated backend
  
  const merged: SubjectMetrics = {
    heightCm: apiData?.heightCm ?? undefined,
    weightKg: apiData?.weightKg ?? undefined,
    updatedAt: apiData?.updatedAt ?? undefined,
    // Map new API fields to local type
    hasDiabetes: apiData?.hasDiabetes ?? false,
    hasHighBp: apiData?.hasHighBp ?? false,
    // bloodType intentionally left undefined until user sets it locally
  };
  await setCachedMetrics(subjectId, merged);
  return merged;
}

/** Save metrics on API, merge to cache */
export async function saveMetrics(
  subjectId: string, 
  patch: { 
    heightCm?: number; 
    weightKg?: number; 
    hasDiabetes?: boolean; 
    hasHighBp?: boolean 
  }
): Promise<SubjectMetrics> {
  // Save to API
  const saved = await upsertSubjectMetrics(subjectId, patch);
  
  // Merge with current cache to preserve local-only fields like bloodType
  const current = (await getCachedMetrics(subjectId)) ?? {};
  
  const merged: SubjectMetrics = {
    ...current,
    heightCm: saved?.heightCm ?? current.heightCm,
    weightKg: saved?.weightKg ?? current.weightKg,
    hasDiabetes: saved?.hasDiabetes ?? current.hasDiabetes,
    hasHighBp: saved?.hasHighBp ?? current.hasHighBp,
    updatedAt: saved?.updatedAt ?? current.updatedAt,
  };
  
  await setCachedMetrics(subjectId, merged);
  return merged;
}

/** Local-only blood type write-through */
export async function saveBloodType(subjectId: string, bloodType: string): Promise<SubjectMetrics> {
  const current = (await getCachedMetrics(subjectId)) ?? {};
  const merged = { ...current, bloodType };
  await setCachedMetrics(subjectId, merged);
  return merged;
}