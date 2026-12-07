const mongoose = require('mongoose');
const RevisionCategory = require('../models/revision-category-model');
const RevisionTopic = require('../models/revision-topic-model');
const RevisionSession = require('../models/revision-session-model');
const User = require('../models/user-model');
const { seedRevisionLibraryForUser } = require('../utils/syllabus-seed');
const { computeLibrarySummary } = require('../utils/learning-summary');

const { TOPIC_STATUSES } = RevisionTopic;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const sanitizeResources = (resources) => {
  if (!Array.isArray(resources)) return undefined;
  const allowedTypes = new Set(['link', 'doc', 'video', 'repo', 'note']);
  const cleaned = [];

  for (const item of resources) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || '').trim().slice(0, 160);
    const url = String(item.url || '').trim().slice(0, 1000);
    if (!title || !url) continue;

    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Invalid protocol');
      }
    } catch {
      throw new Error(`Resource URL "${url}" must be a valid HTTP or HTTPS link.`);
    }

    cleaned.push({
      title,
      url,
      type: allowedTypes.has(item.type) ? item.type : 'link',
    });
  }

  return cleaned.slice(0, 30);
};

const computeSummaryResponse = (categories, topics) => {
  const { overall, categoryBreakdown } = computeLibrarySummary(categories, topics);
  return { overall, categoryBreakdown };
};

// ── GET /api/learning/library ────────────────────────────────────────────────
const getLibrary = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select('revisionLibrarySeeded').lean();

    if (user && !user.revisionLibrarySeeded) {
      await seedRevisionLibraryForUser(userId, { forceMissing: false });
    }

    const [categories, topics] = await Promise.all([
      RevisionCategory.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionTopic.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    const summary = computeSummaryResponse(categories, topics);

    return res.status(200).json({
      success: true,
      data: {
        categories,
        topics,
        summary,
      },
    });
  } catch (error) {
    console.error('Error fetching revision library:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load revision library.',
    });
  }
};

// ── POST /api/learning/seed ──────────────────────────────────────────────────
const seedLibrary = async (req, res) => {
  try {
    const userId = req.user.id;
    const forceMissing = Boolean(req.body?.forceMissing ?? true);
    const result = await seedRevisionLibraryForUser(userId, { forceMissing });

    const [categories, topics] = await Promise.all([
      RevisionCategory.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionTopic.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      message:
        result.categoriesAdded || result.topicsAdded
          ? `Added ${result.categoriesAdded} categories and ${result.topicsAdded} topics.`
          : 'Default syllabus is already present.',
      data: {
        ...result,
        categories,
        topics,
        summary: computeSummaryResponse(categories, topics),
      },
    });
  } catch (error) {
    console.error('Error seeding revision library:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to seed default syllabus.',
    });
  }
};

// ── POST /api/learning/categories ────────────────────────────────────────────
const createCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!name || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required (max 120 characters).',
      });
    }

    const lastCategory = await RevisionCategory.findOne({ userId })
      .sort({ order: -1 })
      .select('order')
      .lean();
    const order = Number.isInteger(req.body?.order)
      ? req.body.order
      : (lastCategory?.order ?? -1) + 1;

    const category = await RevisionCategory.create({
      userId,
      name,
      description: description.slice(0, 1000),
      order,
    });

    return res.status(201).json({
      success: true,
      data: category,
    });
  } catch (error) {
    console.error('Error creating revision category:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create category.',
    });
  }
};

// ── PATCH /api/learning/categories/:categoryId ───────────────────────────────
const updateCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { categoryId } = req.params;

    if (!isValidObjectId(categoryId)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const category = await RevisionCategory.findOne({ _id: categoryId, userId });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    if (req.body?.name !== undefined) {
      const name = String(req.body.name || '').trim();
      if (!name || name.length > 120) {
        return res.status(400).json({
          success: false,
          message: 'Category name is required (max 120 characters).',
        });
      }
      category.name = name;
    }

    if (req.body?.description !== undefined) {
      category.description = String(req.body.description || '').trim().slice(0, 1000);
    }

    if (Number.isInteger(req.body?.order)) {
      category.order = req.body.order;
    }

    await category.save();

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    console.error('Error updating revision category:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update category.',
    });
  }
};

