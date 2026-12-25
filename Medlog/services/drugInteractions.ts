import { inArabic } from '../utils/sampleTexts';
import { api } from './api';
import { getMedicationsSummary } from './medications';

export type Severity = 'high' | 'moderate' | 'low';
export type Interaction = { drug1: string; drug2: string; severity: Severity; description: string };
/** `notChecked` are medicines the data doesn't know. Nothing found for them does not mean that they are safe. */
export type InteractionCheck = { interactions: Interaction[]; notChecked: string[] };

type Reply = { results?: { a: string; b: string; severity?: string; summary?: string }[]; notFound?: string[] };
const RANK: Record<Severity, number> = { high: 0, moderate: 1, low: 2 };
const isSeverity = (value: string): value is Severity => value in RANK;

export const uniqueNames = (names: string[]) => [...new Map(names.map((n) => [n.trim().toLowerCase(), n.trim()])).values()].filter(Boolean);

export async function checkInteractions(names: string[]): Promise<InteractionCheck> {
  const clean = uniqueNames(names);
  if (clean.length < 2) return { interactions: [], notChecked: [] };
  const { data } = await api.post<Reply>('/interactions/check', { names: clean });
  const interactions = (data.results ?? []).flatMap(({ a, b, severity = '', summary }) => {
    const level = severity.toLowerCase();
    return isSeverity(level) ? [{ drug1: a, drug2: b, severity: level, description: inArabic(summary ?? '') }] : [];
  });
  return { interactions: interactions.sort((x, y) => RANK[x.severity] - RANK[y.severity]), notChecked: data.notFound ?? [] };
}

/** Checks what someone takes now, with one more medicine if given. */
export async function checkCurrentMedicines(subjectId: string, added?: string) {
  const { current } = await getMedicationsSummary({ subjectId });
  const names = uniqueNames([...current.map((m) => m.name), ...(added ? [added] : [])]);
  if (!added) return { names, ...(await checkInteractions(names)) };

  // Only what the new medicine adds. Pairs are checked one by one, because the reply uses the scientific names.
  const others = names.filter((n) => n.toLowerCase() !== added.trim().toLowerCase());
  const checks = await Promise.all(others.map((other) => checkInteractions([added, other])));
  return { names, interactions: checks.flatMap((c) => c.interactions), notChecked: uniqueNames(checks.flatMap((c) => c.notChecked)) };
}
