/// <reference types="jest" />
/// <reference types="detox" />

import { device } from 'detox';
import { describe, it, expect as jestExpect } from '@jest/globals';

describe('Init suite', () => {
  it('Detox is initialized', async () => {
    // نشغّل التطبيق للتأكد أن البيئة شغّالة
    await device.launchApp({ newInstance: true });

    // فحص بسيط بـ Jest (ما له علاقة بـ Detox matchers)
    jestExpect(true).toBe(true);
  });
});
