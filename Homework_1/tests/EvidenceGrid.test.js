import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { realpathSync } from 'node:fs';

test('grid renders the filtered page, clamps the page and handles empty results', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost' });
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.getElementById('root'));
  const vite = await createServer({ root: realpathSync(process.cwd()), server: { middlewareMode: true, hmr: { port: 0 } }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { AppStateContext, AppDispatchContext } = await vite.ssrLoadModule('/src/context/AppProvider.jsx');
    const { EvidenceGrid } = await vite.ssrLoadModule('/src/components/EvidenceGrid.jsx');
    const items = Array.from({ length: 5 }, (_, i) => ({ _id: String(i), title: `Clip ${i}`, playerTags: ['Himass'], stage: 'Final' }));
    const render = async state => {
      await act(async () => root.render(React.createElement(AppStateContext.Provider, { value: state }, React.createElement(AppDispatchContext.Provider, { value: () => {} }, React.createElement(EvidenceGrid)))));
      return document.body.textContent;
    };
    const state = { evidenceList: items, filterTag: 'Himass', filterStage: 'Final', currentPage: 2, pageSize: 2, loading: false };
    const page = await render(state);
    assert.match(page, /Clip 2/);
    assert.match(page, /Clip 3/);
    assert.doesNotMatch(page, /Clip 1/);
    assert.match(await render({ ...state, currentPage: 99 }), /Page 3 of 3/);
    assert.match(await render({ ...state, filterTag: 'TanVuu' }), /No matching evidence/);
    await render({ ...state, currentPage: 1 });
    const clipZero = [...document.querySelectorAll('.evidence-card')].find(card => card.textContent.includes('Clip 0'));
    await render({ ...state, currentPage: 1, evidenceList: [items[1], items[0], ...items.slice(2)] });
    const movedClipZero = [...document.querySelectorAll('.evidence-card')].find(card => card.textContent.includes('Clip 0'));
    assert.equal(movedClipZero, clipZero);
  } finally { await act(async () => root.unmount()); await vite.close(); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
