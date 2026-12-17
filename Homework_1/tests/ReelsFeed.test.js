import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { createRoot } from 'react-dom/client';
import { createServer } from 'vite';

test('observer switches playback and cleans up even when play is rejected', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let callback, disconnected = false;
  globalThis.IntersectionObserver = class {
    constructor(cb) { callback = cb; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  const played = [], paused = [];
  dom.window.HTMLMediaElement.prototype.play = function () { played.push(this.dataset.reelId); return Promise.reject(new Error('autoplay blocked')); };
  dom.window.HTMLMediaElement.prototype.pause = function () { paused.push(this.dataset.reelId); };
  const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try {
    const { AppStateContext, AppDispatchContext } = await vite.ssrLoadModule('/src/context/AppProvider.jsx');
    const { ReelsFeed } = await vite.ssrLoadModule('/src/components/ReelsFeed.jsx');
    const state = { loading: false, error: null, evidenceList: [{ _id: 'a', videoUrl: '/a.mp4' }, { _id: 'b', videoUrl: '/b.mp4' }] };
    await act(async () => root.render(React.createElement(AppStateContext.Provider, { value: { ...state, loading: true } }, React.createElement(AppDispatchContext.Provider, { value: () => {} }, React.createElement(ReelsFeed)))));
    assert.equal(document.querySelector('.feed-placeholder').getAttribute('role'), 'status');
    await act(async () => root.render(React.createElement(AppStateContext.Provider, { value: state }, React.createElement(AppDispatchContext.Provider, { value: () => {} }, React.createElement(ReelsFeed)))));
    assert.equal(document.querySelector('[aria-label="Evidence reels"]').getAttribute('tabindex'), '0');
    const [a, b] = document.querySelectorAll('video');
    await act(async () => callback([{ target: a, isIntersecting: true, intersectionRatio: 1 }]));
    await act(async () => callback([{ target: a, isIntersecting: false, intersectionRatio: 0 }, { target: b, isIntersecting: true, intersectionRatio: 1 }]));
    assert.deepEqual(played, ['a', 'b']);
    assert.ok(paused.includes('a'));
    await act(async () => root.unmount());
    assert.equal(disconnected, true);
    assert.ok(paused.includes('b'));
  } finally {
    await vite.close(); dom.window.close();
    delete globalThis.window; delete globalThis.document; delete globalThis.IntersectionObserver; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