// ── PUT /api/learning/categories/reorder ─────────────────────────────────────
const reorderCategories = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderedIds } = req.body || {};

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'orderedIds must be a non-empty array of category IDs.',
      });
    }

    if (orderedIds.some((id) => !isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: 'One or more category IDs are invalid.',
      });
    }

    const ops = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: new mongoose.Types.ObjectId(id), userId: new mongoose.Types.ObjectId(userId) },
        update: { $set: { order: index } },
      },
    }));

    await RevisionCategory.bulkWrite(ops);

    return res.status(200).json({
      success: true,
      message: 'Categories reordered.',
    });
  } catch (error) {
    console.error('Error reordering categories:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reorder categories.',
    });
  }
};

// ── DELETE /api/learning/categories/:categoryId ──────────────────────────────
const deleteCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { categoryId } = req.params;

    if (!isValidObjectId(categoryId)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const deleted = await RevisionCategory.findOneAndDelete({ _id: categoryId, userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    await Promise.all([
      RevisionTopic.deleteMany({ userId, categoryId }),
      RevisionSession.deleteMany({ userId, categoryId }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Category and its topics deleted.',
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete category.',
    });
  }
};

// ── POST /api/learning/topics ────────────────────────────────────────────────
const createTopic = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      categoryId,
      parentTopicId = null,
      title,
      description = '',
      notes = '',
      status = 'Not Started',
      confidence = 1,
      resources = [],
      nextRevisionAt = null,
      reminderIntervalDays = null,
    } = req.body || {};

    if (!isValidObjectId(categoryId)) {
      return res.status(400).json({ success: false, message: 'Valid categoryId is required.' });
    }

    const category = await RevisionCategory.findOne({ _id: categoryId, userId }).lean();
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    let validParentId = null;
    if (parentTopicId) {
      if (!isValidObjectId(parentTopicId)) {
        return res.status(400).json({ success: false, message: 'Invalid parentTopicId.' });
      }
      const parentTopic = await RevisionTopic.findOne({
        _id: parentTopicId,
        userId,
        categoryId,
      }).lean();
      if (!parentTopic) {
        return res.status(404).json({
          success: false,
          message: 'Parent topic not found in this category.',
        });
      }
      validParentId = parentTopic._id;
    }

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle || cleanTitle.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Topic title is required (max 200 characters).',
      });
    }

    if (!TOPIC_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid topic status.' });
    }

    const numericConfidence = Number(confidence);
    if (!Number.isInteger(numericConfidence) || numericConfidence < 1 || numericConfidence > 5) {
      return res.status(400).json({
        success: false,
        message: 'Confidence must be an integer between 1 and 5.',
      });
    }

    let cleanedResources = [];
    try {
      cleanedResources = sanitizeResources(resources) || [];
    } catch (resourceError) {
      return res.status(400).json({ success: false, message: resourceError.message });
    }

    let parsedNextRevision = null;
    if (nextRevisionAt) {
      parsedNextRevision = new Date(nextRevisionAt);
      if (Number.isNaN(parsedNextRevision.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid nextRevisionAt date.' });
      }
    }

    const siblingCount = await RevisionTopic.countDocuments({
      userId,
      categoryId,
      parentTopicId: validParentId,
    });

    const topic = await RevisionTopic.create({
      userId,
      categoryId,
      parentTopicId: validParentId,
      title: cleanTitle,
      description: String(description || '').trim().slice(0, 2000),
      notes: String(notes || '').slice(0, 12000),
      resources: cleanedResources,
      status,
      confidence: numericConfidence,
      order: Number.isInteger(req.body?.order) ? req.body.order : siblingCount,
      nextRevisionAt: parsedNextRevision,
      reminderIntervalDays:
        Number.isInteger(Number(reminderIntervalDays)) && Number(reminderIntervalDays) >= 1
          ? Math.min(365, Number(reminderIntervalDays))
          : null,
    });

    return res.status(201).json({
      success: true,
      data: topic,
    });
  } catch (error) {
    console.error('Error creating topic:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create topic.',
    });
  }
};

