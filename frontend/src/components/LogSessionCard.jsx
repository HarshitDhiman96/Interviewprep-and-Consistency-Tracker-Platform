import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  ChevronDown,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Flame,
  GitBranch,
  Hash,
  Lightbulb,
  RotateCcw,
  Smile,
  Zap,
} from 'lucide-react';

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 'dsa', label: 'DSA', icon: Code2, color: '#84adff', bg: 'rgba(132,173,255,0.12)' },
  { id: 'dev', label: 'Dev', icon: GitBranch, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  { id: 'other', label: 'Other', icon: FileText, color: '#fd8b00', bg: 'rgba(253,139,0,0.12)' },
];

const DSA_RESULTS = [
  { id: 'solved_independently', label: 'Solved ✅', color: '#10b981', desc: 'Got it on your own' },
  { id: 'logic_understood', label: 'Logic Got 🧠', color: '#84adff', desc: 'Understood after hint' },
  { id: 'needed_solution', label: 'Needed Solution 👀', color: '#fd8b00', desc: 'Had to look up' },
];

const DIFFICULTY_OPTIONS = [
  { id: 'easy', label: 'Easy', color: '#10b981' },
  { id: 'medium', label: 'Medium', color: '#fd8b00' },
  { id: 'hard', label: 'Hard', color: '#ef4444' },
];

const MOOD_OPTIONS = [
  { emoji: '😊', label: 'Great' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😐', label: 'Average' },
  { emoji: '😞', label: 'Bad' },
  { emoji: '😫', label: 'Burned Out' },
];

const REVISION_DAY_PRESETS = [1, 2, 3, 5, 7, 14];

// ── Sub-components ────────────────────────────────────────────────────────────

function FieldLabel({ children }) {
  return (
    <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-white/40">
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, type = 'text', min, step }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      min={min}
      step={step}
      className="bg-transparent border-b border-zinc-300 dark:border-white/10 py-2 text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 w-full text-sm"
    />
  );
}

function ChipButton({ active, onClick, color, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={active ? { background: `${color}22`, borderColor: color, color } : {}}
      className={`py-2 px-3 text-xs font-bold rounded-xl transition-all border ${
        active
          ? 'ring-1 ring-inset'
          : 'text-zinc-500 border-zinc-200 hover:border-zinc-400 dark:text-white/50 dark:border-white/10 dark:hover:border-white/30'
      }`}
    >
      {children}
    </button>
  );
}

