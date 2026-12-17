import mongoose from 'mongoose';

export const VALID_ROOMS = Object.freeze([
  'community-appeal-hub',
  'hen-ho-nhung-khong-yeu',
]);

export const ROOM_METADATA = Object.freeze({
  'community-appeal-hub': {
    id: 'community-appeal-hub',
    title: 'Community Appeal Hub',
    subtitle: '#JusticeForHimassTanVuu — Evidence Verification',
    badge: 'Room A',
  },
  'hen-ho-nhung-khong-yeu': {
    id: 'hen-ho-nhung-khong-yeu',
    title: 'Hen Ho Nhung Khong Yeu',
    subtitle: 'Khiem & Huong Giang — Tactical Debate Room',
    badge: 'Room B',
  },
});

const chatMessageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      enum: VALID_ROOMS,
      index: true,
    },
    messageContent: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    authorUid: {
      type: String,
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorTag: {
      type: String,
      default: 'Member',
      trim: true,
    },
    evidenceRef: {
      type: String,
      default: '',
      trim: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'evidence_messages',
  }
);

chatMessageSchema.index({ roomId: 1, createdAt: 1 });

export const ChatMessage =
  mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema);
