import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import EvidenceReel from '../models/EvidenceReel.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
const reels = JSON.parse(await readFile(new URL('../public/evidence.json', import.meta.url), 'utf8'));
try {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const reel of reels) {
    if (!mongoose.isValidObjectId(reel._id)) throw new Error('Invalid demo reel id');
    await EvidenceReel.updateOne({ _id: reel._id }, { $setOnInsert: { endorsements: 0 } }, { upsert: true });
  }
  console.log(`Ensured ${reels.length} demo reels exist without resetting counts.`);
} finally {
  await mongoose.disconnect();
}
