const mongoose = require('mongoose');
const StudyTask = require('../models/study-task-model');
const StudyActivityLog = require('../models/study-activity-log-model');
const RevisionTopic = require('../models/revision-topic-model');
const RevisionCategory = require('../models/revision-category-model');
const User = require('../models/user-model');
const { seedRevisionLibraryForUser } = require('../utils/syllabus-seed');
const { computeLibrarySummary } = require('../utils/learning-summary');
const {
  DATE_REGEX,
  resolveLocalDate,
  getMondayToSundayWeekDates,
} = require('../utils/planner-utils');

const { TASK_PRIORITIES } = StudyTask;
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const sortTasks = (tasks) =>
  [...tasks].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'pending' ? -1 : 1;
    }
    const pa = PRIORITY_ORDER[a.priority] ?? 1;
    const pb = PRIORITY_ORDER[b.priority] ?? 1;
    if (pa !== pb) return pa - pb;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

const buildDailySummary = async (userId, localDate) => {
  const [tasks, activeLogs] = await Promise.all([
    StudyTask.find({ userId, scheduledDate: localDate })
      .populate('topicId', 'title status confidence categoryId')
      .populate('categoryId', 'name')
      .lean(),
    StudyActivityLog.find({
      userId,
      activityDate: localDate,
      activityType: { $in: ['task_completed', 'revision_session'] },
      isActive: true,
    }).lean(),
  ]);

  const sortedTasks = sortTasks(tasks);
  const totalTasks = sortedTasks.length;
  const completedTasks = sortedTasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const plannedMinutes = sortedTasks.reduce(
    (sum, t) => sum + (Number(t.estimatedDuration) || 0),
    0
  );
  const actualMinutes = activeLogs.reduce(
    (sum, entry) => sum + (Number(entry.duration) || 0),
    0
  );
  const completionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    date: localDate,
    totalTasks,
    completedTasks,
    pendingTasks,
    plannedMinutes,
    actualMinutes,
    completionPct,
    tasks: sortedTasks,
  };
};

