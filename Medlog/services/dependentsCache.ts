import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchDependents, type DependentRow } from './dependents';

const LIFETIME = 60_000;
let known: { rows: DependentRow[]; at: number } | null = null;

// The server doesn't store the order, so it belongs to this phone.
const ORDER_KEY = 'dependents_order';
const readOrder = async (): Promise<string[]> => JSON.parse((await AsyncStorage.getItem(ORDER_KEY)) ?? '[]');

/** The people the user looks after, in the order they chose. Asks the server when the list is older than a minute. */
export async function getDependentsCached(force = false): Promise<DependentRow[]> {
  if (force || !known || Date.now() - known.at > LIFETIME) known = { rows: await fetchDependents(), at: Date.now() };
  const order = await readOrder();
  const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  return [...(known?.rows ?? [])].sort((a, b) => place(a.id) - place(b.id));
}

export const saveDependentsOrder = (ids: string[]) => AsyncStorage.setItem(ORDER_KEY, JSON.stringify(ids));

export function clearDependentsCache() {
  known = null;
}
