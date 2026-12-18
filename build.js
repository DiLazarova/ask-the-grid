import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

// Inline the theme and components so the sample also opens from disk.
const read = path => readFile(path, 'utf8');
const [page, theme, styles, app, ...licenses] = await Promise.all([
  read('src/index.html'),
  read('node_modules/igniteui-webcomponents/themes/light/fluent.css'),
  read('src/sample.css'),
  build({ entryPoints: ['src/sample.js'], bundle: true, minify: true, write: false,
    format: 'iife', target: 'es2022', legalComments: 'inline' }),
  ...['igniteui-grid-lite', 'igniteui-webcomponents', 'igniteui-i18n-core', 'lit',
      '@lit/context', '@floating-ui/dom', '@floating-ui/core', '@floating-ui/utils']
    .map(pkg => read(`node_modules/${pkg}/LICENSE`)),
  read('node_modules/tslib/LICENSE.txt'),
]);
const js = app.outputFiles[0].text;
const notices = licenses.join('\n').replaceAll('-->', '-- >');
await writeFile('index.html', page
  .replace('<!-- styles -->', () => `<style>${theme}${styles}</style>`)
  .replace('<!-- app -->', () => `<script>${js}</script>\n<!--\n${notices}\n-->`));
