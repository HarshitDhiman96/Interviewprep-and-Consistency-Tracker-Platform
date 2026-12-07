// Enhanced log controller: handles DSA, Dev, and Other category logs
const log = require('../models/logs-model');
const Revision = require('../models/revision-model');
const updateStreak = require('../utils/streak-utils');

// ── Helpers ──────────────────────────────────────────────────────────────────

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const getNextReviewAt = (result, intervalDays, customDays) => {
  if (customDays > 0) return addDays(new Date(), customDays);
  if (result === 'solved_independently') return addDays(new Date(), 7);
  if (result === 'logic_understood') return addDays(new Date(), 3);
  if (result === 'needed_solution') return addDays(new Date(), 1);
  if (intervalDays > 0) return addDays(new Date(), intervalDays);
  return addDays(new Date(), 1);
};

const getDefaultInterval = (result) => {
  if (result === 'solved_independently') return 7;
  if (result === 'logic_understood') return 3;
  return 1;
};

const normalizeStr = (s) => s.trim().toLowerCase().replace(/\s+/g, '_');

// ── Ensure revision entry for DSA problems ────────────────────────────────────
const ensureRevision = async ({ userId, skill, problemName, leetcodeNumber, topic, difficulty, result, revisionDays, logId }) => {
  if (skill !== 'DSA' || !problemName) return null;

  const normalized = normalizeStr(leetcodeNumber ? `lc_${leetcodeNumber}` : problemName);
  const now = new Date();

  let revision = await Revision.findOne({ user: userId, skill: 'DSA', normalizedProblemName: normalized });

  if (!revision) {
    revision = new Revision({
      user: userId,
      skill: 'DSA',
      topic: topic || problemName,
      problemName,
      normalizedProblemName: normalized,
      leetcodeNumber: leetcodeNumber || '',
      difficulty: difficulty || '',
      firstAttemptAt: now,
      lastAttemptAt: now,
      attemptCount: 1,
      reviewCount: 0,
      currentInterval: revisionDays || getDefaultInterval(result),
      lastResult: result || '',
      status: result === 'solved_independently' ? 'active' : 'needs_revision',
      nextReviewAt: result === 'solved_independently' && !revisionDays
        ? addDays(now, 7)
        : getNextReviewAt(result, revisionDays || 1, revisionDays || 0),
    });
  } else {
    revision.lastAttemptAt = now;
    revision.attemptCount = (revision.attemptCount || 0) + 1;
    revision.lastResult = result || revision.lastResult;
    revision.difficulty = difficulty || revision.difficulty;
    revision.leetcodeNumber = leetcodeNumber || revision.leetcodeNumber;

    if (result === 'solved_independently' && !revisionDays) {
      revision.status = 'active';
      revision.currentInterval = getDefaultInterval(result);
      revision.nextReviewAt = addDays(now, 7);
    } else {
      revision.status = 'needs_revision';
      revision.currentInterval = revisionDays || getDefaultInterval(result);
      revision.nextReviewAt = getNextReviewAt(result, revision.currentInterval, revisionDays || 0);
    }
  }

  await revision.save();

  // Update the log with the revision reference
  if (logId) {
    await log.findByIdAndUpdate(logId, {
      revisionProblemId: revision._id,
      attemptNumber: revision.attemptCount,
    });
  }

  return revision;
};

