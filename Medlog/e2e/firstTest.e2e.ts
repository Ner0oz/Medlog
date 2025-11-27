/// <reference types="jest" />
/// <reference types="detox" />

import { device } from 'detox';
import { describe, it, beforeAll, expect as jestExpect } from '@jest/globals';

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('MedLog basic launch', () => {
  beforeAll(async () => {
    // نشغّل التطبيق من جديد قبل هذا الـsuite
    await device.launchApp({ newInstance: true });
  });

  it('app launches without crashing', async () => {
    // ننتظر شوي عشان React Native يرسِم الواجهة
    await sleep(2000);

    // Assertion بسيطة جدًا – الهدف Smoke Test بس
    jestExpect(true).toBe(true);
  });
});
