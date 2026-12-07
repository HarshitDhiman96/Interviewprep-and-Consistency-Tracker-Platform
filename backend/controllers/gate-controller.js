// GATE prep controller: manage subjects, syllabus coverage, and practice sessions
const GateSubject = require('../models/gate-model');
const GateProfile = require('../models/gate-profile-model');
const mongoose = require('mongoose');

const getGateProfile = async (req, res) => {
  try {
    const profile = await GateProfile.findOne({ user: req.user.id });
    return res.status(200).json({
      success: true,
      data: profile || {
        examYear: new Date().getFullYear() + 1,
        examDate: null,
        applicationDeadline: null,
        applicationStatus: 'not_started',
      },
    });
  } catch (e) {
    console.error('Failed to fetch GATE profile:', e);
    return res.status(500).json({ success: false, message: 'Failed to fetch GATE exam details.' });
  }
};

const saveGateProfile = async (req, res) => {
  try {
    const { examYear, examDate, applicationDeadline, applicationStatus } = req.body;
    const year = Number(examYear);
    const allowedStatuses = ['not_started', 'in_progress', 'submitted'];
    const parseOptionalDate = (value) => {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? undefined : date;
    };
    const parsedExamDate = parseOptionalDate(examDate);
    const parsedDeadline = parseOptionalDate(applicationDeadline);

    if (!Number.isInteger(year) || year < 2020 || year > 2200) {
      return res.status(400).json({ success: false, message: 'Enter a valid GATE exam year.' });
    }
    if (!allowedStatuses.includes(applicationStatus)) {
      return res.status(400).json({ success: false, message: 'Choose a valid application status.' });
    }
    if (parsedExamDate === undefined || parsedDeadline === undefined) {
      return res.status(400).json({ success: false, message: 'Enter valid application and exam dates.' });
    }
    if (parsedExamDate && parsedDeadline && parsedDeadline > parsedExamDate) {
      return res.status(400).json({ success: false, message: 'Application deadline cannot be after the exam date.' });
    }

    const profile = await GateProfile.findOneAndUpdate(
      { user: req.user.id },
      {
        $set: {
          examYear: year,
          examDate: parsedExamDate,
          applicationDeadline: parsedDeadline,
          applicationStatus,
        },
        $setOnInsert: { user: req.user.id },
      },
      { new: true, upsert: true, runValidators: true },
    );

    return res.status(200).json({ success: true, data: profile });
  } catch (e) {
    console.error('Failed to save GATE profile:', e);
    return res.status(500).json({ success: false, message: 'Failed to save GATE exam details.' });
  }
};

// ── Get all GATE subjects for user ───────────────────────────────────────────
const getGateSubjects = async (req, res) => {
  try {
    const userId = req.user.id;
    const subjects = await GateSubject.find({ user: userId }).sort({ subject: 1 });
    return res.status(200).json({ success: true, data: subjects });
  } catch (e) {
    console.error('Failed to fetch GATE subjects:', e);
    return res.status(500).json({ success: false, message: 'Failed to fetch GATE subjects.' });
  }
};

// ── Add or upsert a GATE subject ─────────────────────────────────────────────
const addGateSubject = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subject, section, syllabusTopics, targetDate, notes } = req.body;

    if (typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ success: false, message: 'Subject name is required.' });
    }
    if (syllabusTopics !== undefined && !Array.isArray(syllabusTopics)) {
      return res.status(400).json({ success: false, message: 'Syllabus topics must be a list.' });
    }

    const topicNames = (syllabusTopics || [])
      .filter((name) => typeof name === 'string')
      .map((name) => name.trim())
      .filter(Boolean);
    const topics = [...new Map(topicNames.map((name) => [name.toLowerCase(), name])).values()];
    if (topics.length > 200 || topics.some((name) => name.length > 120)) {
      return res.status(400).json({ success: false, message: 'Use up to 200 syllabus topics, each 120 characters or fewer.' });
    }
    const parsedTargetDate = targetDate ? new Date(targetDate) : null;
    if (targetDate && Number.isNaN(parsedTargetDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Target date is invalid.' });
    }

    let gateSubject = await GateSubject.findOne({ user: userId, subject: subject.trim() });

    if (!gateSubject) {
      gateSubject = await GateSubject.create({
        user: userId,
        subject: subject.trim(),
        section: section || 'Computer Science',
        syllabusTopics: topics.map((name) => ({ name, covered: false })),
        targetDate: parsedTargetDate,
        notes: notes || '',
      });
    } else {
      // Merge new syllabus topics (don't duplicate)
      if (Array.isArray(syllabusTopics)) {
        const existingNames = gateSubject.syllabusTopics.map((t) => t.name.toLowerCase());
        const newTopics = topics
          .filter((name) => !existingNames.includes(name.toLowerCase()))
          .map((name) => ({ name, covered: false }));
        gateSubject.syllabusTopics.push(...newTopics);
      }
      if (notes !== undefined) gateSubject.notes = notes;
      if (targetDate !== undefined) gateSubject.targetDate = parsedTargetDate;
      if (section !== undefined) gateSubject.section = section;
      await gateSubject.save();
    }

    return res.status(201).json({ success: true, data: gateSubject });
  } catch (e) {
    console.error('Failed to add GATE subject:', e);
    const message = e.code === 11000 ? 'This subject already exists.' : 'Failed to add GATE subject.';
    return res.status(e.code === 11000 ? 409 : 500).json({ success: false, message });
  }
};

