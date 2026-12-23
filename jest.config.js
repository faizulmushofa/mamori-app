/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.js'],
  testTimeout: 15000,
  testMatch: ['<rootDir>/tests/integration/**/*.test.tsx'],
  moduleDirectories: ['node_modules', '<rootDir>/node_modules/expo/node_modules'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-reanimated|react-native-worklets|zustand|rxjs)',
  ],
  clearMocks: true,
};