const buildWeeklySummary = async (userId, localDate) => {
  const weekDays = getMondayToSundayWeekDates(localDate);
  const weekDateStrings = weekDays.map((d) => d.date);

  const [weekTasks, activeWeekLogs, allTopics, categories] = await Promise.all([
    StudyTask.find({ userId, scheduledDate: { $in: weekDateStrings } }).lean(),
    StudyActivityLog.find({
      userId,
      activityDate: { $in: weekDateStrings },
      activityType: { $in: ['task_completed', 'revision_session'] },
      isActive: true,
    }).lean(),
    RevisionTopic.find({ userId }).lean(),
    RevisionCategory.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
  ]);

  const tasksByDate = new Map();
  weekDateStrings.forEach((d) => tasksByDate.set(d, []));
  weekTasks.forEach((task) => {
    if (tasksByDate.has(task.scheduledDate)) {
      tasksByDate.get(task.scheduledDate).push(task);
    }
  });

  const logsByDate = new Map();
  weekDateStrings.forEach((d) => logsByDate.set(d, []));
  activeWeekLogs.forEach((entry) => {
    if (logsByDate.has(entry.activityDate)) {
      logsByDate.get(entry.activityDate).push(entry);
    }
  });

  const days = weekDays.map(({ date, dayLabel }) => {
    const dayTasks = tasksByDate.get(date) || [];
    const dayLogs = logsByDate.get(date) || [];
    const totalTasks = dayTasks.length;
    const completedTasks = dayTasks.filter((t) => t.status === 'completed').length;
    const plannedMinutes = dayTasks.reduce(
      (sum, t) => sum + (Number(t.estimatedDuration) || 0),
      0
    );
    const actualMinutes = dayLogs.reduce(
      (sum, entry) => sum + (Number(entry.duration) || 0),
      0
    );

    return {
      date,
      dayLabel,
      totalTasks,
      completedTasks,
      pendingTasks: totalTasks - completedTasks,
      plannedMinutes,
      actualMinutes,
      completionPct:
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    };
  });

  const weeklyTotalTasks = days.reduce((s, d) => s + d.totalTasks, 0);
  const weeklyCompletedTasks = days.reduce((s, d) => s + d.completedTasks, 0);
  const weeklyPlannedMinutes = days.reduce((s, d) => s + d.plannedMinutes, 0);
  const weeklyActualMinutes = days.reduce((s, d) => s + d.actualMinutes, 0);
  const weeklyCompletionPct =
    weeklyTotalTasks > 0
      ? Math.round((weeklyCompletedTasks / weeklyTotalTasks) * 100)
      : 0;

  const topicMap = new Map(allTopics.map((t) => [String(t._id), t]));
  const categoryMap = new Map(categories.map((c) => [String(c._id), c.name]));

  // Aggregate most revised topics from active weekly logs
  const topicActivityCounts = new Map();
  for (const entry of activeWeekLogs) {
    if (!entry.topicId) continue;
    const tid = String(entry.topicId);
    const current = topicActivityCounts.get(tid) || { sessions: 0, minutes: 0 };
    current.sessions += 1;
    current.minutes += Number(entry.duration) || 0;
    topicActivityCounts.set(tid, current);
  }

  const mostRevisedTopics = Array.from(topicActivityCounts.entries())
    .map(([tid, stats]) => {
      const topic = topicMap.get(tid);
      if (!topic) return null;
      return {
        topicId: tid,
        title: topic.title,
        categoryName: categoryMap.get(String(topic.categoryId)) || 'General',
        sessions: stats.sessions,
        minutes: stats.minutes,
        status: topic.status,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.sessions - a.sessions || b.minutes - a.minutes)
    .slice(0, 6);

  // Topics needing attention (exclude pure parent folders)
  const parentIds = new Set(
    allTopics.filter((t) => t.parentTopicId).map((t) => String(t.parentTopicId))
  );
  const now = new Date();
  const attentionTopics = allTopics
    .filter((t) => !parentIds.has(String(t._id)))
    .filter((t) => {
      if (t.status === 'Mastered') return false;
      const isOverdue = t.nextRevisionAt && new Date(t.nextRevisionAt) < now;
      const isNeedsRev = t.status === 'Needs Revision';
      const isLowConf = t.status !== 'Not Started' && (t.confidence || 1) <= 2;
      return isOverdue || isNeedsRev || isLowConf;
    })
    .sort((a, b) => (a.confidence || 1) - (b.confidence || 1))
    .slice(0, 6)
    .map((t) => ({
      topicId: t._id,
      title: t.title,
      categoryName: categoryMap.get(String(t.categoryId)) || 'General',
      status: t.status,
      confidence: t.confidence || 1,
      nextRevisionAt: t.nextRevisionAt,
    }));

  return {
    weekStart: weekDateStrings[0],
    weekEnd: weekDateStrings[6],
    days,
    weeklyTotalTasks,
    weeklyCompletedTasks,
    weeklyPlannedMinutes,
    weeklyActualMinutes,
    weeklyActualHours: Number((weeklyActualMinutes / 60).toFixed(1)),
    weeklyCompletionPct,
    mostRevisedTopics,
    attentionTopics,
  };
};

// ── GET /api/planner/tasks?date=YYYY-MM-DD ───────────────────────────────────
const getDailyTasks = async (req, res) => {
  try {
    const userId = req.user.id;
    const localDate = resolveLocalDate(req.query?.date);
    const summary = await buildDailySummary(userId, localDate);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error fetching daily tasks:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load daily tasks.',
    });
  }
};

