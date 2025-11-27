// jest.setup.js

// علشان matchers زي toBeTruthy, toHaveTextContent...
import '@testing-library/jest-native/extend-expect';

// تشغيل وضع التطوير في بيئة الاختبار
global.__DEV__ = true;

// إصلاح تحذير Animated في الاختبارات
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper', () => {
  return {
    ...jest.requireActual(
      'react-native/Libraries/Animated/NativeAnimatedHelper'
    ),
    // لو حبيت تضيف أي خصائص وهمية حطها هنا
  };
});

// ✅ أهم جزء الآن: Mock لـ AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
