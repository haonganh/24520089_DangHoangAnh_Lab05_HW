import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

test('duplicate endorsement reports conflict without increasing the count', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost' });
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => url.endsWith('/identity') ? { ok: true } : { ok: false, status: 409 };
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try {
    const { EndorseButton } = await vite.ssrLoadModule('/src/components/EndorseButton.jsx');
    await act(async () => root.render(React.createElement(EndorseButton, { reelId: '123', endorsements: 5 })));
    await act(async () => document.querySelector('button').click());
    assert.match(document.body.textContent, /5 endorsements/);
    assert.match(document.body.textContent, /already endorsed/);
    assert.equal(document.querySelector('button').disabled, true);
  } finally {
    await act(async () => root.unmount()); await vite.close(); dom.window.close(); globalThis.fetch = originalFetch;
    delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
