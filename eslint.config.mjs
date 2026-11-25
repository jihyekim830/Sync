import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import boundaries from 'eslint-plugin-boundaries';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'dist/**',
    'next-env.d.ts',
  ]),
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
      boundaries,
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**' },
        {
          type: 'widgets',
          pattern: 'src/widgets/*',
          mode: 'folder',
          capture: ['sliceName'],
        },
        {
          type: 'features',
          pattern: 'src/features/*',
          mode: 'folder',
          capture: ['sliceName'],
        },
        {
          type: 'entities',
          pattern: 'src/entities/*',
          mode: 'folder',
          capture: ['sliceName'],
        },
        { type: 'shared', pattern: 'src/shared/**' },
      ],
      'boundaries/ignore': ['**/*.test.*', '**/*.spec.*'],
    },
    rules: {
      // import 문 정렬 규칙
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // 1. 외부 라이브러리
            ['^\\w', '^@(?!(/))'],
            // 2. 절대 경로 (@/*)
            ['^@/'],
            // 3. 상대 경로 (../, ./)
            [
              '^\\.\\.(?!/?$)',
              '^\\.\\./?$',
              '^\\./(?=.*/)(?!/?$)',
              '^\\./?$',
              '^\\.\\./?$',
              '^\\./?$',
            ],
            // 4. 스타일 및 기타 (CSS, Polyfill 등)
            ['^\\u0000'],
          ],
        },
      ],
      'simple-import-sort/exports': 'error',

      // import 문 규칙
      'import/first': 'error', // 모든 import 문은 파일 최상단에
      'import/newline-after-import': 'error', // import 문 뒤에는 한 줄 띄우기
      'import/no-duplicates': 'error', // 중복 import 방지

      // FSD 레이어 간 참조 규칙
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: '{{from.type}} 레이어는 {{to.type}} 레이어를 참조할 수 없습니다.',
          rules: [
            {
              from: { type: 'app' },
              allow: [
                {
                  to: [
                    { type: 'widgets' },
                    { type: 'features' },
                    { type: 'entities' },
                    { type: 'shared' },
                  ],
                },
              ],
            },
            {
              from: { type: 'widgets' },
              allow: [
                { to: [{ type: 'features' }, { type: 'entities' }, { type: 'shared' }] },
                { to: { type: 'widgets', captured: { sliceName: '{{from.captured.sliceName}}' } } },
              ],
              disallow: [
                {
                  to: { type: 'widgets', captured: { sliceName: '!{{from.captured.sliceName}}' } },
                },
              ],
              message:
                '{{from.captured.sliceName}} 슬라이스는 {{to.captured.sliceName}} 슬라이스를 참조할 수 없습니다.',
            },
            {
              from: { type: 'features' },
              allow: [
                { to: [{ type: 'entities' }, { type: 'shared' }] },
                {
                  to: { type: 'features', captured: { sliceName: '{{from.captured.sliceName}}' } },
                },
              ],
              disallow: [
                {
                  to: { type: 'features', captured: { sliceName: '!{{from.captured.sliceName}}' } },
                },
              ],
              message:
                '{{from.captured.sliceName}} 슬라이스는 {{to.captured.sliceName}} 슬라이스를 참조할 수 없습니다.',
            },
            {
              from: { type: 'entities' },
              allow: [
                { to: { type: 'shared' } },
                {
                  to: { type: 'entities', captured: { sliceName: '{{from.captured.sliceName}}' } },
                },
              ],
              disallow: [
                {
                  to: { type: 'entities', captured: { sliceName: '!{{from.captured.sliceName}}' } },
                },
              ],
              message:
                '{{from.captured.sliceName}} 슬라이스는 {{to.captured.sliceName}} 슬라이스를 참조할 수 없습니다.',
            },
            {
              from: { type: 'shared' },
              allow: [{ to: { type: 'shared' } }],
            },
          ],
        },
      ],
    },
  },

  eslintConfigPrettier,
]);

export default eslintConfig;
