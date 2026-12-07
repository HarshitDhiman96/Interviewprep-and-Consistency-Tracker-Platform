const mongoose = require('mongoose');

const revisionSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionTopic',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionCategory',
      required: true,
    },
    duration: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    confidenceBefore: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    confidenceAfter: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4000,
    },
    completed: {
      type: Boolean,
      default: true,
    },
    reminderDays: {
      type: Number,
      default: null,
      min: 1,
      max: 365,
    },
    localDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    revisedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

revisionSessionSchema.index({ userId: 1, topicId: 1, revisedAt: -1 });
revisionSessionSchema.index({ userId: 1, revisedAt: -1 });

module.exports = mongoose.model('RevisionSession', revisionSessionSchema);
