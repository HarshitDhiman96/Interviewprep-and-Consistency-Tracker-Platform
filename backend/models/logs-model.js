const mongoose = require('mongoose');

// Enhanced log model supporting DSA, Dev, and Other categories
const logSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
  },

  // ── Category (what did you work on today) ──────────────────────
  category: {
    type: String,
    enum: ['dsa', 'dev', 'other'],
    required: true,
    default: 'dsa',
  },

  // ── Shared fields ───────────────────────────────────────────────
  skill: { type: String, required: true },
  timespent: { type: Number, required: true }, // hours
  mood: { type: String, default: '' },
  reflection: { type: String, default: '' },

  // ── DSA-specific ─────────────────────────────────────────────────
  topic: { type: String, default: '' },           // topic / question name
  leetcodeNumber: { type: String, default: '' },   // e.g. "234"
  status: {
    type: String,
    enum: ['solved', 'stuck', 'revised', ''],
    default: '',
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', ''],
    default: '',
  },
  result: {
    type: String,
    enum: ['solved_independently', 'logic_understood', 'needed_solution', ''],
    default: '',
  },
  revisionDays: { type: Number, default: 0 },      // "revise in X days"
  problemName: { type: String, default: '' },
  revisionProblemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Revision',
    default: null,
  },
  attemptNumber: { type: Number, default: 1 },
  attemptedAt: { type: Date },

  // ── Dev-specific ─────────────────────────────────────────────────
  projectName: { type: String, default: '' },
  devNotes: { type: String, default: '' },      // what did you do today
  gitRepoLink: { type: String, default: '' },   // optional git repo URL

  // ── Other-specific ───────────────────────────────────────────────
  otherTitle: { type: String, default: '' },
  otherNotes: { type: String, default: '' },

}, { timestamps: true });

logSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('log', logSchema);