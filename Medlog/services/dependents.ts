// services/dependents.ts
import { api } from "./api";

/** Canonical relations used by backend */
export type CanonRelation =
  | "grandfather" | "grandmother"
  | "father" | "mother" | "son" | "daughter"
  | "brother" | "sister"
  | "spouse" | "guardian"
  | "other";

/** Arabic labels shown in UI */
export type ArabicRelation =
  | "جد" | "جدة"
  | "أب" | "أم" | "ابن" | "ابنة"
  | "أخ" | "أخت"
  | "زوج/زوجة" | "ولي أمر"
  | "أخرى";

/** Arabic → Canonical */
export const REL_TO_CANON: Record<ArabicRelation, CanonRelation> = {
  "جد": "grandfather",
  "جدة": "grandmother",
  "أب": "father",
  "أم": "mother",
  "ابن": "son",
  "ابنة": "daughter",
  "أخ": "brother",
  "أخت": "sister",
  "زوج/زوجة": "spouse",
  "ولي أمر": "guardian",
  "أخرى": "other",
};

/** Canonical → Arabic */
export const CANON_TO_REL: Record<CanonRelation, ArabicRelation> = {
  grandfather: "جد",
  grandmother: "جدة",
  father: "أب",
  mother: "أم",
  son: "ابن",
  daughter: "ابنة",
  brother: "أخ",
  sister: "أخت",
  spouse: "زوج/زوجة",
  guardian: "ولي أمر",
  other: "أخرى",
};

/** API shapes */
export interface LinkedDependentResponse {
  subjectId: string;
  name: string;
  relation: CanonRelation;
  avatar?: string | null;
}

export interface DependentRow {
  id: string;               // subjectId
  name: string;
  relation: CanonRelation;  // canonical from backend
  avatar?: string | null;
  priority?: number | null;
}

export type CreateLinkCodeResponse = { code: string; expiresAt: string };

/** Create a link code for the current user's self subject */
export async function createLinkCode(params?: { ttlMinutes?: number }): Promise<CreateLinkCodeResponse> {
  const { ttlMinutes = 30 } = params ?? {};
  const { data } = await api.post("/dependents/link-codes", { ttlMinutes });
  return data;
}

/** Link a dependent by code + canonical relation */
export async function linkDependentByCode(body: { code: string; relation: CanonRelation }): Promise<LinkedDependentResponse> {
  const { data } = await api.post("/dependents/link", body);
  return data;
}

/** Fetch dependents list */
export async function fetchDependents(): Promise<DependentRow[]> {
  const { data } = await api.get<DependentRow[]>("/dependents");
  return data;
}

/** Delete one or more dependents (controller deletes per-id) */
export async function deleteDependents(subjectIds: string[] = []): Promise<void> {
  await Promise.all(subjectIds.map(id => api.delete(`/dependents/${id}`)));
}
