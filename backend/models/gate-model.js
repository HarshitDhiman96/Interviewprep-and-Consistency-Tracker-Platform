const mongoose = require('mongoose');

// GATE Subject schema: tracks syllabus coverage and practice for each subject
const gateSubjectSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
  },
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  section: {
    // e.g. "Engineering Mathematics", "Computer Science", "General Aptitude"
    type: String,
    default: 'Computer Science',
  },
  syllabusTopics: [
    {
      name: { type: String, required: true },
      covered: { type: Boolean, default: false },
      coveredAt: { type: Date },
    },
  ],
  practiceCount: {
    type: Number,
    default: 0,
  },
  practiceTime: {
    // total minutes spent
    type: Number,
    default: 0,
  },
  practiceQuestions: {
    type: Number,
    default: 0,
  },
  practiceSolved: {
    type: Number,
    default: 0,
  },
  practiceSessions: [{
    practicedAt: { type: Date, default: Date.now },
    timeSpentMinutes: { type: Number, min: 1, max: 1440, required: true },
    questionsAttempted: { type: Number, min: 0, default: 0 },
    questionsSolved: { type: Number, min: 0, default: 0 },
    notes: { type: String, default: '' },
  }],
  lastPracticedAt: {
    type: Date,
  },
  notes: {
    type: String,
    default: '',
  },
  targetDate: {
    type: Date,
  },
}, { timestamps: true });

gateSubjectSchema.index({ user: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model('GateSubject', gateSubjectSchema);
