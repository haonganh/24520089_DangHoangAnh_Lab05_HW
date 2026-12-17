import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import AppealSignature from '../models/AppealSignature.js';
import EvidenceReel from '../models/EvidenceReel.js';
import { endorseReel, ReelNotFoundError } from '../services/endorseReel.js';

test('transaction increments once, rejects duplicates, and rolls back missing reels', { skip: !process.env.TEST_MONGODB_REPLICA_URI }, async () => {
  const reelId = new mongoose.Types.ObjectId();
  const missingId = new mongoose.Types.ObjectId();
  try {
    await mongoose.connect(process.env.TEST_MONGODB_REPLICA_URI);
    await Promise.all([AppealSignature.init(), EvidenceReel.init()]);
    await EvidenceReel.create({ _id: reelId });
    assert.equal((await endorseReel(reelId, 'voter')).endorsements, 1);
    await assert.rejects(endorseReel(reelId, 'voter'), { code: 11000 });
    assert.equal((await EvidenceReel.findById(reelId)).endorsements, 1);
    await assert.rejects(endorseReel(missingId, 'voter'), ReelNotFoundError);
    assert.equal(await AppealSignature.countDocuments({ reelId: missingId }), 0);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await AppealSignature.deleteMany({ reelId: { $in: [reelId, missingId] } });
      await EvidenceReel.deleteOne({ _id: reelId });
    }
    await mongoose.disconnect();
  }
});

test('concurrent retries count one signature per voter', { skip: !process.env.TEST_MONGODB_REPLICA_URI }, async () => {
  const reelId = new mongoose.Types.ObjectId();
  try {
    await mongoose.connect(process.env.TEST_MONGODB_REPLICA_URI);
    await Promise.all([AppealSignature.init(), EvidenceReel.init()]);
    await EvidenceReel.create({ _id: reelId });
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => endorseReel(reelId, 'same-voter')),
    );
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.ok(results.filter(result => result.status === 'rejected').every(result => result.reason.code === 11000));
    assert.equal((await EvidenceReel.findById(reelId)).endorsements, 1);
    assert.equal(await AppealSignature.countDocuments({ reelId }), 1);
    await Promise.all(['voter-a', 'voter-b'].map(voter => endorseReel(reelId, voter)));
    assert.equal((await EvidenceReel.findById(reelId)).endorsements, 3);
    assert.equal(await AppealSignature.countDocuments({ reelId }), 3);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await AppealSignature.deleteMany({ reelId });
      await EvidenceReel.deleteOne({ _id: reelId });
    }
    await mongoose.disconnect();
  }
});