// ── GET /api/learning/topics/:topicId ────────────────────────────────────────
const getTopicDetail = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.params;

    if (!isValidObjectId(topicId)) {
      return res.status(400).json({ success: false, message: 'Invalid topic ID.' });
    }

    const topic = await RevisionTopic.findOne({ _id: topicId, userId }).lean();
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const [category, parentTopic, children, sessions] = await Promise.all([
      RevisionCategory.findOne({ _id: topic.categoryId, userId }).select('name description').lean(),
      topic.parentTopicId
        ? RevisionTopic.findOne({ _id: topic.parentTopicId, userId }).select('title').lean()
        : Promise.resolve(null),
      RevisionTopic.find({ userId, parentTopicId: topic._id }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionSession.find({ userId, topicId: topic._id }).sort({ revisedAt: -1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        topic,
        category,
        parentTopic,
        children,
        sessions,
      },
    });
  } catch (error) {
    console.error('Error fetching topic detail:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch topic details.',
    });
  }
};

// ── PATCH /api/learning/topics/:topicId ──────────────────────────────────────
const updateTopic = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.params;

    if (!isValidObjectId(topicId)) {
      return res.status(400).json({ success: false, message: 'Invalid topic ID.' });
    }

    const topic = await RevisionTopic.findOne({ _id: topicId, userId });
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const {
      title,
      description,
      notes,
      status,
      confidence,
      resources,
      categoryId,
      parentTopicId,
      nextRevisionAt,
      lastRevisedAt,
      reminderIntervalDays,
    } = req.body || {};

    if (title !== undefined) {
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle || cleanTitle.length > 200) {
        return res.status(400).json({
          success: false,
          message: 'Topic title is required (max 200 characters).',
        });
      }
      topic.title = cleanTitle;
    }

    if (description !== undefined) {
      topic.description = String(description || '').trim().slice(0, 2000);
    }

    if (notes !== undefined) {
      topic.notes = String(notes || '').slice(0, 12000);
    }

    if (status !== undefined) {
      if (!TOPIC_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid topic status.' });
      }
      topic.status = status;
    }

    if (confidence !== undefined) {
      const num = Number(confidence);
      if (!Number.isInteger(num) || num < 1 || num > 5) {
        return res.status(400).json({
          success: false,
          message: 'Confidence must be an integer between 1 and 5.',
        });
      }
      topic.confidence = num;
    }

    if (resources !== undefined) {
      try {
        topic.resources = sanitizeResources(resources) || [];
      } catch (resourceError) {
        return res.status(400).json({ success: false, message: resourceError.message });
      }
    }

    if (categoryId !== undefined) {
      if (!isValidObjectId(categoryId)) {
        return res.status(400).json({ success: false, message: 'Invalid categoryId.' });
      }
      const targetCategory = await RevisionCategory.findOne({ _id: categoryId, userId }).lean();
      if (!targetCategory) {
        return res.status(404).json({ success: false, message: 'Target category not found.' });
      }
      topic.categoryId = targetCategory._id;
      // Clear parent if moved to a different category unless a valid parent in that category is supplied
      if (parentTopicId === undefined) {
        topic.parentTopicId = null;
      }
    }

    if (parentTopicId !== undefined) {
      if (parentTopicId === null || parentTopicId === '') {
        topic.parentTopicId = null;
      } else {
        if (!isValidObjectId(parentTopicId) || String(parentTopicId) === String(topic._id)) {
          return res.status(400).json({ success: false, message: 'Invalid parentTopicId.' });
        }
        const parent = await RevisionTopic.findOne({
          _id: parentTopicId,
          userId,
          categoryId: topic.categoryId,
        }).lean();
        if (!parent) {
          return res.status(404).json({ success: false, message: 'Parent topic not found.' });
        }
        topic.parentTopicId = parent._id;
      }
    }

    if (nextRevisionAt !== undefined) {
      if (!nextRevisionAt) {
        topic.nextRevisionAt = null;
      } else {
        const parsed = new Date(nextRevisionAt);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid nextRevisionAt date.' });
        }
        topic.nextRevisionAt = parsed;
      }
    }

    if (lastRevisedAt !== undefined) {
      if (!lastRevisedAt) {
        topic.lastRevisedAt = null;
      } else {
        const parsed = new Date(lastRevisedAt);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid lastRevisedAt date.' });
        }
        topic.lastRevisedAt = parsed;
      }
    }

    if (reminderIntervalDays !== undefined) {
      if (reminderIntervalDays === null || reminderIntervalDays === '') {
        topic.reminderIntervalDays = null;
      } else {
        const days = Number(reminderIntervalDays);
        if (!Number.isInteger(days) || days < 1 || days > 365) {
          return res.status(400).json({
            success: false,
            message: 'Reminder interval must be between 1 and 365 days.',
          });
        }
        topic.reminderIntervalDays = days;
      }
    }

    await topic.save();

    return res.status(200).json({
      success: true,
      data: topic,
    });
  } catch (error) {
    console.error('Error updating topic:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update topic.',
    });
  }
};

