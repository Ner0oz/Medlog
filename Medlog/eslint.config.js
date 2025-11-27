// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// إضافات TypeScript
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');

module.exports = defineConfig([
  // إعدادات Expo الافتراضية
  expoConfig,

  // تجاهل مجلدات معيّنة
  {
    ignores: ['dist/*'],
  },

  // إعدادات TypeScript العامة
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
        project: ['./tsconfig.json'],
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {},
  },

  // 👇 هذا البلوك مخصص للاختبارات و jest.setup.js
  {
    files: ['jest.setup.js', '__tests__/**/*.[jt]s?(x)'],
    languageOptions: {
      globals: {
        jest: 'readonly',
        expect: 'readonly',
        test: 'readonly',
        it: 'readonly',
        describe: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        __DEV__: 'readonly',
      },
    },
  },
]);