// ── DSA Fields ────────────────────────────────────────────────────────────────
function DsaFields({ form, setForm }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-5"
    >
      {/* Problem name + LC number */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2">
          <FieldLabel>Problem Name (or enter a LeetCode number)</FieldLabel>
          <TextInput
            value={form.topic}
            onChange={(v) => setForm((f) => ({ ...f, topic: v }))}
            placeholder="e.g. Two Sum, Binary Search…"
          />
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel>
            <span className="flex items-center gap-1"><Hash size={10} />LeetCode Number (optional)</span>
          </FieldLabel>
          <TextInput
            value={form.leetcodeNumber}
            onChange={(v) => setForm((f) => ({ ...f, leetcodeNumber: v }))}
            placeholder="e.g. 234"
            type="number"
            min="1"
            step="1"
          />
        </div>
      </div>

      {/* Difficulty */}
      <div className="flex flex-col gap-2">
        <FieldLabel>Difficulty</FieldLabel>
        <div className="flex gap-2 flex-wrap">
          {DIFFICULTY_OPTIONS.map((d) => (
            <ChipButton
              key={d.id}
              active={form.difficulty === d.id}
              color={d.color}
              onClick={() => setForm((f) => ({ ...f, difficulty: d.id }))}
            >
              {d.label}
            </ChipButton>
          ))}
        </div>
      </div>

      {/* Time spent */}
      <div className="flex flex-col gap-2">
        <FieldLabel><span className="flex items-center gap-1"><Clock size={10} />Time Spent Solving (minutes)</span></FieldLabel>
        <TextInput
          type="number"
          min="1"
          step="1"
          value={form.timespent}
          onChange={(v) => setForm((f) => ({ ...f, timespent: v }))}
          placeholder="e.g. 45"
        />
      </div>

      {/* Result */}
      <div className="flex flex-col gap-2">
        <FieldLabel>How did it go?</FieldLabel>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {DSA_RESULTS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setForm((f) => ({ ...f, result: r.id }))}
              style={
                form.result === r.id
                  ? { background: `${r.color}20`, borderColor: r.color, color: r.color }
                  : {}
              }
              className={`flex flex-col items-start px-4 py-3 rounded-2xl border text-left transition-all ${
                form.result === r.id
                  ? ''
                  : 'border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <span className="text-sm font-bold">{r.label}</span>
              <span className="text-[11px] opacity-70 mt-0.5">{r.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Revision scheduling */}
      <div className="flex flex-col gap-2 p-4 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <RotateCcw size={14} className="text-blue-500" />
          <FieldLabel>Schedule Revision In X Days</FieldLabel>
        </div>
        <div className="flex flex-wrap gap-2">
          {REVISION_DAY_PRESETS.map((d) => (
            <ChipButton
              key={d}
              active={form.revisionDays === d}
              color="#84adff"
              onClick={() => setForm((f) => ({ ...f, revisionDays: f.revisionDays === d ? 0 : d }))}
            >
              {d}d
            </ChipButton>
          ))}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 dark:text-white/30">or</span>
            <input
              type="number"
              min="1"
              max="90"
              value={form.revisionDays || ''}
              onChange={(e) => setForm((f) => ({ ...f, revisionDays: Number(e.target.value) || 0 }))}
              placeholder="Custom"
              className="w-20 bg-transparent border-b border-zinc-300 dark:border-white/10 py-1 text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 text-sm text-center"
            />
            <span className="text-xs text-zinc-400 dark:text-white/30">days</span>
          </div>
        </div>
        {form.revisionDays > 0 && (
          <p className="text-[11px] text-blue-500 dark:text-blue-400 mt-1">
            📅 This question will appear in your revision queue after {form.revisionDays} day{form.revisionDays > 1 ? 's' : ''}
          </p>
        )}
        {form.revisionDays === 0 && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            We’ll schedule a first review automatically based on your result.
          </p>
        )}
      </div>
    </motion.div>
  );
}

// ── Dev Fields ────────────────────────────────────────────────────────────────
function DevFields({ form, setForm }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-5"
    >
      <div className="flex flex-col gap-2">
        <FieldLabel>Project Name</FieldLabel>
        <TextInput
          value={form.projectName}
          onChange={(v) => setForm((f) => ({ ...f, projectName: v }))}
          placeholder="e.g. Portfolio Website, Chat App…"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel>What did you build / fix today?</FieldLabel>
        <textarea
          value={form.devNotes}
          onChange={(e) => setForm((f) => ({ ...f, devNotes: e.target.value }))}
          placeholder="Describe what you worked on, features added, bugs squashed…"
          className="w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl p-4 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 min-h-[90px] resize-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel><span className="flex items-center gap-1"><ExternalLink size={10} />Git Repo Link (optional)</span></FieldLabel>
        <TextInput
          value={form.gitRepoLink}
          onChange={(v) => setForm((f) => ({ ...f, gitRepoLink: v }))}
          placeholder="https://github.com/username/repo"
          type="url"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel><span className="flex items-center gap-1"><Clock size={10} />Time Spent (hours)</span></FieldLabel>
        <TextInput
          type="number"
          min="0.25"
          step="0.25"
          value={form.timespent}
          onChange={(v) => setForm((f) => ({ ...f, timespent: v }))}
          placeholder="e.g. 2.5"
        />
      </div>
    </motion.div>
  );
}

// ── Other Fields ──────────────────────────────────────────────────────────────
function OtherFields({ form, setForm }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-5"
    >
      <div className="flex flex-col gap-2">
        <FieldLabel>What was it?</FieldLabel>
        <TextInput
          value={form.otherTitle}
          onChange={(v) => setForm((f) => ({ ...f, otherTitle: v }))}
          placeholder="e.g. Reading, Research, Mock Interview…"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel>Notes / Summary</FieldLabel>
        <textarea
          value={form.otherNotes}
          onChange={(e) => setForm((f) => ({ ...f, otherNotes: e.target.value }))}
          placeholder="What did you learn or accomplish? Any key takeaways?"
          className="w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl p-4 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 min-h-[90px] resize-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel><span className="flex items-center gap-1"><Clock size={10} />Time Spent (hours)</span></FieldLabel>
        <TextInput
          type="number"
          min="0.25"
          step="0.25"
          value={form.timespent}
          onChange={(v) => setForm((f) => ({ ...f, timespent: v }))}
          placeholder="e.g. 1"
        />
      </div>
    </motion.div>
  );
}

// ── Main LogSessionCard ───────────────────────────────────────────────────────
export default function LogSessionCard({ onSubmit }) {
  const [category, setCategory] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    // shared
    skill: '',
    timespent: '',
    mood: '',
    reflection: '',
    // DSA
    topic: '',
    leetcodeNumber: '',
    difficulty: 'medium',
    result: '',
    revisionDays: 0,
    // Dev
    projectName: '',
    devNotes: '',
    gitRepoLink: '',
    // Other
    otherTitle: '',
    otherNotes: '',
  });

  const selectedCategory = CATEGORIES.find((c) => c.id === category);

  const handleCategorySelect = (id) => {
    setCategory(id);
    setDropdownOpen(false);
    // Set a reasonable default skill
    if (id === 'dsa') setForm((f) => ({ ...f, skill: 'DSA' }));
    else if (id === 'dev') setForm((f) => ({ ...f, skill: 'Dev' }));
    else if (id === 'other') setForm((f) => ({ ...f, skill: 'Other' }));
  };

  const validate = () => {
    if (!category) return 'Please select what you worked on today.';
    const timeSpent = Number(form.timespent);
    if (!Number.isFinite(timeSpent) || timeSpent <= 0) return 'Enter a time greater than zero.';
    if (category === 'dsa') {
      if (!form.topic.trim() && !form.leetcodeNumber.trim()) return 'Enter a problem name or LeetCode number.';
      if (!form.result) return 'Please select how the problem went.';
      if (form.revisionDays < 0 || form.revisionDays > 90) return 'Choose a revision interval from 1 to 90 days.';
    }
    if (category === 'dev') {
      if (!form.projectName.trim()) return 'Please enter the project name.';
      if (!form.devNotes.trim() && !form.gitRepoLink.trim()) return 'Add a short summary or a Git repository link.';
    }
    if (category === 'other') {
      if (!form.otherTitle.trim()) return 'Please describe what you worked on.';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { setMessage(err); return; }

    setSubmitting(true);
    setMessage('');

    const problemName = category === 'dsa'
      ? form.topic.trim() || `LeetCode #${form.leetcodeNumber.trim()}`
      : '';
    const payload = {
      category,
      skill: form.skill || category.toUpperCase(),
      timespent: category === 'dsa'
        ? (Number(form.timespent) / 60) // convert minutes → hours for DSA
        : Number(form.timespent),
      mood: form.mood,
      reflection: form.reflection,
      // DSA
      topic: problemName,
      leetcodeNumber: form.leetcodeNumber,
      difficulty: form.difficulty,
      result: form.result,
      revisionDays: form.revisionDays,
      problemName,
      status: form.result === 'needed_solution' ? 'stuck' : 'solved',
      // Dev
      projectName: form.projectName,
      devNotes: form.devNotes,
      gitRepoLink: form.gitRepoLink,
      // Other
      otherTitle: form.otherTitle,
      otherNotes: form.otherNotes,
    };

    try {
      await onSubmit(payload);
      setMessage('✅ Session logged!');
      // Reset
      setCategory('');
      setForm({
        skill: '', timespent: '', mood: '', reflection: '',
        topic: '', leetcodeNumber: '', difficulty: 'medium', result: '', revisionDays: 0,
        projectName: '', devNotes: '', gitRepoLink: '',
        otherTitle: '', otherNotes: '',
      });
    } catch (err) {
      setMessage(err?.message || 'Failed to save log.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 rounded-[32px]" style={{ background: 'var(--surface-container)' }}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-black" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Log Session
        </h3>
        {category && (
          <span
            className="text-xs font-bold px-3 py-1 rounded-full"
            style={{ background: selectedCategory?.bg, color: selectedCategory?.color }}
          >
            {selectedCategory?.label}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ── Category Dropdown ── */}
        <div className="relative">
          <FieldLabel>What did you work on today?</FieldLabel>
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="mt-2 w-full flex items-center justify-between px-4 py-3 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-zinc-800 dark:text-white hover:border-blue-400 dark:hover:border-blue-500/40 transition-all"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              {selectedCategory ? (
                <>
                  <selectedCategory.icon size={16} style={{ color: selectedCategory.color }} />
                  {selectedCategory.label}
                </>
              ) : (
                <span className="text-zinc-400 dark:text-white/30">Select category…</span>
              )}
            </span>
            <ChevronDown
              size={16}
              className={`text-zinc-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                className="absolute z-50 mt-2 w-full rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#1a1a1a] shadow-xl overflow-hidden"
              >
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id)}
                      className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors border-b border-zinc-100 dark:border-white/5 last:border-0"
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: cat.bg }}
                      >
                        <Icon size={18} style={{ color: cat.color }} />
                      </div>
                      <div>
                        <p className="font-bold text-zinc-900 dark:text-white text-sm">{cat.label}</p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {cat.id === 'dsa' && 'LeetCode, problems, algorithms & data structures'}
                          {cat.id === 'dev' && 'Projects, features, bug fixes, side projects'}
                          {cat.id === 'other' && 'Reading, research, mock interviews, misc'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Category-specific fields (unlocked after selection) ── */}
        <AnimatePresence mode="wait">
          {category === 'dsa' && <DsaFields key="dsa" form={form} setForm={setForm} />}
          {category === 'dev' && <DevFields key="dev" form={form} setForm={setForm} />}
          {category === 'other' && <OtherFields key="other" form={form} setForm={setForm} />}
        </AnimatePresence>

        {/* ── Shared: Mood + Reflection (shown after category chosen) ── */}
        <AnimatePresence>
          {category && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-5 pt-2 border-t border-zinc-100 dark:border-white/5"
            >
              {/* Mood */}
              <div className="flex flex-col gap-2">
                <FieldLabel><span className="flex items-center gap-1"><Smile size={10} />Mood (optional)</span></FieldLabel>
                <div className="flex gap-2 flex-wrap">
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, mood: f.mood === m.label ? '' : m.label }))}
                      title={m.label}
                      className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center transition-all border ${
                        form.mood === m.label
                          ? 'bg-blue-100 border-blue-200 dark:bg-blue-500/20 dark:border-blue-500/30 ring-2 ring-blue-500/20'
                          : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300 dark:bg-white/5 dark:border-white/10 dark:hover:border-white/20'
                      }`}
                    >
                      {m.emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reflection */}
              <div className="flex flex-col gap-2">
                <FieldLabel><span className="flex items-center gap-1"><Lightbulb size={10} />Reflection (optional)</span></FieldLabel>
                <textarea
                  value={form.reflection}
                  onChange={(e) => setForm((f) => ({ ...f, reflection: e.target.value }))}
                  placeholder="What went well? What was tricky? Any insights?"
                  className="w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl p-4 text-sm text-zinc-900 dark:text-white outline-none focus:border-blue-400 transition-colors placeholder:text-zinc-400 dark:placeholder:text-white/20 min-h-[80px] resize-none"
                />
              </div>

              {/* Submit */}
              {message && (
                <p className={`text-sm font-semibold ${message.startsWith('✅') ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-xl font-bold text-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #84adff 0%, #6c9fff 100%)', color: '#002d64', fontFamily: 'Manrope, sans-serif' }}
              >
                <Zap size={18} />
                {submitting ? 'Saving…' : 'Commit Session'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state prompt */}
        {!category && (
          <div className="flex flex-col items-center justify-center py-8 text-center text-zinc-400 dark:text-white/20">
            <Flame size={32} className="mb-2 opacity-30" />
            <p className="text-sm font-medium">Pick a category above to unlock the form</p>
          </div>
        )}
      </form>
    </div>
  );
}
