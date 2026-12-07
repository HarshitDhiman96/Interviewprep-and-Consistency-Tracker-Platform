const mongoose = require('mongoose');

const revisionCategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    order: {
      type: Number,
      default: 0,
    },
    seedKey: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

revisionCategorySchema.index({ userId: 1, order: 1 });
revisionCategorySchema.index(
  { userId: 1, seedKey: 1 },
  { unique: true, partialFilterExpression: { seedKey: { $type: 'string', $gt: '' } } }
);

module.exports = mongoose.model('RevisionCategory', revisionCategorySchema);
