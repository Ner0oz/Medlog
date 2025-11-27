// __tests__/ServicesScreen.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

// mock لل navigation
const mockPush = jest.fn();

// ✅ 1) Mock AsyncStorage حتى لو استُخدم في أي مكان
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// ✅ 2) Mock لـ UserContext حتى لا يُحمّل الملف الحقيقي (اللي فيه AsyncStorage و API)
jest.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    user: {
      firstName: 'Guest',
      bloodType: 'O+',
      weightKg: 70,
      heightCm: 175,
    },
    isLoadingUser: false,
    refreshUser: jest.fn(),
  }),
}));

// ✅ 3) Mock للـ router من expo-router
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// 👇 لازم يجي بعد الـ jest.mock عشان يأخذ النسخ الموك
import ServicesScreen from '../screens/ServicesScreen';

describe('ServicesScreen', () => {
  it('يعرض كروت الخدمات الرئيسية وعناوينها ووصفها', () => {
    const { getByText, getByTestId } = render(<ServicesScreen />);

    // كرت إدارة الأدوية
    expect(getByText('إدارة الأدوية')).toBeTruthy();
    expect(getByTestId('subtitle-إدارة الأدوية')).toBeTruthy();

    // كرت إدارة التابعين
    expect(getByText('إدارة التابعين')).toBeTruthy();
    expect(getByTestId('subtitle-إدارة التابعين')).toBeTruthy();

    // كرت إدارة المؤشرات الحيوية
    expect(getByText('إدارة المؤشرات الحيوية')).toBeTruthy();
    expect(getByTestId('subtitle-إدارة المؤشرات الحيوية')).toBeTruthy();

    // كرت السجل الطبي الشامل
    expect(getByText('السجل الطبي الشامل')).toBeTruthy();
    expect(getByTestId('subtitle-السجل الطبي الشامل')).toBeTruthy();
  });

  it('يتنقل لصفحة المؤشرات الحيوية عند الضغط على تفاصيل الخدمة لكرت المؤشرات', () => {
    mockPush.mockClear();
    const { getAllByText } = render(<ServicesScreen />);

    // ترتيب الكروت من الأعلى للأدنى:
    // 0: إدارة الأدوية
    // 1: إدارة التابعين
    // 2: إدارة المؤشرات الحيوية
    // 3: السجل الطبي الشامل
    const allDetailsButtons = getAllByText('تفاصيل الخدمة');
    const vitalsDetailsButton = allDetailsButtons[2];

    fireEvent.press(vitalsDetailsButton);
    expect(mockPush).toHaveBeenCalled();
    // تقدر تضيف تحقق أدق لو عندك المسار:
    // expect(mockPush).toHaveBeenCalledWith('/vitals-glucose');
  });

  it('يتنقل لصفحة الأدوية عند الضغط على تفاصيل الخدمة لكرت الأدوية', () => {
    mockPush.mockClear();
    const { getAllByText } = render(<ServicesScreen />);

    const allDetailsButtons = getAllByText('تفاصيل الخدمة');
    const medsDetailsButton = allDetailsButtons[0];

    fireEvent.press(medsDetailsButton);
    expect(mockPush).toHaveBeenCalled();
    // مثال لمسار متوقع:
    // expect(mockPush).toHaveBeenCalledWith('/meds');
  });

  it('يتنقل لأي خدمة عند الضغط على أول زر تفاصيل الخدمة (تحقق عام)', () => {
    mockPush.mockClear();
    const { getAllByText } = render(<ServicesScreen />);

    const [firstDetailsButton] = getAllByText('تفاصيل الخدمة');
    fireEvent.press(firstDetailsButton);

    expect(mockPush).toHaveBeenCalled();
  });
});
