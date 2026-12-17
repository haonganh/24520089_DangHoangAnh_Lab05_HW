import mongoose from 'mongoose';

const evidenceReelSchema = new mongoose.Schema({
  endorsements: { type: Number, default: 0, min: 0 },
});

export default mongoose.models.EvidenceReel ?? mongoose.model('EvidenceReel', evidenceReelSchema);