// ── POST /api/planner/tasks ──────────────────────────────────────────────────
const createTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      title,
      topicId = null,
      description = '',
      priority = 'medium',
      estimatedDuration = 30,
      scheduledDate,
    } = req.body || {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle || cleanTitle.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Task title is required (max 200 characters).',
      });
    }

    if (!TASK_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: 'Priority must be low, medium, or high.',
      });
    }

    const estMins = Number(estimatedDuration);
    if (!Number.isInteger(estMins) || estMins < 1 || estMins > 720) {
      return res.status(400).json({
        success: false,
        message: 'Estimated duration must be between 1 and 720 minutes.',
      });
    }

    const resolvedDate = scheduledDate
      ? DATE_REGEX.test(String(scheduledDate).trim())
        ? String(scheduledDate).trim()
        : null
      : resolveLocalDate();

    if (!resolvedDate) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled date must use YYYY-MM-DD format.',
      });
    }

    let validTopicId = null;
    let validCategoryId = null;
    if (topicId) {
      if (!isValidObjectId(topicId)) {
        return res.status(400).json({ success: false, message: 'Invalid topicId.' });
      }
      const topic = await RevisionTopic.findOne({ _id: topicId, userId })
        .select('_id categoryId')
        .lean();
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Linked revision topic not found.',
        });
      }
      validTopicId = topic._id;
      validCategoryId = topic.categoryId;
    }

    const created = await StudyTask.create({
      userId,
      topicId: validTopicId,
      categoryId: validCategoryId,
      title: cleanTitle,
      description: String(description || '').trim().slice(0, 2000),
      priority,
      estimatedDuration: estMins,
      scheduledDate: resolvedDate,
    });

    const populated = await StudyTask.findById(created._id)
      .populate('topicId', 'title status confidence categoryId')
      .populate('categoryId', 'name')
      .lean();

    return res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    console.error('Error creating task:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create study task.',
    });
  }
};

// ── PATCH /api/planner/tasks/:taskId ─────────────────────────────────────────
const updateTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const { taskId } = req.params;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID.' });
    }

    const task = await StudyTask.findOne({ _id: taskId, userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const { title, topicId, description, priority, estimatedDuration, actualDuration, scheduledDate } =
      req.body || {};

    if (title !== undefined) {
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle || cleanTitle.length > 200) {
        return res.status(400).json({
          success: false,
          message: 'Task title is required (max 200 characters).',
        });
      }
      task.title = cleanTitle;
    }

    if (description !== undefined) {
      task.description = String(description || '').trim().slice(0, 2000);
    }

    if (priority !== undefined) {
      if (!TASK_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: 'Priority must be low, medium, or high.',
        });
      }
      task.priority = priority;
    }

    if (estimatedDuration !== undefined) {
      const est = Number(estimatedDuration);
      if (!Number.isInteger(est) || est < 1 || est > 720) {
        return res.status(400).json({
          success: false,
          message: 'Estimated duration must be between 1 and 720 minutes.',
        });
      }
      task.estimatedDuration = est;
    }

    if (actualDuration !== undefined) {
      const act = Number(actualDuration);
      if (!Number.isInteger(act) || act < 0 || act > 1440) {
        return res.status(400).json({
          success: false,
          message: 'Actual duration must be between 0 and 1440 minutes.',
        });
      }
      task.actualDuration = act;
      if (task.status === 'completed') {
        await StudyActivityLog.updateOne(
          { userId, taskId: task._id, activityType: 'task_completed', isActive: true },
          { $set: { duration: act } }
        );
      }
    }

    if (scheduledDate !== undefined) {
      if (!DATE_REGEX.test(String(scheduledDate).trim())) {
        return res.status(400).json({
          success: false,
          message: 'Scheduled date must use YYYY-MM-DD format.',
        });
      }
      task.scheduledDate = String(scheduledDate).trim();
    }

    if (topicId !== undefined) {
      if (!topicId) {
        task.topicId = null;
        task.categoryId = null;
      } else {
        if (!isValidObjectId(topicId)) {
          return res.status(400).json({ success: false, message: 'Invalid topicId.' });
        }
        const topic = await RevisionTopic.findOne({ _id: topicId, userId })
          .select('_id categoryId')
          .lean();
        if (!topic) {
          return res.status(404).json({
            success: false,
            message: 'Linked revision topic not found.',
          });
        }
        task.topicId = topic._id;
        task.categoryId = topic.categoryId;
      }
    }

    await task.save();

    const populated = await StudyTask.findById(task._id)
      .populate('topicId', 'title status confidence categoryId')
      .populate('categoryId', 'name')
      .lean();

    return res.status(200).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    console.error('Error updating task:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update task.',
    });
  }
};

