import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';
import { createServer } from 'vite';

test('rendered evidence controls have no automatically detectable WCAG A/AA violations', async () => {
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Telemetry Reels</title></head><body><main><div id="root"></div></main></body></html>', { url: 'http://localhost', runScripts: 'outside-only' });
  globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const vite = await createServer({ server: { middlewareMode: true, hmr: { port: 0 } }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const root = createRoot(document.getElementById('root'));
  try {
    const { AppStateContext, AppDispatchContext } = await vite.ssrLoadModule('/src/context/AppProvider.jsx');
    const { EvidenceGrid } = await vite.ssrLoadModule('/src/components/EvidenceGrid.jsx');
    const { CaseTimeline } = await vite.ssrLoadModule('/src/components/CaseTimeline.jsx');
    const { EndorseButton } = await vite.ssrLoadModule('/src/components/EndorseButton.jsx');
    const state = { evidenceList: [{ _id: '1', title: 'Example', stage: 'Final', playerTags: ['Himass'] }], filterTag: '', filterStage: '', currentPage: 1, pageSize: 6, loading: false };
    await act(async () => root.render(React.createElement(AppStateContext.Provider, { value: state }, React.createElement(AppDispatchContext.Provider, { value: () => {} }, React.createElement(React.Fragment, null, React.createElement(EvidenceGrid), React.createElement(EndorseButton, { reelId: '1' }), React.createElement(CaseTimeline))))));
    dom.window.eval(axe.source);
    const result = await dom.window.axe.run(dom.window.document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, rules: { 'color-contrast': { enabled: false } } });
    assert.equal(result.violations.length, 0, result.violations.map(item => item.id).join(', '));
  } finally { await act(async () => root.unmount()); await vite.close(); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
