const mongoose = require('mongoose');

// Enhanced revision model with scheduling and DSA-specific tracking
const revisionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skill: { type: String, required: true },
  topic: { type: String, required: true },

  // DSA-specific enrichments
  problemName: { type: String, default: '' },
  normalizedProblemName: { type: String, default: '' },
  leetcodeNumber: { type: String, default: '' },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', ''],
    default: '',
  },

  // Scheduling
  revisionCount: { type: Number, default: 1 },
  currentInterval: { type: Number, default: 1 },   // days interval
  nextReviewAt: { type: Date, default: null },
  lastRevisedAt: { type: Date, default: Date.now },
  lastAttemptAt: { type: Date },
  firstAttemptAt: { type: Date },
  lastResult: { type: String, default: '' },
  reviewCount: { type: Number, default: 0 },
  attemptCount: { type: Number, default: 1 },
  reviewHistory: [{
    reviewedAt: { type: Date, default: Date.now },
    scheduledFor: { type: Date },
    rating: { type: String, enum: ['again', 'hard', 'good', 'easy'], required: true },
    timeSpentMinutes: { type: Number, min: 1, max: 1440, required: true },
  }],
  missedCount: { type: Number, default: 0 },        // times overdue & missed

  status: {
    type: String,
    enum: ['active', 'needs_revision', 'mastered'],
    default: 'needs_revision',
  },

}, { timestamps: true });

revisionSchema.index({ user: 1, skill: 1, normalizedProblemName: 1 });
revisionSchema.index({ user: 1, nextReviewAt: 1, status: 1 });

module.exports = mongoose.model('Revision', revisionSchema);