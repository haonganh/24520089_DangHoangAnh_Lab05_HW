import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import AppealSignature from '../models/AppealSignature.js';

test('requires a reel identifier and voter hash', () => {
  const error = new AppealSignature().validateSync();
  assert.ok(error.errors.reelId);
  assert.ok(error.errors.voterHash);
  assert.equal(new AppealSignature({ reelId: new mongoose.Types.ObjectId(), voterHash: 'hash' }).validateSync(), undefined);
});

test('declares a unique compound index on reelId and voterHash', () => {
  assert.ok(AppealSignature.schema.indexes().some(([keys, options]) =>
    keys.reelId === 1 && keys.voterHash === 1 && Object.keys(keys).length === 2 && options.unique === true));
});

test('persists a signature and rejects the same pair with E11000', { skip: !process.env.TEST_MONGODB_URI }, async () => {
  const reelId = new mongoose.Types.ObjectId();
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await AppealSignature.init();
    await AppealSignature.create({ reelId, voterHash: 'test-voter' });
    await assert.rejects(AppealSignature.create({ reelId, voterHash: 'test-voter' }), { code: 11000 });
    await AppealSignature.create({ reelId, voterHash: 'another-voter' });
    assert.equal(await AppealSignature.countDocuments({ reelId }), 2);
  } finally {
    if (mongoose.connection.readyState === 1) await AppealSignature.deleteMany({ reelId });
    await mongoose.disconnect();
  }
});
