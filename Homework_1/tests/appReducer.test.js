import test from 'node:test';
import assert from 'node:assert/strict';
import { appReducer, initialState } from '../src/context/appReducer.js';

test('loading and errors replace state predictably without altering the input', () => {
  const loading = appReducer(initialState, { type: 'LOAD_START' });
  const failed = appReducer(loading, { type: 'LOAD_ERROR', error: 'offline' });
  const loaded = appReducer(failed, { type: 'LOAD_SUCCESS', items: [{ _id: '1' }] });
  assert.equal(failed.error, 'offline');
  assert.deepEqual(loaded.evidenceList, [{ _id: '1' }]);
  assert.equal(loaded.error, null);
  assert.equal(loaded.loading, false);
  assert.deepEqual(initialState.evidenceList, []);
});

test('filter changes reset pagination and playback uses a stable identifier', () => {
  const paged = appReducer(initialState, { type: 'SET_PAGE', page: 3 });
  const tagged = appReducer(paged, { type: 'SET_FILTER_TAG', tag: 'Himass' });
  const staged = appReducer({ ...tagged, currentPage: 2 }, { type: 'SET_FILTER_STAGE', stage: 'final' });
  assert.equal(tagged.currentPage, 1);
  assert.equal(staged.currentPage, 1);
  assert.equal(appReducer(staged, { type: 'SET_ACTIVE_REEL', id: 'abc' }).activeReelId, 'abc');
  assert.equal(appReducer(staged, { type: 'SET_PAGE', page: -5 }).currentPage, 1);
  assert.equal(appReducer(staged, { type: 'UNKNOWN' }), staged);
});
