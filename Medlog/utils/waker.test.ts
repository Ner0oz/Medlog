import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createWaker, type ServerState } from './waker';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setUp(awake: () => boolean) {
  const seen: ServerState[] = [];
  const check = vi.fn(async () => awake());
  return { seen, check, waker: createWaker({ check, onChange: (s) => seen.push(s), pause: 1000, giveUpAfter: 10_000 }) };
}

test('checks as soon as the app opens, before anything is requested', async () => {
  const { waker, seen } = setUp(() => true);
  await vi.advanceTimersByTimeAsync(0);
  expect(seen).toEqual(['ready']);
  expect(waker.state()).toBe('ready');
});

test('requests wait until the server answers, then all continue', async () => {
  let awake = false;
  const { waker, seen } = setUp(() => awake);
  const done = vi.fn();
  void waker.ready().then(done);
  void waker.ready().then(done);
  await vi.advanceTimersByTimeAsync(3000);
  expect(done).not.toHaveBeenCalled();

  awake = true;
  await vi.advanceTimersByTimeAsync(1000);
  expect(done).toHaveBeenCalledTimes(2);
  expect(seen).toEqual(['ready']);
});

test('says the server is down after a while, and trying again works', async () => {
  let awake = false;
  const { waker, seen, check } = setUp(() => awake);
  const done = vi.fn();
  void waker.ready().then(done);
  await vi.advanceTimersByTimeAsync(11_000);
  expect(seen).toEqual(['down']);
  const checks = check.mock.calls.length;
  await vi.advanceTimersByTimeAsync(20_000);
  expect(check).toHaveBeenCalledTimes(checks);

  awake = true;
  waker.retry();
  await vi.advanceTimersByTimeAsync(0);
  expect(seen).toEqual(['down', 'waking', 'ready']);
  expect(done).toHaveBeenCalledOnce();
});

test('a server that falls asleep again is woken once, however many requests fail', async () => {
  let awake = true;
  const { waker, seen, check } = setUp(() => awake);
  await waker.ready();
  awake = false;
  waker.lost();
  waker.lost();
  await vi.advanceTimersByTimeAsync(0);
  expect(check).toHaveBeenCalledTimes(2);
  awake = true;
  await vi.advanceTimersByTimeAsync(1000);
  expect(seen).toEqual(['ready', 'waking', 'ready']);
});
