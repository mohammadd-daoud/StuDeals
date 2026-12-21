// ESLint 10 flat config for STUDEALS.
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = [
  ...expoConfig,
  prettierRecommended,
  {
    rules: {
      'prettier/prettier': 'warn',
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // --- Rules introduced by eslint-config-expo 58 (react-hooks v6) --------
      // These target React Compiler readiness. Both misfire on patterns this
      // app uses deliberately, so they are advisory here rather than errors.

      // Reanimated's documented API *is* assigning to `sharedValue.value`;
      // the rule reads that as mutating a frozen value.
      'react-hooks/immutability': 'off',

      // Flags the "adopt server data into local form state once it arrives"
      // pattern used by the admin forms, onboarding, and the map marker.
      // Worth revisiting properly, but not during an SDK upgrade.
      'react-hooks/set-state-in-effect': 'warn',

      // `import` cannot follow `export *` through expo-notifications' type
      // re-exports, so it reports real exports (e.g. AndroidImportance) as
      // missing. TypeScript resolves them correctly.
      'import/namespace': 'off',
    },
  },
  {
    // Test files use `jest.mock(...)` before imports (hoisted), which conflicts
    // with import-ordering rules.
    files: ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: {
      'import/first': 'off',
      'import/order': 'off',
    },
  },
  {
    ignores: [
      'node_modules/*',
      'dist/*',
      '.expo/*',
      'babel.config.js',
      'metro.config.js',
      'jest.config.js',
      'jest.setup.ts',
      'eslint.config.js',
      'supabase/*',
      'src/types/database.types.ts',
    ],
  },
];
