module.exports = {
  rootDir: '..',
  preset: 'ts-jest',
  maxWorkers: 1,
  testEnvironment: 'detox/runners/jest/testEnvironment',
  testMatch: ['<rootDir>/e2e/**/*.e2e.[tj]s'],
  reporters: ['detox/runners/jest/reporter'],
  globalSetup: 'detox/runners/jest/globalSetup',
  globalTeardown: 'detox/runners/jest/globalTeardown',
  testTimeout: 120000,
  verbose: true,
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest',
  },
  // 👇 هذا الجديد
  globals: {
    'ts-jest': {
      tsconfig: '<rootDir>/e2e/tsconfig.json',
    },
  },
};
