import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/', 'coverage/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      // O domínio não conhece camadas externas (regra de dependência).
      'no-restricted-imports': [
        'error',
        { patterns: ['**/application/**', '**/infra/**', 'fastify'] },
      ],
    },
  },
  {
    files: ['src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['**/infra/**', 'fastify'] }],
    },
  },
);
