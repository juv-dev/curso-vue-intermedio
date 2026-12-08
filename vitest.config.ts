import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const issuesApp = dir('./vue-ts-issues-app');
const ownPackage = (name: string) => ({
  find: new RegExp(`^${name}(/.*)?$`),
  replacement: `${issuesApp}/node_modules/${name}$1`,
});

const common = {
  plugins: [vue()],
  test: { environment: 'jsdom', globals: true, restoreMocks: true },
};

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['vue-ts-*/src/**/*.{ts,vue}'],
      exclude: ['**/*.d.ts', '**/main.ts'],
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
    projects: [
      {
        ...common,
        resolve: {
          alias: [
            { find: /^@\//, replacement: `${dir('./vue-ts-pokemon/src')}/` },
            { find: '@mocks', replacement: dir('./test/__mocks__') },
          ],
        },
        test: { ...common.test, name: 'pokemon', include: ['test/unit/vue-ts-pokemon/**/*.test.ts'] },
      },
      {
        ...common,
        resolve: {
          alias: [
            { find: /^@\//, replacement: `${dir('./vue-ts-pinia-intro/src')}/` },
            { find: '@mocks', replacement: dir('./test/__mocks__') },
          ],
        },
        test: { ...common.test, name: 'pinia-intro', include: ['test/unit/vue-ts-pinia-intro/**/*.test.ts'] },
      },
      {
        ...common,
        resolve: {
          alias: [
            { find: /^@\//, replacement: `${issuesApp}/src/` },
            { find: /^src\//, replacement: `${issuesApp}/src/` },
            { find: /^(components|layouts|pages|boot|stores)\//, replacement: `${issuesApp}/src/$1/` },
            { find: /^#q-app$/, replacement: `${issuesApp}/node_modules/@quasar/app-vite/exports/wrappers.js` },
            ownPackage('@tanstack/vue-query'),
            { find: /^quasar$/, replacement: `${issuesApp}/node_modules/quasar/dist/quasar.client.js` },
            ownPackage('quasar'),
            ownPackage('md-editor-v3'),
            ownPackage('vue-markdown-render'),
            { find: '@mocks', replacement: dir('./test/__mocks__') },
          ],
        },
        test: {
          ...common.test,
          name: 'issues-app',
          include: ['test/unit/vue-ts-issues-app/**/*.test.ts'],
          server: { deps: { inline: [/quasar/, /vue-demi/, /@tanstack/] } },
        },
      },
    ],
  },
});
