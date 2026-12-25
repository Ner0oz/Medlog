import { CANON_TO_REL } from './dependents';
import { getDependentsCached } from './dependentsCache';
import { getSelfSubjectIdCached } from './selfSubjectIdCache';

export type Person = { id: string; name: string; relation?: string };

/** The user first, then the people they look after. */
export async function getPeople(force = false): Promise<Person[]> {
  const self = await getSelfSubjectIdCached();
  const family = await getDependentsCached(force);
  return [...(self ? [{ id: self, name: 'حسابي' }] : []), ...family.map((d) => ({ id: d.id, name: d.name, relation: CANON_TO_REL[d.relation] }))];
}