// ── PATCH /api/planner/tasks/:taskId/toggle ──────────────────────────────────
const toggleTaskCompletion = async (req, res) => {
  try {
    const userId = req.user.id;
    const { taskId } = req.params;
    const { completed, actualDuration, localDate } = req.body || {};

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID.' });
    }

    const task = await StudyTask.findOne({ _id: taskId, userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const targetCompleted =
      typeof completed === 'boolean' ? completed : task.status !== 'completed';
    const activityDate = resolveLocalDate(localDate || task.scheduledDate);
    const now = new Date();
    let updatedTopic = null;

    if (targetCompleted) {
      const providedMinutes =
        actualDuration !== undefined && actualDuration !== null && actualDuration !== ''
          ? Number(actualDuration)
          : null;

      if (
        providedMinutes !== null &&
        (!Number.isInteger(providedMinutes) || providedMinutes < 1 || providedMinutes > 1440)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Actual duration must be between 1 and 1440 minutes.',
        });
      }

      const loggedMinutes =
        providedMinutes ??
        (task.actualDuration > 0 ? task.actualDuration : task.estimatedDuration);

      const existingActiveLog = await StudyActivityLog.findOne({
        userId,
        taskId: task._id,
        activityType: 'task_completed',
        isActive: true,
      });

      if (!existingActiveLog) {
        await StudyActivityLog.create({
          userId,
          taskId: task._id,
          topicId: task.topicId || null,
          categoryId: task.categoryId || null,
          activityType: 'task_completed',
          duration: loggedMinutes,
          estimatedDuration: task.estimatedDuration,
          activityDate,
          status: 'completed',
          isActive: true,
          metadata: { taskTitle: task.title },
        });

        if (task.topicId) {
          const topic = await RevisionTopic.findOne({ _id: task.topicId, userId });
          if (topic) {
            topic.revisionCount = (topic.revisionCount || 0) + 1;
            topic.totalTimeSpentMinutes =
              (topic.totalTimeSpentMinutes || 0) + loggedMinutes;
            topic.lastRevisedAt = now;
            // Never auto-set status to Mastered on task completion
            if (topic.status === 'Not Started') {
              topic.status = 'In Progress';
            }
            await topic.save();
            updatedTopic = topic;
          }
        }
      } else if (providedMinutes !== null && existingActiveLog.duration !== loggedMinutes) {
        const delta = loggedMinutes - existingActiveLog.duration;
        existingActiveLog.duration = loggedMinutes;
        await existingActiveLog.save();

        if (task.topicId && delta !== 0) {
          const topic = await RevisionTopic.findOne({ _id: task.topicId, userId });
          if (topic) {
            topic.totalTimeSpentMinutes = Math.max(
              0,
              (topic.totalTimeSpentMinutes || 0) + delta
            );
            await topic.save();
            updatedTopic = topic;
          }
        }
      }

      task.status = 'completed';
      task.completedAt = task.completedAt || now;
      task.completedLocalDate = activityDate;
      task.actualDuration = loggedMinutes;
      await task.save();
    } else {
      // Reopen completed task: deactivate active completion log and reverse topic counters safely
      const activeLogs = await StudyActivityLog.find({
        userId,
        taskId: task._id,
        activityType: 'task_completed',
        isActive: true,
      });

      if (activeLogs.length > 0) {
        const reversedMinutes = activeLogs.reduce(
          (sum, entry) => sum + (Number(entry.duration) || 0),
          0
        );

        await StudyActivityLog.updateMany(
          {
            userId,
            taskId: task._id,
            activityType: 'task_completed',
            isActive: true,
          },
          {
            $set: {
              isActive: false,
              status: 'reopened',
              reopenedAt: now,
            },
          }
        );

        await StudyActivityLog.create({
          userId,
          taskId: task._id,
          topicId: task.topicId || null,
          categoryId: task.categoryId || null,
          activityType: 'task_reopened',
          duration: 0,
          estimatedDuration: task.estimatedDuration,
          activityDate,
          status: 'reopened',
          isActive: false,
          metadata: { taskTitle: task.title, reversedMinutes },
        });

        if (task.topicId) {
          const topic = await RevisionTopic.findOne({ _id: task.topicId, userId });
          if (topic) {
            topic.revisionCount = Math.max(
              0,
              (topic.revisionCount || 0) - activeLogs.length
            );
            topic.totalTimeSpentMinutes = Math.max(
              0,
              (topic.totalTimeSpentMinutes || 0) - reversedMinutes
            );
            await topic.save();
            updatedTopic = topic;
          }
        }
      }

      task.status = 'pending';
      task.completedAt = null;
      task.completedLocalDate = null;
      await task.save();
    }

    const populatedTask = await StudyTask.findById(task._id)
      .populate('topicId', 'title status confidence categoryId')
      .populate('categoryId', 'name')
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        task: populatedTask,
        updatedTopic,
      },
    });
  } catch (error) {
    console.error('Error toggling task completion:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update task status.',
    });
  }
};

