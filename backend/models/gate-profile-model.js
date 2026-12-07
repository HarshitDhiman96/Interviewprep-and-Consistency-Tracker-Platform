const mongoose = require('mongoose');

const gateProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    unique: true,
  },
  examYear: { type: Number, required: true },
  examDate: { type: Date, default: null },
  applicationDeadline: { type: Date, default: null },
  applicationStatus: {
    type: String,
    enum: ['not_started', 'in_progress', 'submitted'],
    default: 'not_started',
  },
}, { timestamps: true });

module.exports = mongoose.model('GateProfile', gateProfileSchema);
