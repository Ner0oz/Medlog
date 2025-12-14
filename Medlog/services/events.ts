// services/events.ts
type Events = {
  'avatar:changed': { subjectId: string };
};

type Handler<T> = (payload: T) => void;

const listeners: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

export function on<K extends keyof Events>(type: K, fn: Handler<Events[K]>) {
  (listeners[type] ??= new Set()).add(fn);
  return () => off(type, fn);
}
export function off<K extends keyof Events>(type: K, fn: Handler<Events[K]>) {
  listeners[type]?.delete(fn);
}
export function emit<K extends keyof Events>(type: K, payload: Events[K]) {
  listeners[type]?.forEach(fn => fn(payload));
}
