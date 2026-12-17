import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import app from '../server/app.js';
import EvidenceReel from '../models/EvidenceReel.js';
import AppealSignature from '../models/AppealSignature.js';

test('endorsement control communicates with the real API and database', { skip: !process.env.TEST_MONGODB_REPLICA_URI }, async () => {
  const reelId = new mongoose.Types.ObjectId();
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost' });
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalFetch = globalThis.fetch;
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: async (_name, callback) => callback() } } });
  let server, vite, root, cookie = '';
  let finishRequest;
  const requestFinished = new Promise(resolve => { finishRequest = resolve; });
  try {
    await mongoose.connect(process.env.TEST_MONGODB_REPLICA_URI);
    await Promise.all([EvidenceReel.init(), AppealSignature.init()]);
    await EvidenceReel.create({ _id: reelId });
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    globalThis.fetch = async (url, options) => {
      const response = await originalFetch(`${base}${url}`, { ...options, headers: cookie ? { cookie } : {} });
      if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      if (url.endsWith('/endorse')) finishRequest();
      return response;
    };
    vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
    const { EndorseButton } = await vite.ssrLoadModule('/src/components/EndorseButton.jsx');
    root = createRoot(document.getElementById('root'));
    await act(async () => root.render(React.createElement(EndorseButton, { reelId: String(reelId) })));
    await act(async () => { document.querySelector('button').click(); await requestFinished; });
    assert.match(document.body.textContent, /Endorsement recorded/);
    assert.match(document.body.textContent, /1 endorsements/);
    assert.equal((await EvidenceReel.findById(reelId)).endorsements, 1);
  } finally {
    if (root) await act(async () => root.unmount());
    if (vite) await vite.close();
    if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (mongoose.connection.readyState === 1) {
      await AppealSignature.deleteMany({ reelId });
      await EvidenceReel.deleteOne({ _id: reelId });
    }
    await mongoose.disconnect(); globalThis.fetch = originalFetch; dom.window.close();
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator;
    delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
