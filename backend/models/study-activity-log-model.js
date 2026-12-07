const mongoose = require('mongoose');

const studyActivityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyTask',
      default: null,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionTopic',
      default: null,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionCategory',
      default: null,
    },
    activityType: {
      type: String,
      enum: ['task_completed', 'task_reopened', 'revision_session'],
      required: true,
    },
    // Actual study time spent (minutes), tracked separately from estimatedDuration
    duration: {
      type: Number,
      default: 0,
      min: 0,
      max: 1440,
    },
    estimatedDuration: {
      type: Number,
      default: 0,
      min: 0,
      max: 1440,
    },
    // User's local calendar date (YYYY-MM-DD)
    activityDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    status: {
      type: String,
      enum: ['completed', 'reopened'],
      default: 'completed',
    },
    // Only active completion logs are summed in daily/weekly totals, preventing duplicate counting
    isActive: {
      type: Boolean,
      default: true,
    },
    reopenedAt: {
      type: Date,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

studyActivityLogSchema.index({ userId: 1, activityDate: 1, activityType: 1, isActive: 1 });
// Guarantee at most one active completion log per task
studyActivityLogSchema.index(
  { userId: 1, taskId: 1, activityType: 1 },
  {
    unique: true,
    partialFilterExpression: {
      activityType: 'task_completed',
      isActive: true,
      taskId: { $type: 'objectId' },
    },
  }
);

module.exports = mongoose.model('StudyActivityLog', studyActivityLogSchema);
