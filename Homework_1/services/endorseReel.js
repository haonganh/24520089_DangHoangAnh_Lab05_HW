import mongoose from 'mongoose';
import AppealSignature from '../models/AppealSignature.js';
import EvidenceReel from '../models/EvidenceReel.js';

export class ReelNotFoundError extends Error {
  constructor() {
    super('Reel not found');
    this.name = 'ReelNotFoundError';
  }
}

// Both writes must commit together; MongoDB must be a replica set or sharded cluster.
export async function endorseReel(reelId, voterHash) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      await AppealSignature.create([{ reelId, voterHash }], { session });
      const reel = await EvidenceReel.findByIdAndUpdate(
        reelId,
        { $inc: { endorsements: 1 } },
        { new: true, session },
      );
      if (!reel) throw new ReelNotFoundError();
      return reel;
    });
  } finally {
    await session.endSession();
  }
}
