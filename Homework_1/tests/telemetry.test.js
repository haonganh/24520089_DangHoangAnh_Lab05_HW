import test from 'node:test';
import assert from 'node:assert/strict';
import { calcZoneDelta, fpsStatus } from '../src/components/telemetry.js';

test('FPS status follows the slide thresholds and handles missing values', () => {
  assert.equal(fpsStatus(60), 'NOMINAL');
  assert.equal(fpsStatus(59.4), 'NOMINAL');
  assert.equal(fpsStatus(59.39), 'MARGINAL');
  assert.equal(fpsStatus(55), 'MARGINAL');
  assert.equal(fpsStatus(54.99), 'DESYNC');
  assert.equal(fpsStatus(undefined), 'UNAVAILABLE');
  assert.equal(fpsStatus(-1), 'UNAVAILABLE');
});

test('regional delta uses explicit demo baselines and handles missing data', () => {
  assert.equal(calcZoneDelta(14.2, 'ASIA'), 0.2);
  assert.equal(calcZoneDelta(13, 'EUROPE'), -0.5);
  assert.equal(calcZoneDelta(14, 'UNKNOWN'), null);
  assert.equal(calcZoneDelta(undefined, 'ASIA'), null);
});
