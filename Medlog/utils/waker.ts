export type ServerState = 'ready' | 'waking' | 'down';

type Options = {
  check: () => Promise<boolean>;
  onChange: (state: ServerState) => void;
  /** Between two checks. */
  pause?: number;
  /** After this long, say that the server is down instead of asking for more patience. */
  giveUpAfter?: number;
};

/** Checks a sleeping server until it answers. Requests wait for ready(), so they start by themselves once it does. */
export function createWaker({ check, onChange, pause = 3000, giveUpAfter = 180_000 }: Options) {
  let state: ServerState = 'waking';
  let checking = false;
  let waiting: (() => void)[] = [];

  const become = (next: ServerState) => {
    if (next === state) return;
    state = next;
    onChange(next);
  };

  async function checkUntilReady() {
    if (checking) return;
    checking = true;
    const started = Date.now();
    while (!(await check())) {
      if (Date.now() - started >= giveUpAfter) {
        checking = false;
        return become('down');
      }
      become('waking');
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
    // Before anyone is told, because a request that continues now may find the server gone again.
    checking = false;
    become('ready');
    const resume = waiting;
    waiting = [];
    resume.forEach((go) => go());
  }
  const start = () => { void checkUntilReady(); };
  // Right away: the sign-in page sends no requests, and the server needs all the time it can get.
  start();

  return {
    state: () => state,
    ready(): Promise<void> {
      if (state === 'ready') return Promise.resolve();
      return new Promise((resolve) => { waiting.push(resolve); });
    },
    /** A request got no answer. The server may be asleep again, or this was only a bad moment: the first check tells. */
    lost() {
      if (state !== 'ready') return;
      become('waking');
      start();
    },
    retry() {
      if (state !== 'down') return;
      become('waking');
      start();
    },
  };
}