// ── Toggle syllabus topic coverage ───────────────────────────────────────────
const toggleTopicCoverage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subjectId, topicName } = req.body;
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, message: 'Subject ID is invalid.' });
    }

    const gateSubject = await GateSubject.findOne({ _id: subjectId, user: userId });
    if (!gateSubject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const topic = gateSubject.syllabusTopics.find((t) => t.name === topicName);
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found.' });
    }

    topic.covered = !topic.covered;
    topic.coveredAt = topic.covered ? new Date() : undefined;
    await gateSubject.save();

    return res.status(200).json({ success: true, data: gateSubject });
  } catch (e) {
    console.error('Failed to update GATE syllabus coverage:', e);
    return res.status(500).json({ success: false, message: 'Failed to toggle topic.' });
  }
};

// ── Log a practice session for a GATE subject ─────────────────────────────────
const logGatePractice = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subjectId, timeSpentMinutes, questionsAttempted = 0, questionsSolved = 0, notes = '' } = req.body;
    const minutes = Number(timeSpentMinutes);
    const attempted = Number(questionsAttempted);
    const solved = Number(questionsSolved);

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      return res.status(400).json({ success: false, message: 'Practice time must be between 1 and 1440 minutes.' });
    }
    if (!Number.isInteger(attempted) || attempted < 0 || !Number.isInteger(solved) || solved < 0 || solved > attempted) {
      return res.status(400).json({ success: false, message: 'Enter valid attempted and solved question counts.' });
    }
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, message: 'Subject ID is invalid.' });
    }

    const gateSubject = await GateSubject.findOne({ _id: subjectId, user: userId });
    if (!gateSubject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    gateSubject.practiceCount += 1;
    gateSubject.practiceTime += minutes;
    gateSubject.practiceQuestions += attempted;
    gateSubject.practiceSolved += solved;
    gateSubject.lastPracticedAt = new Date();
    gateSubject.practiceSessions.push({
      practicedAt: new Date(),
      timeSpentMinutes: minutes,
      questionsAttempted: attempted,
      questionsSolved: solved,
      notes: String(notes).trim(),
    });
    if (gateSubject.practiceSessions.length > 100) {
      gateSubject.practiceSessions.splice(0, gateSubject.practiceSessions.length - 100);
    }

    await gateSubject.save();

    return res.status(200).json({ success: true, data: gateSubject });
  } catch (e) {
    console.error('Failed to log GATE practice:', e);
    return res.status(500).json({ success: false, message: 'Failed to log practice.' });
  }
};

// ── Delete a GATE subject ─────────────────────────────────────────────────────
const deleteGateSubject = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subjectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, message: 'Subject ID is invalid.' });
    }
    const deleted = await GateSubject.findOneAndDelete({ _id: subjectId, user: userId });
    if (!deleted) return res.status(404).json({ success: false, message: 'Subject not found.' });
    return res.status(200).json({ success: true, message: 'Subject deleted.' });
  } catch (e) {
    console.error('Failed to delete GATE subject:', e);
    return res.status(500).json({ success: false, message: 'Failed to delete subject.' });
  }
};

module.exports = {
  getGateProfile,
  saveGateProfile,
  getGateSubjects,
  addGateSubject,
  toggleTopicCoverage,
  logGatePractice,
  deleteGateSubject,
};
