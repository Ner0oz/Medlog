// __tests__/VitalsGlucoseScreen.test.tsx
import React from 'react';
import { render } from '@testing-library/react-native';

// 🧪 Mock expo-router عشان ما يحمل @react-navigation/native الحقيقي (ESM)
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// نجيب الشاشة بعد ما سوينا الـ mock
// نستخدم require عشان نضمن إن الـ mock مطبّق قبل تحميل الموديول
const VitalsGlucoseScreen =
  require('../screens/vitals-glucoseScreen').default;

describe('VitalsGlucoseScreen', () => {
  it('يعرض عنوان إدارة المؤشرات الحيوية وتبويبات السكري / الضغط', () => {
    const { getByText } = render(<VitalsGlucoseScreen />);

    expect(getByText('إدارة المؤشرات الحيوية')).toBeTruthy();
    expect(getByText('السكري')).toBeTruthy();
    expect(getByText('الضغط')).toBeTruthy();
  });

  it('يعرض كرت ملخص قراءة السكر الحالية مع الوحدة والحالة', () => {
    const { getByText } = render(<VitalsGlucoseScreen />);

    // غيّر النصوص هنا لو مختلفة في الشاشة الفعلية عندك
    expect(getByText('mg/dl')).toBeTruthy();
    expect(getByText('طبيعي')).toBeTruthy();
  });

  it('يعرض أزرار نوع الإدخال (تلقائي / يدوي)', () => {
    const { getByText } = render(<VitalsGlucoseScreen />);

    expect(getByText('تلقائي')).toBeTruthy();
    expect(getByText('يدوي')).toBeTruthy();
  });

  it('يعرض معلومات تفصيلية عن Glucose وزر إعادة القياس', () => {
    const { getByText } = render(<VitalsGlucoseScreen />);

    expect(getByText('Glucose')).toBeTruthy();
    expect(getByText('إعادة القياس')).toBeTruthy();
  });
});
