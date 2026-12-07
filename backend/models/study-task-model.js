const mongoose = require('mongoose');

const TASK_PRIORITIES = ['low', 'medium', 'high'];
const TASK_STATUSES = ['pending', 'completed'];

const studyTaskSchema = new mongoose.Schema(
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
      default: null,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RevisionCategory',
      default: null,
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
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'medium',
    },
    estimatedDuration: {
      type: Number,
      required: true,
      min: 1,
      max: 720,
      default: 30,
    },
    actualDuration: {
      type: Number,
      min: 0,
      max: 1440,
      default: 0,
    },
    // Stored in user's local calendar date (YYYY-MM-DD) to avoid UTC off-by-one drift
    scheduledDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'pending',
    },
    completedAt: {
      type: Date,
      default: null,
    },
    completedLocalDate: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

studyTaskSchema.index({ userId: 1, scheduledDate: 1, status: 1 });
studyTaskSchema.index({ userId: 1, topicId: 1 });

module.exports = mongoose.model('StudyTask', studyTaskSchema);
module.exports.TASK_PRIORITIES = TASK_PRIORITIES;
module.exports.TASK_STATUSES = TASK_STATUSES;
