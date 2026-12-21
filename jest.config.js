/** @type {import('jest').Config} */
module.exports = {
  // Logic/service/validation tests run in a fast Node environment. Native
  // component rendering (Reanimated, RN host components) is intentionally out of
  // scope for unit tests here — use Detox / RNTL against a dev build for that.
  testEnvironment: 'node',
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
  setupFiles: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.{ts,tsx}'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@supabase/.*|@tanstack/.*|zod|nanoid|uuid))',
  ],
  clearMocks: true,
};
