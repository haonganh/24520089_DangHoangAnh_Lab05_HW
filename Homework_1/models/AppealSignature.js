import mongoose from 'mongoose';

const appealSignatureSchema = new mongoose.Schema({
  reelId: { type: mongoose.Schema.Types.ObjectId, required: true },
  voterHash: { type: String, required: true },
});

appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

export default mongoose.models.AppealSignature ?? mongoose.model('AppealSignature', appealSignatureSchema);
