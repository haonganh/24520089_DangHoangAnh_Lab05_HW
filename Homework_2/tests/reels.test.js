import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { app } from '../server/app.js';

test('reel schema requires slide fields and declares the sorting index', () => {
  const error = new EvidenceReel().validateSync();
  assert.ok(error.errors.title && error.errors.videoUrl && error.errors.verticalRecoilDeg);
  assert.equal(new EvidenceReel({ title: 'Demo', videoUrl: '/demo.mp4', verticalRecoilDeg: 14 }).fps, 60);
  assert.ok(EvidenceReel.schema.indexes().some(([index]) => index.createdAt === -1 && index.endorsements === -1));
});

test('direct write route is disabled by default', async () => {
  const previous = process.env.ENABLE_UNSAFE_DEMO_WRITES;
  delete process.env.ENABLE_UNSAFE_DEMO_WRITES;
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v2/reels/665000000000000000000101/endorse`, { method: 'PATCH' });
    assert.equal(response.status, 503);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.ENABLE_UNSAFE_DEMO_WRITES; else process.env.ENABLE_UNSAFE_DEMO_WRITES = previous;
  }
});

test('endorsement increments atomically under concurrent requests', { skip: !process.env.TEST_MONGODB_URI }, async () => {
  let server;
  const id = new mongoose.Types.ObjectId();
  const previous = process.env.ENABLE_UNSAFE_DEMO_WRITES;
  process.env.ENABLE_UNSAFE_DEMO_WRITES = 'true';
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    await EvidenceReel.create({ _id: id, title: 'Test', videoUrl: '/test.mp4', verticalRecoilDeg: 14 });
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/v2/reels`;
    assert.equal((await fetch(`${base}/bad/endorse`, { method: 'PATCH' })).status, 400);
    assert.equal((await fetch(`${base}/${new mongoose.Types.ObjectId()}/endorse`, { method: 'PATCH' })).status, 404);
    const responses = await Promise.all(Array.from({ length: 8 }, () => fetch(`${base}/${id}/endorse`, { method: 'PATCH' })));
    assert.ok(responses.every(response => response.status === 200));
    assert.equal((await EvidenceReel.findById(id)).endorsements, 8);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (mongoose.connection.readyState === 1) await EvidenceReel.deleteOne({ _id: id });
    await mongoose.disconnect();
    if (previous === undefined) delete process.env.ENABLE_UNSAFE_DEMO_WRITES; else process.env.ENABLE_UNSAFE_DEMO_WRITES = previous;
  }
});
