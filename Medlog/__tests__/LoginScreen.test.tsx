import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import LoginScreen from '../screens/LoginScreen'; // عدّل المسار إذا ملفك في مكان مختلف

// 1) Mock AsyncStorage لتفادي __fbBatchedBridgeConfig
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// 2) Mock expo-router (useRouter) عشان ما يحاول يفتح ناڤيجشن حقيقي
jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
  }),
}));

// 3) Mock سياق المستخدم
jest.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    setUser: jest.fn(),
  }),
}));

// 4) Mock استدعاءات الـ API والخدمات اللي تستخدم في handleLogin
jest.mock('../services/api', () => ({
  api: {
    post: jest.fn().mockResolvedValue({ data: {} }),
    defaults: { headers: { common: {} } },
  },
}));

jest.mock('../services/profile', () => ({
  getProfile: jest.fn().mockResolvedValue(null),
}));

jest.mock('../init/AvatarBootGate', () => ({
  useAvatarCache: () => ({
    refreshSelf: jest.fn(),
  }),
}));

jest.mock('../services/selfSubjectIdCache', () => ({
  getSelfSubjectIdCached: jest.fn().mockResolvedValue(null),
}));

jest.mock('../services/dependents', () => ({
  fetchDependents: jest.fn().mockResolvedValue([]),
}));

jest.mock('../services/avatarCache', () => ({
  cacheAvatarFromApi: jest.fn().mockResolvedValue(undefined),
  cacheMany: jest.fn().mockResolvedValue(undefined),
}));

describe('LoginScreen', () => {
  it('renders email & password inputs and login button', () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    // placeholders حسب الكود اللي عندك
    expect(getByPlaceholderText('name@example.com')).toBeTruthy();
    expect(getByPlaceholderText('********')).toBeTruthy();
    expect(getByText('تسجيل الدخول')).toBeTruthy();
  });

  it('does not crash when pressing login button', () => {
    const { getByText } = render(<LoginScreen />);

    const button = getByText('تسجيل الدخول');
    fireEvent.press(button);

    // حالياً نتأكد بس إن ما صار كراش
    expect(true).toBe(true);
  });
});
