import { Platform } from 'react-native';
import { createWaker, type ServerState } from '../utils/waker';

/** True in the version that is online for visitors: no accounts, only private demos with made-up people. */
export const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === 'true';

async function isAwake(origin: string): Promise<boolean> {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 10_000);
  try {
    const reply = await fetch(`${origin}/health`, { signal: control.signal, cache: 'no-store' });
    // The host may answer with a page of its own while the server starts.
    return reply.ok && (await reply.text()).trim() === 'Healthy';
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

let waker: ReturnType<typeof createWaker> | null = null;
const listeners = new Set<(state: ServerState) => void>();

/** Only the online demo runs on a server that sleeps. Elsewhere nothing here does anything. */
export function watchServer(origin: string) {
  if (!IS_DEMO || Platform.OS !== 'web') return;
  waker = createWaker({ check: () => isAwake(origin), onChange: (state) => listeners.forEach((tell) => tell(state)) });
}

export const serverReady = (): Promise<void> => waker?.ready() ?? Promise.resolve();
export const serverStoppedAnswering = () => waker?.lost();
export const tryServerAgain = () => waker?.retry();

export function onServerState(tell: (state: ServerState) => void) {
  listeners.add(tell);
  if (waker) tell(waker.state());
  return () => { listeners.delete(tell); };
}
