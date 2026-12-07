const mongoose = require('mongoose');
const RevisionSession = require('../models/revision-session-model');
const RevisionTopic = require('../models/revision-topic-model');
const RevisionCategory = require('../models/revision-category-model');
const StudyActivityLog = require('../models/study-activity-log-model');
const { computeLibrarySummary } = require('../utils/learning-summary');
const { resolveLocalDate } = require('../utils/planner-utils');

const { TOPIC_STATUSES } = RevisionTopic;
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// ── GET /api/learning/topics/:topicId/sessions ───────────────────────────────
const getTopicSessions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.params;

    if (!isValidObjectId(topicId)) {
      return res.status(400).json({ success: false, message: 'Invalid topic ID.' });
    }

    const topic = await RevisionTopic.findOne({ _id: topicId, userId }).select('_id').lean();
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const sessions = await RevisionSession.find({ userId, topicId })
      .sort({ revisedAt: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    console.error('Error fetching revision sessions:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load revision history.',
    });
  }
};

// ── POST /api/learning/topics/:topicId/sessions ──────────────────────────────
const createTopicSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.params;
    const {
      duration,
      confidenceBefore,
      confidenceAfter,
      notes = '',
      completed = true,
      reminderDays = null,
      revisedAt,
      localDate,
      status,
    } = req.body || {};

    if (!isValidObjectId(topicId)) {
      return res.status(400).json({ success: false, message: 'Invalid topic ID.' });
    }

    const topic = await RevisionTopic.findOne({ _id: topicId, userId });
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    const mins = Number(duration);
    if (!Number.isInteger(mins) || mins < 1 || mins > 1440) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be a whole number between 1 and 1440 minutes.',
      });
    }

    const confBefore = Number(confidenceBefore ?? topic.confidence ?? 1);
    const confAfter = Number(confidenceAfter ?? confBefore);
    if (
      !Number.isInteger(confBefore) ||
      confBefore < 1 ||
      confBefore > 5 ||
      !Number.isInteger(confAfter) ||
      confAfter < 1 ||
      confAfter > 5
    ) {
      return res.status(400).json({
        success: false,
        message: 'Confidence before and after must be integers between 1 and 5.',
      });
    }

    if (status !== undefined && !TOPIC_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid topic status.' });
    }

    let parsedReminderDays = null;
    if (reminderDays !== null && reminderDays !== undefined && reminderDays !== '') {
      parsedReminderDays = Number(reminderDays);
      if (
        !Number.isInteger(parsedReminderDays) ||
        parsedReminderDays < 1 ||
        parsedReminderDays > 365
      ) {
        return res.status(400).json({
          success: false,
          message: 'Reminder interval must be between 1 and 365 days.',
        });
      }
    }

    const sessionDate = revisedAt ? new Date(revisedAt) : new Date();
    if (Number.isNaN(sessionDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid revision date.' });
    }

    const resolvedDateStr = resolveLocalDate(localDate);
    const isCompleted = Boolean(completed);

    const session = await RevisionSession.create({
      userId,
      topicId: topic._id,
      categoryId: topic.categoryId,
      duration: mins,
      confidenceBefore: confBefore,
      confidenceAfter: confAfter,
      notes: String(notes || '').trim().slice(0, 4000),
      completed: isCompleted,
      reminderDays: parsedReminderDays,
      localDate: resolvedDateStr,
      revisedAt: sessionDate,
    });

    if (isCompleted) {
      topic.revisionCount = (topic.revisionCount || 0) + 1;
      topic.totalTimeSpentMinutes = (topic.totalTimeSpentMinutes || 0) + mins;
      topic.lastRevisedAt = sessionDate;
      topic.confidence = confAfter;

      if (status !== undefined) {
        topic.status = status;
      } else if (topic.status === 'Not Started') {
        topic.status = 'In Progress';
      }

      const effectiveReminder = parsedReminderDays ?? topic.reminderIntervalDays ?? null;
      if (parsedReminderDays !== null) {
        topic.reminderIntervalDays = parsedReminderDays;
      }
      if (effectiveReminder) {
        const nextDate = new Date(sessionDate);
        nextDate.setDate(nextDate.getDate() + effectiveReminder);
        topic.nextRevisionAt = nextDate;
      }

      await topic.save();

      await StudyActivityLog.create({
        userId,
        taskId: null,
        topicId: topic._id,
        categoryId: topic.categoryId,
        activityType: 'revision_session',
        duration: mins,
        estimatedDuration: mins,
        activityDate: resolvedDateStr,
        status: 'completed',
        isActive: true,
        metadata: {
          sessionId: session._id,
          topicTitle: topic.title,
          confidenceBefore: confBefore,
          confidenceAfter: confAfter,
        },
      });
    }

    return res.status(201).json({
      success: true,
      data: {
        session,
        topic,
      },
    });
  } catch (error) {
    console.error('Error creating revision session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record revision session.',
    });
  }
};

