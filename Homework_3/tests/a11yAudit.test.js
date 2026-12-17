import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

test('Rendered App markup passes axe-core WCAG 2.2 AA rules with zero violations', async () => {
  const result = await build({
    entryPoints: [path.join(rootDir, 'src/App.jsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom', 'firebase/*', 'pusher-js'],
    define: {
      'import.meta.env': '{}',
      'import.meta.env.VITE_API_BASE_URL': '""',
      'import.meta.env.VITE_FIREBASE_API_KEY': '""',
      'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': '""',
      'import.meta.env.VITE_FIREBASE_PROJECT_ID': '""',
      'import.meta.env.VITE_FIREBASE_APP_ID': '""',
      'import.meta.env.VITE_PUSHER_KEY': '""',
      'import.meta.env.VITE_PUSHER_CLUSTER': '""',
    },
  });

  const mod = { exports: {} };
  const loader = new Function('require', 'module', 'exports', result.outputFiles[0].text);
  loader(require, mod, mod.exports);
  const App = mod.exports.default;

  const markup = renderToStaticMarkup(React.createElement(App));
  const dom = new JSDOM(
    `<!doctype html>
    <html lang="en">
      <head><title>Homework 3 — Multi-Room Real-Time Chat</title></head>
      <body><div id="root">${markup}</div></body>
    </html>`,
    { url: 'http://localhost:5173/' }
  );

  const axeResults = await axe.run(dom.window.document.documentElement, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    },
    rules: {
      // jsdom does not compute CSS layout/color-contrast; contrast is verified in CSS contract tests
      'color-contrast': { enabled: false },
    },
  });

  assert.equal(
    axeResults.violations.length,
    0,
    `Expected 0 WCAG 2.2 AA violations, found: ${JSON.stringify(axeResults.violations, null, 2)}`
  );
});
