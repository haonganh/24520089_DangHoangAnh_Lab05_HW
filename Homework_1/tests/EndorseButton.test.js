import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

async function runButtonTest(fetchMock, check, locks = { request: async (_name, callback) => callback() }) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost' });
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalFetch = globalThis.fetch;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
  globalThis.fetch = fetchMock;
  const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try {
    const { EndorseButton } = await vite.ssrLoadModule('/src/components/EndorseButton.jsx');
    await act(async () => root.render(React.createElement(EndorseButton, { reelId: '123', endorsements: 0 })));
    await check();
  } finally {
    await act(async () => root.unmount()); await vite.close(); dom.window.close(); globalThis.fetch = originalFetch;
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
    delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
}

test('conflict refreshes count and ignores a delayed stale initial response', async () => {
  let releaseInitial;
  let gets = 0;
  const fetchMock = async (url, options) => {
    if (url.endsWith('/identity')) return { ok: true };
    if (options?.method === 'PATCH') return { ok: false, status: 409 };
    gets++;
    if (gets === 1) return new Promise(resolve => { releaseInitial = resolve; });
    return { ok: true, json: async () => ({ endorsements: 7 }) };
  };
  await runButtonTest(fetchMock, async () => {
    await act(async () => document.querySelector('button').click());
    assert.match(document.body.textContent, /7 endorsements/);
    assert.match(document.body.textContent, /already endorsed/);
    await act(async () => releaseInitial({ ok: true, json: async () => ({ endorsements: 2 }) }));
    assert.match(document.body.textContent, /7 endorsements/);
    assert.equal(document.querySelector('button').disabled, true);
  });
});

test('conflict shows unavailable when count refresh fails', async () => {
  await runButtonTest(async (url, options) => {
    if (url.endsWith('/identity')) return { ok: true };
    if (options?.method === 'PATCH') return { ok: false, status: 409 };
    throw new Error('offline');
  }, async () => {
    await act(async () => document.querySelector('button').click());
    assert.match(document.body.textContent, /Count unavailable/);
    assert.match(document.body.textContent, /already endorsed/);
  });
});

test('browser without Web Locks fails closed with a useful message', async () => {
  let identityCalls = 0;
  await runButtonTest(async url => {
    if (url.endsWith('/identity')) identityCalls++;
    return { ok: false };
  }, async () => {
    await act(async () => document.querySelector('button').click());
    assert.match(document.body.textContent, /cannot safely coordinate/);
    assert.equal(identityCalls, 0);
  }, null);
});
