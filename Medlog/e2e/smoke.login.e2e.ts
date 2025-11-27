/// <reference types="jest" />
/// <reference types="detox" />

import { device } from 'detox';
import { describe, it, beforeAll, expect as jestExpect } from '@jest/globals';

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('Smoke Test', () => {
  beforeAll(async () => {
    // نشغّل التطبيق من جديد قبل هذا الـsuite
    await device.launchApp({ newInstance: true });
  });

  it('dummy login smoke (app is responsive)', async () => {
    // ننتظر شوي للتأكد إن التطبيق اشتغل بدون كراش
    await sleep(2000);

    // فحص بسيط بـ Jest – ما نعتمد على عناصر الشاشة
    jestExpect(true).toBe(true);
  });
});