// ── PUT /api/learning/topics/reorder ─────────────────────────────────────────
const reorderTopics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderedIds } = req.body || {};

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'orderedIds must be a non-empty array of topic IDs.',
      });
    }

    if (orderedIds.some((id) => !isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: 'One or more topic IDs are invalid.',
      });
    }

    const ops = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: new mongoose.Types.ObjectId(id), userId: new mongoose.Types.ObjectId(userId) },
        update: { $set: { order: index } },
      },
    }));

    await RevisionTopic.bulkWrite(ops);

    return res.status(200).json({
      success: true,
      message: 'Topics reordered.',
    });
  } catch (error) {
    console.error('Error reordering topics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reorder topics.',
    });
  }
};

// ── DELETE /api/learning/topics/:topicId ─────────────────────────────────────
const deleteTopic = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.params;

    if (!isValidObjectId(topicId)) {
      return res.status(400).json({ success: false, message: 'Invalid topic ID.' });
    }

    const rootTopic = await RevisionTopic.findOne({ _id: topicId, userId }).lean();
    if (!rootTopic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    // Collect full subtree so nested subtopics are not orphaned
    const allUserTopics = await RevisionTopic.find({ userId, categoryId: rootTopic.categoryId })
      .select('_id parentTopicId')
      .lean();

    const toDelete = new Set([String(rootTopic._id)]);
    let added = true;
    while (added) {
      added = false;
      for (const candidate of allUserTopics) {
        if (
          candidate.parentTopicId &&
          toDelete.has(String(candidate.parentTopicId)) &&
          !toDelete.has(String(candidate._id))
        ) {
          toDelete.add(String(candidate._id));
          added = true;
        }
      }
    }

    const deleteIds = Array.from(toDelete).map((id) => new mongoose.Types.ObjectId(id));
    await Promise.all([
      RevisionTopic.deleteMany({ userId, _id: { $in: deleteIds } }),
      RevisionSession.deleteMany({ userId, topicId: { $in: deleteIds } }),
    ]);

    return res.status(200).json({
      success: true,
      message: `Deleted ${deleteIds.length} topic${deleteIds.length === 1 ? '' : 's'}.`,
      deletedIds: Array.from(toDelete),
    });
  } catch (error) {
    console.error('Error deleting topic:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete topic.',
    });
  }
};

module.exports = {
  getLibrary,
  seedLibrary,
  createCategory,
  updateCategory,
  reorderCategories,
  deleteCategory,
  createTopic,
  getTopicDetail,
  updateTopic,
  reorderTopics,
  deleteTopic,
};
