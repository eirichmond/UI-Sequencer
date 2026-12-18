import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'out', 'node_modules', 'projects', 'library'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Compositions must be a pure function of the frame (brief section 3).
    files: ['src/scene/**/*.{ts,tsx}', 'src/remotion/**/*.{ts,tsx}', 'src/registry/**/*.{ts,tsx}', 'src/camera/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': ['error', 'setTimeout', 'setInterval', 'requestAnimationFrame'],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Compositions must be a pure function of the frame.' },
        { object: 'Math', property: 'random', message: "Use remotion's random(seed) instead." },
      ],
    },
  },
);
