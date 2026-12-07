import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  GraduationCap,
  Layers,
  Plus,
  Target,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import {
  addGateSubject,
  deleteGateSubject,
  fetchGateProfile,
  fetchGateSubjects,
  logGatePractice,
  saveGateProfile,
  toggleGateTopic,
} from '../services/gateService';

// ── GATE Syllabus predefined topics ──────────────────────────────────────────

const GATE_SECTIONS = {
  'Engineering Mathematics': [
    'Discrete Mathematics', 'Linear Algebra', 'Calculus', 'Probability & Statistics',
  ],
  'General Aptitude': [
    'Verbal Ability', 'Numerical Ability',
  ],
  'Computer Science': [
    'Digital Logic', 'Computer Organization & Architecture', 'Programming & DS',
    'Algorithms', 'Theory of Computation', 'Compiler Design',
    'Operating Systems', 'Databases', 'Computer Networks',
  ],
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtMinutes = (mins) => {
  if (!mins) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

const getProgressPct = (topics) => {
  if (!topics || topics.length === 0) return 0;
  const done = topics.filter((t) => t.covered).length;
  return Math.round((done / topics.length) * 100);
};

const toDateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';

// ── Add Subject Modal ─────────────────────────────────────────────────────────

function AddSubjectModal({ onClose, onAdd }) {
  const [subject, setSubject] = useState('');
  const [section, setSection] = useState('Computer Science');
  const [topicsText, setTopicsText] = useState(GATE_SECTIONS['Computer Science'].join('\n'));
  const [targetDate, setTargetDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSectionSelect = (sec) => {
    setSection(sec);
    // Pre-fill topics for that section
    setTopicsText(GATE_SECTIONS[sec]?.join('\n') || '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim()) { setError('Subject name is required.'); return; }
    setLoading(true);
    setError('');
    try {
      const topics = topicsText.split('\n').map((t) => t.trim()).filter(Boolean);
      await onAdd({ subject: subject.trim(), section, syllabusTopics: topics, targetDate: targetDate || undefined });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to add subject.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 dark:bg-black/50 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.96, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 16 }}
        className="w-full max-w-lg bg-white dark:bg-[#111] rounded-[28px] p-6 shadow-2xl border border-zinc-200 dark:border-white/10"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Add GATE Subject
          </h2>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors text-zinc-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Section</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.keys(GATE_SECTIONS).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleSectionSelect(sec)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
                    section === sec
                      ? 'bg-blue-100 border-blue-300 text-blue-700 dark:bg-blue-500/20 dark:border-blue-500/40 dark:text-blue-300'
                      : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-white/30'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Subject Name</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Algorithms, Operating Systems…"
              className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Subject Target Date (optional)</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">
              Syllabus Topics (one per line)
            </label>
            <textarea
              value={topicsText}
              onChange={(e) => setTopicsText(e.target.value)}
              placeholder="Sorting Algorithms&#10;Graph Traversal&#10;Dynamic Programming"
              className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 min-h-[120px] resize-none font-mono"
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #84adff 0%, #6c9fff 100%)', color: '#002d64' }}
          >
            {loading ? 'Adding…' : 'Add Subject'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Practice Log Modal ────────────────────────────────────────────────────────

function PracticeModal({ subject, onClose, onLog }) {
  const [minutes, setMinutes] = useState('');
  const [questionsAttempted, setQuestionsAttempted] = useState('0');
  const [questionsSolved, setQuestionsSolved] = useState('0');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const attempted = Number(questionsAttempted);
    const solved = Number(questionsSolved);
    if (!Number.isInteger(attempted) || attempted < 0 || !Number.isInteger(solved) || solved < 0 || solved > attempted) {
      setError('Solved questions must be a whole number between 0 and attempted questions.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await onLog({
        subjectId: subject._id,
        timeSpentMinutes: Number(minutes),
        questionsAttempted: attempted,
        questionsSolved: solved,
        notes,
      });
      onClose();
    } catch (submitError) {
      setError(submitError.message || 'Unable to save practice session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 dark:bg-black/50 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.96, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 16 }}
        className="w-full max-w-sm bg-white dark:bg-[#111] rounded-[28px] p-6 shadow-2xl border border-zinc-200 dark:border-white/10"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-zinc-900 dark:text-white">Log Practice</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors text-zinc-500">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">{subject.subject}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Time Spent (minutes)</label>
            <input
              type="number" min="1" max="1440" step="1" required
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="e.g. 60"
              className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Questions Attempted</label>
              <input
                type="number" min="0" step="1" required
                value={questionsAttempted}
                onChange={(e) => setQuestionsAttempted(e.target.value)}
                className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Solved</label>
              <input
                type="number" min="0" step="1" required
                value={questionsSolved}
                onChange={(e) => setQuestionsSolved(e.target.value)}
                className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you practice? Any key topics?"
              className="mt-2 w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors min-h-[80px] resize-none"
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          <button
            type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #84adff 0%, #6c9fff 100%)', color: '#002d64' }}
          >
            {loading ? 'Saving…' : 'Log Practice'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Subject Card ──────────────────────────────────────────────────────────────

function SubjectCard({ subject, onToggleTopic, onDelete, onLogPractice }) {
  const [expanded, setExpanded] = useState(false);
  const pct = getProgressPct(subject.syllabusTopics);
  const coveredCount = subject.syllabusTopics.filter((t) => t.covered).length;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="rounded-[24px] border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#1a1a1a] overflow-hidden"
    >
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                {subject.section}
              </span>
            </div>
            <h3 className="text-lg font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {subject.subject}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onLogPractice(subject)}
              title="Log practice session"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-zinc-200 dark:border-white/10 transition-colors"
            >
              <Timer size={15} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(subject._id)}
              title="Delete subject"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 border border-zinc-200 dark:border-white/10 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-zinc-500 dark:text-zinc-400">Syllabus Coverage</span>
            <span className="font-black text-zinc-700 dark:text-white">{coveredCount}/{subject.syllabusTopics.length} · {pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ background: pct === 100 ? '#10b981' : 'linear-gradient(90deg, #84adff, #6c9fff)' }}
            />
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1">
            <Zap size={12} />
            <span>{subject.practiceCount} sessions</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock size={12} />
            <span>{fmtMinutes(subject.practiceTime)}</span>
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle2 size={12} />
            <span>{subject.practiceSolved || 0}/{subject.practiceQuestions || 0} solved</span>
          </div>
          {subject.targetDate && (
            <div className="flex items-center gap-1">
              <Target size={12} />
              <span>Target: {new Date(subject.targetDate).toLocaleDateString()}</span>
            </div>
          )}
          {subject.lastPracticedAt && (
            <div className="flex items-center gap-1">
              <Target size={12} />
              <span>Last: {new Date(subject.lastPracticedAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>
        {(subject.practiceSessions || []).length > 0 && (
          <div className="mt-3 space-y-2 border-t border-zinc-100 pt-3 dark:border-white/5">
            {(subject.practiceSessions || []).slice(-2).reverse().map((session, index) => (
              <div key={`${session.practicedAt}-${index}`} className="flex items-start justify-between gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="min-w-0 truncate">
                  {session.questionsSolved}/{session.questionsAttempted} solved
                  {session.notes ? ` · ${session.notes}` : ''}
                </span>
                <span className="shrink-0">{fmtMinutes(session.timeSpentMinutes)} · {new Date(session.practicedAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Syllabus topics toggle */}
      {subject.syllabusTopics.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-full flex items-center justify-between px-5 py-3 text-xs font-bold text-zinc-500 dark:text-zinc-400 border-t border-zinc-100 dark:border-white/5 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors"
          >
            <span>Syllabus Topics ({subject.syllabusTopics.length})</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="px-5 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {subject.syllabusTopics.map((topic) => (
                    <button
                      key={topic.name}
                      type="button"
                      onClick={() => onToggleTopic(subject._id, topic.name)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-left text-sm transition-all border ${
                        topic.covered
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'
                      }`}
                    >
                      {topic.covered
                        ? <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                        : <Circle size={14} className="text-zinc-300 dark:text-white/20 shrink-0" />
                      }
                      <span className={`font-semibold text-xs ${topic.covered ? 'line-through opacity-70' : ''}`}>
                        {topic.name}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  );
}

// ── Main GatePrepPage ─────────────────────────────────────────────────────────

export default function GatePrepPage() {
  const [subjects, setSubjects] = useState([]);
  const [profile, setProfile] = useState({
    examYear: new Date().getFullYear() + 1,
    examDate: '',
    applicationDeadline: '',
    applicationStatus: 'not_started',
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [pageError, setPageError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [practiceTarget, setPracticeTarget] = useState(null);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const res = await fetchGateSubjects();
      setSubjects(res.data || []);
    } catch (e) {
      setPageError(e.message || 'Unable to load GATE subjects.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetchGateProfile();
      setProfile({
        ...res.data,
        examDate: toDateInput(res.data.examDate),
        applicationDeadline: toDateInput(res.data.applicationDeadline),
      });
    } catch (e) {
      setPageError(e.message || 'Unable to load GATE exam details.');
    }
  }, []);

  useEffect(() => { loadSubjects(); }, [loadSubjects]);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    setPageError('');
    try {
      const res = await saveGateProfile({
        ...profile,
        examYear: Number(profile.examYear),
      });
      setProfile({
        ...res.data,
        examDate: toDateInput(res.data.examDate),
        applicationDeadline: toDateInput(res.data.applicationDeadline),
      });
      setProfileSaved(true);
    } catch (e) {
      setPageError(e.message || 'Unable to save GATE exam details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const updateProfileField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
    setProfileSaved(false);
  };

  const handleAdd = async (payload) => {
    const res = await addGateSubject(payload);
    setSubjects((prev) => {
      const idx = prev.findIndex((s) => s._id === res.data._id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = res.data;
        return copy;
      }
      return [res.data, ...prev];
    });
  };

  const handleToggleTopic = async (subjectId, topicName) => {
    try {
      const res = await toggleGateTopic({ subjectId, topicName });
      setSubjects((prev) => prev.map((s) => s._id === subjectId ? res.data : s));
      setPageError('');
    } catch (e) {
      setPageError(e.message || 'Unable to update syllabus coverage.');
    }
  };

  const handleDelete = async (subjectId) => {
    if (!window.confirm('Delete this subject and all its data?')) return;
    try {
      await deleteGateSubject(subjectId);
      setSubjects((prev) => prev.filter((s) => s._id !== subjectId));
      setPageError('');
    } catch (e) {
      setPageError(e.message || 'Unable to delete subject.');
    }
  };

  const handleLogPractice = async (payload) => {
    const res = await logGatePractice(payload);
    setSubjects((prev) => prev.map((s) => s._id === res.data._id ? res.data : s));
    setPageError('');
  };

  // ── Aggregate stats ──────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalTopics = subjects.reduce((s, sub) => s + (sub.syllabusTopics?.length || 0), 0);
    const coveredTopics = subjects.reduce((s, sub) => s + (sub.syllabusTopics?.filter((t) => t.covered).length || 0), 0);
    const totalTime = subjects.reduce((s, sub) => s + (sub.practiceTime || 0), 0);
    const totalSessions = subjects.reduce((s, sub) => s + (sub.practiceCount || 0), 0);
    const totalPracticeQuestions = subjects.reduce((s, sub) => s + (sub.practiceQuestions || 0), 0);
    const totalPracticeSolved = subjects.reduce((s, sub) => s + (sub.practiceSolved || 0), 0);
    const overallPct = totalTopics > 0 ? Math.round((coveredTopics / totalTopics) * 100) : 0;
    return { totalTopics, coveredTopics, totalTime, totalSessions, totalPracticeQuestions, totalPracticeSolved, overallPct };
  }, [subjects]);

  const sections = useMemo(() => {
    const map = {};
    subjects.forEach((s) => {
      const sec = s.section || 'Other';
      if (!map[sec]) map[sec] = [];
      map[sec].push(s);
    });
    return map;
  }, [subjects]);

  const applicationDaysLeft = profile.applicationDeadline
    ? Math.ceil((new Date(profile.applicationDeadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="min-h-screen bg-[var(--surface)] text-zinc-900 dark:text-white">
      <div className="flex min-h-screen">
        <DashboardSidebar />

        <div className="flex-1 pt-20 pb-16 px-4 md:px-8">
          <div className="mx-auto max-w-6xl">

            {/* Header */}
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                    <GraduationCap size={20} />
                  </div>
                  <h1 className="text-3xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    GATE Prep
                  </h1>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-lg">
                  Track your GATE syllabus coverage, practice sessions, and overall readiness across all subjects.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20"
              >
                <Plus size={16} />
                Add Subject
              </button>
            </div>

            {pageError && (
              <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                <span>{pageError}</span>
                <button type="button" onClick={() => { loadSubjects(); loadProfile(); }} className="shrink-0 font-bold underline">Retry</button>
              </div>
            )}

            <form
              onSubmit={handleSaveProfile}
              className="mb-8 grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#1a1a1a] md:grid-cols-5"
            >
              <div className="md:col-span-5">
                <h2 className="text-sm font-black text-zinc-900 dark:text-white">GATE exam & application</h2>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Track your exam dates and application form status.</p>
                {profile.applicationStatus !== 'submitted' && applicationDaysLeft !== null && (
                  <p role="status" className={`mt-2 text-xs font-bold ${applicationDaysLeft < 0 ? 'text-red-500' : applicationDaysLeft <= 14 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {applicationDaysLeft < 0
                      ? 'The application deadline has passed.'
                      : applicationDaysLeft === 0
                        ? 'The application deadline is today.'
                        : `Application deadline in ${applicationDaysLeft} days.`}
                  </p>
                )}
              </div>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Exam year
                <input
                  type="number"
                  min="2020"
                  max="2200"
                  required
                  value={profile.examYear}
                  onChange={(event) => updateProfileField('examYear', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium normal-case tracking-normal text-zinc-900 outline-none focus:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Form status
                <select
                  value={profile.applicationStatus}
                  onChange={(event) => updateProfileField('applicationStatus', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium normal-case tracking-normal text-zinc-900 outline-none focus:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                >
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="submitted">Submitted</option>
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Application deadline
                <input
                  type="date"
                  value={profile.applicationDeadline}
                  onChange={(event) => updateProfileField('applicationDeadline', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium normal-case tracking-normal text-zinc-900 outline-none focus:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Exam date
                <input
                  type="date"
                  value={profile.examDate}
                  onChange={(event) => updateProfileField('examDate', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium normal-case tracking-normal text-zinc-900 outline-none focus:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving…' : profileSaved ? 'Saved' : 'Save exam plan'}
                </button>
              </div>
            </form>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {[
                { label: 'Overall Coverage', value: `${stats.overallPct}%`, icon: Target, color: '#84adff' },
                { label: 'Topics Covered', value: `${stats.coveredTopics}/${stats.totalTopics}`, icon: CheckCircle2, color: '#10b981' },
                { label: 'Total Sessions', value: stats.totalSessions, icon: Zap, color: '#fd8b00' },
                { label: 'Questions Solved', value: `${stats.totalPracticeSolved}/${stats.totalPracticeQuestions}`, icon: CheckCircle2, color: '#10b981' },
                { label: 'Study Time', value: fmtMinutes(stats.totalTime), icon: Clock, color: '#8b5cf6' },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.label}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="p-4 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#1a1a1a]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">{s.label}</span>
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${s.color}20` }}>
                        <Icon size={14} style={{ color: s.color }} />
                      </div>
                    </div>
                    <span className="text-2xl font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                      {s.value}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Overall progress bar */}
            {subjects.length > 0 && (
              <div className="mb-8 p-5 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#1a1a1a]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Layers size={16} className="text-blue-500" />
                    <span className="font-bold text-sm text-zinc-700 dark:text-zinc-200">Overall GATE Syllabus</span>
                  </div>
                  <span className="text-lg font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {stats.overallPct}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stats.overallPct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ background: stats.overallPct === 100 ? '#10b981' : 'linear-gradient(90deg, #84adff, #6c9fff)' }}
                  />
                </div>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-2">
                  {stats.coveredTopics} of {stats.totalTopics} syllabus topics covered across {subjects.length} subjects
                </p>
              </div>
            )}

            {/* Subjects by section */}
            {loading ? (
              <div className="flex items-center justify-center py-20 text-zinc-400">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  Loading your GATE subjects…
                </div>
              </div>
            ) : subjects.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center py-20 text-center"
              >
                <GraduationCap size={48} className="text-zinc-300 dark:text-white/20 mb-4" />
                <h3 className="text-xl font-black text-zinc-700 dark:text-zinc-300 mb-2">No subjects added yet</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 max-w-md">
                  Add your GATE subjects with syllabus topics to start tracking coverage and practice sessions.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  <Plus size={16} />
                  Add First Subject
                </button>
              </motion.div>
            ) : (
              <div className="space-y-8">
                {Object.entries(sections).map(([sectionName, sectionSubjects]) => (
                  <div key={sectionName}>
                    <div className="flex items-center gap-3 mb-4">
                      <BookOpen size={16} className="text-blue-500" />
                      <h2 className="text-base font-black text-zinc-700 dark:text-zinc-200 uppercase tracking-wide">
                        {sectionName}
                      </h2>
                      <div className="flex-1 h-px bg-zinc-200 dark:bg-white/10" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      <AnimatePresence>
                        {sectionSubjects.map((sub) => (
                          <SubjectCard
                            key={sub._id}
                            subject={sub}
                            onToggleTopic={handleToggleTopic}
                            onDelete={handleDelete}
                            onLogPractice={() => setPracticeTarget(sub)}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && <AddSubjectModal onClose={() => setShowAddModal(false)} onAdd={handleAdd} />}
        {practiceTarget && (
          <PracticeModal
            subject={practiceTarget}
            onClose={() => setPracticeTarget(null)}
            onLog={handleLogPractice}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