// ── DELETE /api/learning/sessions/:sessionId ─────────────────────────────────
const deleteSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { sessionId } = req.params;

    if (!isValidObjectId(sessionId)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID.' });
    }

    const session = await RevisionSession.findOneAndDelete({ _id: sessionId, userId });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Revision session not found.' });
    }

    let updatedTopic = null;
    if (session.completed) {
      await StudyActivityLog.updateMany(
        {
          userId,
          activityType: 'revision_session',
          'metadata.sessionId': session._id,
          isActive: true,
        },
        { $set: { isActive: false, status: 'reopened', reopenedAt: new Date() } }
      );

      const topic = await RevisionTopic.findOne({ _id: session.topicId, userId });
      if (topic) {
        topic.revisionCount = Math.max(0, (topic.revisionCount || 0) - 1);
        topic.totalTimeSpentMinutes = Math.max(
          0,
          (topic.totalTimeSpentMinutes || 0) - (Number(session.duration) || 0)
        );
        const latestRemaining = await RevisionSession.findOne({
          userId,
          topicId: topic._id,
          completed: true,
        })
          .sort({ revisedAt: -1 })
          .lean();
        topic.lastRevisedAt = latestRemaining ? latestRemaining.revisedAt : null;
        await topic.save();
        updatedTopic = topic;
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Revision session removed.',
      data: { updatedTopic },
    });
  } catch (error) {
    console.error('Error deleting revision session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete revision session.',
    });
  }
};

// ── GET /api/learning/analytics ──────────────────────────────────────────────
const getLearningAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const staleThresholdDays = Math.max(
      1,
      Math.min(180, Number(req.query?.staleDays) || 10)
    );

    const [categories, topics, recentSessions] = await Promise.all([
      RevisionCategory.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionTopic.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionSession.find({ userId })
        .sort({ revisedAt: -1 })
        .limit(12)
        .populate('topicId', 'title status confidence')
        .populate('categoryId', 'name')
        .lean(),
    ]);

    const { overall, categoryBreakdown, leafTopics } = computeLibrarySummary(
      categories,
      topics
    );

    const categoryNameMap = new Map(categories.map((c) => [String(c._id), c.name]));
    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;

    // Enrich category analytics with avg confidence & revision counts
    const categoryAnalytics = categoryBreakdown.map((catStat) => {
      const catLeafs = leafTopics.filter(
        (t) => String(t.categoryId) === String(catStat.categoryId)
      );
      const totalConfidence = catLeafs.reduce((s, t) => s + (Number(t.confidence) || 1), 0);
      const totalRevisions = catLeafs.reduce((s, t) => s + (Number(t.revisionCount) || 0), 0);
      const avgConfidence =
        catLeafs.length > 0 ? Number((totalConfidence / catLeafs.length).toFixed(1)) : 0;

      return {
        ...catStat,
        avgConfidence,
        totalRevisions,
      };
    });

    // Stale / long-unrevised topics (exclude Mastered & pure Not Started unless overdue)
    const staleTopics = leafTopics
      .filter((t) => t.status !== 'Mastered')
      .filter((t) => {
        if (t.lastRevisedAt) {
          const daysSince = Math.floor(
            (now.getTime() - new Date(t.lastRevisedAt).getTime()) / msPerDay
          );
          return daysSince >= staleThresholdDays;
        }
        return t.status !== 'Not Started';
      })
      .map((t) => {
        const daysSinceRevised = t.lastRevisedAt
          ? Math.floor((now.getTime() - new Date(t.lastRevisedAt).getTime()) / msPerDay)
          : null;
        return {
          topicId: t._id,
          title: t.title,
          categoryName: categoryNameMap.get(String(t.categoryId)) || 'General',
          status: t.status,
          confidence: t.confidence || 1,
          lastRevisedAt: t.lastRevisedAt,
          daysSinceRevised,
        };
      })
      .sort((a, b) => {
        if (a.daysSinceRevised === null && b.daysSinceRevised === null) return 0;
        if (a.daysSinceRevised === null) return 1;
        if (b.daysSinceRevised === null) return -1;
        return b.daysSinceRevised - a.daysSinceRevised;
      })
      .slice(0, 12);

    // Upcoming & overdue scheduled revisions
    const upcomingRevisions = leafTopics
      .filter((t) => t.nextRevisionAt && t.status !== 'Mastered')
      .map((t) => {
        const diffDays = Math.ceil(
          (new Date(t.nextRevisionAt).getTime() - now.getTime()) / msPerDay
        );
        return {
          topicId: t._id,
          title: t.title,
          categoryName: categoryNameMap.get(String(t.categoryId)) || 'General',
          status: t.status,
          confidence: t.confidence || 1,
          nextRevisionAt: t.nextRevisionAt,
          daysUntil: diffDays,
          reminderIntervalDays: t.reminderIntervalDays || null,
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 15);

    return res.status(200).json({
      success: true,
      data: {
        overall,
        categoryAnalytics,
        staleTopics,
        upcomingRevisions,
        recentSessions,
      },
    });
  } catch (error) {
    console.error('Error fetching learning analytics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load revision analytics.',
    });
  }
};

module.exports = {
  getTopicSessions,
  createTopicSession,
  deleteSession,
  getLearningAnalytics,
};
