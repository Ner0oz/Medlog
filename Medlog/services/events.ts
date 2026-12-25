// services/events.ts

// 1) Define events/payloads
type EventMap = {
  'avatar:changed': { subjectId: string };
  'dependents:changed': { deleted?: string[] };
  'session:expired': Record<string, never>;
};

// 2) Listener store as Partial mapped type
type Listeners = { [K in keyof EventMap]: Set<(payload: EventMap[K]) => void> };
const listeners: Partial<Listeners> = {};

// 3) Create-or-get the correctly typed Set for a given key
function ensureSet<K extends keyof EventMap>(
  key: K
): Set<(payload: EventMap[K]) => void> {
  const existing = listeners[key] as Set<(payload: EventMap[K]) => void> | undefined;
  if (existing) return existing;

  const created = new Set<(payload: EventMap[K]) => void>();
  // cast once at the write site to avoid the union-to-intersection problem
  (listeners as any)[key] = created;
  return created;
}

// 4) Subscribe (returns unsubscribe)
export function on<K extends keyof EventMap>(
  event: K,
  handler: (payload: EventMap[K]) => void
) {
  ensureSet(event).add(handler);
  return () => {
    ensureSet(event).delete(handler);
  };
}

// 5) Emit
export function emit<K extends keyof EventMap>(event: K, payload: EventMap[K]) {
  (listeners[event] as Set<(p: EventMap[K]) => void> | undefined)
    ?.forEach(fn => fn(payload));
}
