import globals from 'globals';

const rules = {
  'no-undef': 'error',
  'no-unused-vars': ['warn', {args: 'none', caughtErrors: 'none'}],
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
  'no-redeclare': 'off'
};

export default [
  {ignores: ['node_modules/**', 'samples/**']},
  {
    files: ['js/**/*.js'],
    languageOptions: {ecmaVersion: 2022, sourceType: 'module', globals: {...globals.browser, lamejs: 'readonly'}},
    rules
  },
  {
    files: ['scripts/**/*.mjs', 'test/**/*.mjs', 'eslint.config.js'],
    languageOptions: {ecmaVersion: 2022, sourceType: 'module', globals: {...globals.node}},
    rules
  }
];