// ── DELETE /api/planner/tasks/:taskId ────────────────────────────────────────
const deleteTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const { taskId } = req.params;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID.' });
    }

    const task = await StudyTask.findOneAndDelete({ _id: taskId, userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    // If the task had active completion logs, deactivate them and adjust topic counters
    const activeLogs = await StudyActivityLog.find({
      userId,
      taskId: task._id,
      activityType: 'task_completed',
      isActive: true,
    });

    if (activeLogs.length > 0) {
      const reversedMinutes = activeLogs.reduce(
        (sum, entry) => sum + (Number(entry.duration) || 0),
        0
      );
      await StudyActivityLog.updateMany(
        { userId, taskId: task._id, activityType: 'task_completed', isActive: true },
        { $set: { isActive: false, status: 'reopened', reopenedAt: new Date() } }
      );
      if (task.topicId) {
        const topic = await RevisionTopic.findOne({ _id: task.topicId, userId });
        if (topic) {
          topic.revisionCount = Math.max(0, (topic.revisionCount || 0) - activeLogs.length);
          topic.totalTimeSpentMinutes = Math.max(
            0,
            (topic.totalTimeSpentMinutes || 0) - reversedMinutes
          );
          await topic.save();
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Task deleted.',
    });
  } catch (error) {
    console.error('Error deleting task:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete task.',
    });
  }
};

// ── GET /api/planner/weekly?date=YYYY-MM-DD ──────────────────────────────────
const getWeeklyProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const localDate = resolveLocalDate(req.query?.date);
    const weekly = await buildWeeklySummary(userId, localDate);

    return res.status(200).json({
      success: true,
      data: weekly,
    });
  } catch (error) {
    console.error('Error fetching weekly progress:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load weekly progress.',
    });
  }
};

// ── GET /api/planner/dashboard-summary?date=YYYY-MM-DD ───────────────────────
const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const localDate = resolveLocalDate(req.query?.date);

    const user = await User.findById(userId).select('revisionLibrarySeeded').lean();
    if (user && !user.revisionLibrarySeeded) {
      await seedRevisionLibraryForUser(userId, { forceMissing: false });
    }

    const [daily, weekly, categories, topics] = await Promise.all([
      buildDailySummary(userId, localDate),
      buildWeeklySummary(userId, localDate),
      RevisionCategory.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
      RevisionTopic.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    const { overall, categoryBreakdown } = computeLibrarySummary(categories, topics);

    return res.status(200).json({
      success: true,
      data: {
        daily,
        weekly,
        revisionOverview: {
          overall,
          categoryBreakdown,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching planner dashboard summary:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load planner dashboard summary.',
    });
  }
};

module.exports = {
  getDailyTasks,
  createTask,
  updateTask,
  toggleTaskCompletion,
  deleteTask,
  getWeeklyProgress,
  getDashboardSummary,
};
