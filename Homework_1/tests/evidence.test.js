import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEvidence } from '../src/components/evidence.js';

test('filters evidence by player and stage without mutating the source', () => {
  const items = [{ _id: '1', playerTags: ['Himass'], stage: 'Final' }, { _id: '2', playerTags: ['TanVuu'], stage: 'Group' }];
  assert.deepEqual(filterEvidence(items, 'Himass', 'Final').map(item => item._id), ['1']);
  assert.deepEqual(filterEvidence(items, 'Himass', 'Group'), []);
  assert.equal(filterEvidence(items, '', '').length, 2);
  assert.equal(items.length, 2);
});
