const mongoose = require('mongoose');

const TOPIC_STATUSES = [
  'Not Started',
  'Learning',
  'Needs Revision',
  'In Progress',
  'Comfortable',
  'Mastered',
];

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    type: {
      type: String,
      enum: ['link', 'doc', 'video', 'repo', 'note'],
      default: 'link',
    },
  },
  { _id: true }
);

const revisionTopicSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionCategory',
      required: true,
      index: true,
    },
    parentTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionTopic',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 12000,
    },
    resources: {
      type: [resourceSchema],
      default: [],
    },
    status: {
      type: String,
      enum: TOPIC_STATUSES,
      default: 'Not Started',
    },
    confidence: {
      type: Number,
      min: 1,
      max: 5,
      default: 1,
    },
    order: {
      type: Number,
      default: 0,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalTimeSpentMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastRevisedAt: {
      type: Date,
      default: null,
    },
    nextRevisionAt: {
      type: Date,
      default: null,
    },
    reminderIntervalDays: {
      type: Number,
      default: null,
      min: 1,
      max: 365,
    },
    sourceMaterialId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyMaterial',
      default: null,
    },
    seedKey: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

revisionTopicSchema.index({ userId: 1, categoryId: 1, parentTopicId: 1, order: 1 });
revisionTopicSchema.index({ userId: 1, status: 1 });
revisionTopicSchema.index({ userId: 1, nextRevisionAt: 1 });
revisionTopicSchema.index(
  { userId: 1, seedKey: 1 },
  { unique: true, partialFilterExpression: { seedKey: { $type: 'string', $gt: '' } } }
);

module.exports = mongoose.model('RevisionTopic', revisionTopicSchema);
module.exports.TOPIC_STATUSES = TOPIC_STATUSES;
