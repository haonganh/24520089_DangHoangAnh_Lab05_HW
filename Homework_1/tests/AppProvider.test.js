import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import React, { act, memo } from 'react';
import { createRoot } from 'react-dom/client';
import { createServer } from 'vite';

test('theme changes update the document without re-rendering dispatch-only consumers', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => [] });
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try {
    const { AppProvider, useAppState, useAppDispatch } = await vite.ssrLoadModule('/src/context/AppProvider.jsx');
    let dispatch;
    let dispatchRenders = 0;
    const DispatchConsumer = memo(function DispatchConsumer() {
      dispatchRenders++;
      dispatch = useAppDispatch();
      return null;
    });
    function StateConsumer() {
      return React.createElement('span', null, useAppState().theme);
    }
    await act(async () => root.render(React.createElement(AppProvider, null,
      React.createElement(DispatchConsumer), React.createElement(StateConsumer))));
    assert.equal(document.documentElement.dataset.theme, 'dark');
    await act(async () => dispatch({ type: 'SET_THEME', theme: 'light' }));
    assert.equal(document.documentElement.dataset.theme, 'light');
    assert.equal(document.querySelector('span').textContent, 'light');
    assert.equal(dispatchRenders, 1);
  } finally {
    await act(async () => root.unmount());
    await vite.close();
    dom.window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.fetch = originalFetch;
  }
});
