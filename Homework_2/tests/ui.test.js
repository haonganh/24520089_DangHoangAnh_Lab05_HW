import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import axe from 'axe-core';

async function withUi(check) {
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Test</title></head><body><main><div id="root"></div></main></body></html>', { url: 'http://localhost', runScripts: 'outside-only' });
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try { await check({ dom, vite, root }); }
  finally { await act(async () => root.unmount()); await vite.close(); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IntersectionObserver; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
}

test('reel observes visibility, guards rejected playback, respects reduced motion and disconnects', async () => {
  await withUi(async ({ dom, vite, root }) => {
    let callback, options, disconnected = false, plays = 0, pauses = 0;
    const motion = { matches: false };
    window.matchMedia = () => motion;
    globalThis.IntersectionObserver = class {
      constructor(cb, config) { callback = cb; options = config; }
      observe() {}
      disconnect() { disconnected = true; }
    };
    dom.window.HTMLMediaElement.prototype.play = function () { plays++; return Promise.reject(new Error('blocked')); };
    dom.window.HTMLMediaElement.prototype.pause = function () { pauses++; };
    const { ReelCard } = await vite.ssrLoadModule('/src/components/ReelCard.jsx');
    const reel = { title: 'Demo', videoUrl: '/demo.mp4', telemetry: { fps: 60, verticalRecoilDeg: 14, syncOffsetMs: 0 } };
    await act(async () => root.render(React.createElement(ReelCard, { reel, rootRef: { current: document.getElementById('root') } })));
    assert.equal(options.threshold, 0.75);
    await act(async () => callback([{ isIntersecting: true, intersectionRatio: 0.4 }]));
    assert.equal(plays, 0);
    await act(async () => callback([{ isIntersecting: true, intersectionRatio: 0.75 }]));
    assert.equal(plays, 1);
    motion.matches = true;
    await act(async () => callback([{ isIntersecting: true, intersectionRatio: 1 }]));
    assert.ok(pauses > 0);
    await act(async () => root.unmount());
    assert.equal(disconnected, true);
  });
});

test('manual and native pause remain in force after the reel leaves and re-enters view', async () => {
  await withUi(async ({ dom, vite, root }) => {
    let callback, plays = 0, paused = true;
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    globalThis.IntersectionObserver = class {
      constructor(cb) { callback = cb; }
      observe() {}
      disconnect() {}
    };
    const { ReelCard } = await vite.ssrLoadModule('/src/components/ReelCard.jsx');
    const reel = { title: 'Demo', videoUrl: '/demo.mp4', telemetry: { fps: 60, verticalRecoilDeg: 14, syncOffsetMs: 0 } };
    await act(async () => root.render(React.createElement(ReelCard, { reel, rootRef: { current: document.getElementById('root') } })));
    const video = document.querySelector('video');
    Object.defineProperty(video, 'paused', { get: () => paused });
    video.play = () => { plays++; paused = false; video.dispatchEvent(new dom.window.Event('play')); return Promise.resolve(); };
    video.pause = () => { paused = true; video.dispatchEvent(new dom.window.Event('pause')); };
    const visible = { isIntersecting: true, intersectionRatio: 0.9 };
    const hidden = { isIntersecting: false, intersectionRatio: 0 };
    await act(async () => callback([visible]));
    assert.equal(plays, 1);
    await act(async () => document.querySelector('button').click());
    await act(async () => callback([hidden]));
    await act(async () => callback([visible]));
    assert.equal(plays, 1);
    await act(async () => document.querySelector('button').click());
    assert.equal(plays, 2);
    await act(async () => video.pause());
    await act(async () => callback([hidden]));
    await act(async () => callback([visible]));
    assert.equal(plays, 2);
  });
});

test('chat has bounded labeled input and selected controls pass automated axe checks', async () => {
  await withUi(async ({ dom, vite, root }) => {
    const { ChatPanel } = await vite.ssrLoadModule('/src/components/ChatPanel.jsx');
    await act(async () => root.render(React.createElement(ChatPanel)));
    const textarea = document.querySelector('textarea');
    assert.ok(textarea && document.querySelector('label[for="chat-input"]'));
    assert.equal(textarea.maxLength, 1000);
    dom.window.eval(axe.source);
    const result = await dom.window.axe.run(dom.window.document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, rules: { 'color-contrast': { enabled: false } } });
    assert.equal(result.violations.length, 0, result.violations.map(item => item.id).join(', '));
  });
});

test('consent dialog displays untrusted text and defaults focus to decline', async () => {
  await withUi(async ({ dom, vite, root }) => {
    dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    const { ConsentDialog } = await vite.ssrLoadModule('/src/components/ConsentDialog.jsx');
    let decision;
    await act(async () => root.render(React.createElement(ConsentDialog, { request: { reason: '<script>untrusted</script>' }, onDecision: value => { decision = value; } })));
    assert.equal(document.querySelector('pre').textContent, '<script>untrusted</script>');
    assert.equal(document.querySelector('pre script'), null);
    assert.equal(document.activeElement.textContent, 'Decline');
    await act(async () => document.querySelector('button').click());
    assert.equal(decision, false);
  });
});