// ── addlog ────────────────────────────────────────────────────────────────────
const addlog = async (req, res) => {
  try {
    const userId = req.user.id;
    if (!userId) {
      return res.status(400).json({ message: 'User not found, please login first.', success: false });
    }

    const {
      category = 'dsa',
      skill,
      timespent,
      mood,
      reflection,
      // DSA
      topic,
      leetcodeNumber,
      status,
      difficulty,
      result,
      revisionDays,
      problemName,
      // Dev
      projectName,
      devNotes,
      gitRepoLink,
      // Other
      otherTitle,
      otherNotes,
    } = req.body;

    const validCategories = ['dsa', 'dev', 'other'];
    const normalizedCategory = String(category).toLowerCase();
    const timeSpentHours = Number(timespent);
    const revisionInterval = revisionDays === undefined || revisionDays === null || revisionDays === ''
      ? 0
      : Number(revisionDays);
    if (!validCategories.includes(normalizedCategory)) {
      return res.status(400).json({ success: false, message: 'Choose a valid session category.' });
    }
    if (!Number.isFinite(timeSpentHours) || timeSpentHours <= 0) {
      return res.status(400).json({ success: false, message: 'Time spent must be greater than zero.' });
    }
    if (normalizedCategory === 'dsa' && !(problemName || topic)) {
      return res.status(400).json({ success: false, message: 'A DSA problem name is required.' });
    }
    if (leetcodeNumber && !/^\d{1,8}$/.test(String(leetcodeNumber))) {
      return res.status(400).json({ success: false, message: 'LeetCode number must contain digits only.' });
    }
    if (normalizedCategory === 'dsa' && result && !['solved_independently', 'logic_understood', 'needed_solution'].includes(result)) {
      return res.status(400).json({ success: false, message: 'Choose a valid DSA result.' });
    }
    if (!Number.isInteger(revisionInterval) || revisionInterval < 0 || revisionInterval > 90) {
      return res.status(400).json({ success: false, message: 'Revision interval must be zero or between 1 and 90 days.' });
    }
    if (normalizedCategory === 'dev' && (!projectName?.trim() || (!devNotes?.trim() && !gitRepoLink?.trim()))) {
      return res.status(400).json({ success: false, message: 'A project name and a work summary or Git repository link are required.' });
    }
    if (gitRepoLink?.trim()) {
      try {
        const repositoryUrl = new URL(gitRepoLink);
        if (!['http:', 'https:'].includes(repositoryUrl.protocol)) throw new Error('Unsupported protocol');
      } catch {
        return res.status(400).json({ success: false, message: 'Enter a valid HTTP or HTTPS repository link.' });
      }
    }
    if (normalizedCategory === 'other' && !otherTitle?.trim()) {
      return res.status(400).json({ success: false, message: 'A short description is required for this session.' });
    }

    const newlog = new log({
      user: userId,
      category: normalizedCategory,
      skill: skill || normalizedCategory.toUpperCase(),
      timespent: timeSpentHours,
      mood: mood || '',
      reflection: reflection || '',
      // DSA
      topic: topic || problemName || '',
      leetcodeNumber: leetcodeNumber || '',
      status: status || '',
      difficulty: difficulty || '',
      result: result || '',
      revisionDays: revisionInterval,
      problemName: problemName || topic || '',
      attemptedAt: new Date(),
      // Dev
      projectName: projectName || '',
      devNotes: devNotes || '',
      gitRepoLink: gitRepoLink || '',
      // Other
      otherTitle: otherTitle || '',
      otherNotes: otherNotes || '',
    });

    await newlog.save();
    await updateStreak(userId);

    // Auto-create revision entry for DSA
    let revision = null;
    if (normalizedCategory === 'dsa' && (problemName || topic) && (result || revisionInterval > 0)) {
      revision = await ensureRevision({
        userId,
        skill: 'DSA',
        problemName: problemName || topic,
        leetcodeNumber: leetcodeNumber || '',
        topic: topic || problemName,
        difficulty: difficulty || '',
        result: result || '',
        revisionDays: revisionInterval,
        logId: newlog._id,
      });
    }

    return res.status(201).json({
      message: 'Log added successfully',
      success: true,
      data: newlog,
      revision,
    });
  } catch (e) {
    console.error('addlog error:', e);
    res.status(400).json({ message: e.message, success: false });
  }
};

// ── dailylog ──────────────────────────────────────────────────────────────────
const dailylog = async (req, res) => {
  try {
    const date = new Date(req.body.date);
    const userID = req.user.id;
    const start = new Date(date.setHours(0, 0, 0, 0));
    const end = new Date(date.setHours(23, 59, 59, 999));
    const dailylogData = await log.find({ user: userID, createdAt: { $gte: start, $lte: end } });
    if (dailylogData.length === 0) {
      return res.status(400).json({ message: 'No log found', status: false });
    }
    res.status(200).json({ data: dailylogData });
  } catch (e) {
    res.status(400).json({ message: 'Error while fetching daily log' });
  }
};

// ── weeklog ───────────────────────────────────────────────────────────────────
const weeklog = async (req, res) => {
  try {
    const userID = req.user.id;
    const startDate = new Date(req.body.startDate);
    const endDate = new Date(req.body.endDate);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    const logs = await log.find({ user: userID, createdAt: { $gte: startDate, $lte: endDate } }).sort({ createdAt: -1 });
    if (logs.length === 0) {
      return res.status(404).json({ message: 'No logs found for this week' });
    }
    return res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching weekly logs' });
  }
};

// ── filterbyskills ────────────────────────────────────────────────────────────
const filterbyskills = async (req, res) => {
  try {
    const skillname = req.query.skill;
    const userID = req.user.id;
    if (!skillname) return res.status(400).json({ message: 'Skill is required' });
    const skilllog = await log.find({ skill: skillname, user: userID });
    if (skilllog.length === 0) return res.status(404).json({ message: 'Log not found' });
    return res.status(200).json({ success: true, data: skilllog });
  } catch (e) {
    return res.status(500).json({ message: 'Error while fetching logs based on skills' });
  }
};

// ── getalllogs ────────────────────────────────────────────────────────────────
const getalllogs = async (req, res) => {
  try {
    const userID = req.user.id;
    const allLogs = await log.find({ user: userID }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: allLogs });
  } catch (e) {
    return res.status(500).json({ message: 'Error fetching all logs', success: false });
  }
};

module.exports = { addlog, dailylog, weeklog, filterbyskills, getalllogs };
