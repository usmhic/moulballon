const hooks = require('eslint-plugin-react-hooks');
const tseslint = require('typescript-eslint');

// A folder of src/ only uses the ones after it, so the rules of the game never depend on a screen.
const LAYERS = ['parts', 'ui', 'state', 'api', 'device', 'domain'];

const layers = LAYERS.map((layer, i) => ({
  files: [`src/${layer}/**`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: LAYERS.slice(0, i).map((above) => ({
          group: [`@/${above}`, `@/${above}/*`, `../${above}/*`],
          message: `src/${layer} cannot use src/${above}: see mobile/README.md.`,
        })),
      },
    ],
  },
}));

module.exports = tseslint.config(
  { ignores: ['node_modules', 'android', 'ios', '.expo', '.expo-export-check', 'expo-env.d.ts'] },
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-require-imports': ['error', { allow: ['\\.(png|xml)$'] }],
    },
  },
  ...layers.slice(1),
  { files: ['*.js', 'plugins/*.js'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
);
