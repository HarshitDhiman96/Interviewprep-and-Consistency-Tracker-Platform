import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  ExternalLink,
  FolderTree,
  History,
  Link2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONFIDENCE_LABELS,
  STATUS_META,
  TOPIC_STATUSES,
  formatMinutesCompact,
  formatShortDate,
} from './revisionConstants';

const toDateInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export default function TopicDetailModal({
  topic,
  categories = [],
  topics = [],
  onClose,
  onSave,
  onDeleteRequest,
  onAddSubtopic,
}) {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Not Started');
  const [confidence, setConfidence] = useState(1);
  const [nextRevisionAt, setNextRevisionAt] = useState('');
  const [resources, setResources] = useState([]);
  const [newResTitle, setNewResTitle] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [newResType, setNewResType] = useState('link');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!topic) return;
    setTitle(topic.title || '');
    setCategoryId(String(topic.categoryId || ''));
    setDescription(topic.description || '');
    setNotes(topic.notes || '');
    setStatus(topic.status || 'Not Started');
    setConfidence(Number(topic.confidence) || 1);
    setNextRevisionAt(toDateInput(topic.nextRevisionAt));
    setResources(Array.isArray(topic.resources) ? topic.resources : []);
    setNewResTitle('');
    setNewResUrl('');
    setError('');
  }, [topic]);

  if (!topic) return null;

  const parentTopic = topic.parentTopicId
    ? topics.find((t) => String(t._id) === String(topic.parentTopicId))
    : null;
  const childTopics = topics.filter((t) => String(t.parentTopicId) === String(topic._id));
  const currentCategory = categories.find((c) => String(c._id) === String(categoryId));

  const setPresetNextDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setNextRevisionAt(d.toISOString().slice(0, 10));
  };

  const handleAddResource = () => {
    const cleanTitle = newResTitle.trim();
    const cleanUrl = newResUrl.trim();
    if (!cleanTitle || !cleanUrl) {
      setError('Enter both a resource title and URL.');
      return;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Invalid protocol');
      }
    } catch {
      setError('Resource URL must start with http:// or https://');
      return;
    }
    setError('');
    setResources((prev) => [...prev, { title: cleanTitle, url: cleanUrl, type: newResType }]);
    setNewResTitle('');
    setNewResUrl('');
  };

  const handleRemoveResource = (idx) => {
    setResources((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Topic title cannot be empty.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(topic._id, {
        title: title.trim(),
        categoryId,
        description: description.trim(),
        notes,
        status,
        confidence,
        nextRevisionAt: nextRevisionAt || null,
        resources,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const statusMeta = STATUS_META[status] || STATUS_META['Not Started'];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.97, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.97, y: 16 }}
          className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#141414]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4 dark:border-white/10">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                  <FolderTree size={13} />
                  {currentCategory?.name || 'Category'}
                </span>
                {parentTopic && (
                  <>
                    <span>/</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{parentTopic.title}</span>
                  </>
                )}
                <span className={`ml-auto rounded-full border px-2.5 py-0.5 text-[11px] font-bold sm:ml-2 ${statusMeta.badgeClass}`}>
                  {status}
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-xl font-black text-zinc-950 outline-none focus:underline dark:text-white"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close topic modal"
              className="rounded-xl p-2 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-white/5"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Quick Metrics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <RotateCcw size={12} /> Revisions
                </span>
                <p className="mt-1 text-base font-black text-zinc-900 dark:text-white">{topic.revisionCount || 0}</p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <Clock size={12} /> Time Spent
                </span>
                <p className="mt-1 text-base font-black text-zinc-900 dark:text-white">
                  {formatMinutesCompact(topic.totalTimeSpentMinutes)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <Calendar size={12} /> Last Revised
                </span>
                <p className="mt-1 text-sm font-bold text-zinc-900 dark:text-white">
                  {formatShortDate(topic.lastRevisedAt)}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <Calendar size={12} /> Next Revision
                </span>
                <p className="mt-1 text-sm font-bold text-zinc-900 dark:text-white">
                  {nextRevisionAt ? formatShortDate(nextRevisionAt) : 'Not set'}
                </p>
              </div>
            </div>

            {/* Status & Confidence */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Revision Status
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {TOPIC_STATUSES.map((option) => {
                    const active = status === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setStatus(option)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                          active
                            ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-blue-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      Confidence Level (1–5)
                    </label>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                      {confidence}/5 · {CONFIDENCE_LABELS[confidence]}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-2">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setConfidence(lvl)}
                        className={`flex-1 rounded-xl border py-2.5 text-sm font-black transition ${
                          confidence === lvl
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : lvl <= confidence
                            ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      Category
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      Next Revision Date
                    </label>
                    <input
                      type="date"
                      value={nextRevisionAt}
                      onChange={(e) => setNextRevisionAt(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                    />
                    <div className="mt-1.5 flex gap-1.5">
                      {[1, 3, 7].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setPresetNextDate(d)}
                          className="rounded-lg border border-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-600 hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:text-zinc-400 dark:hover:text-blue-300"
                        >
                          +{d}d
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Description / Scope
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of what this topic covers..."
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
              />
            </div>

            {/* Personal Notes */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Personal Notes & Mental Reminders
              </label>
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jot down key takeaways, edge cases, interview talking points, or code snippets you want to remember..."
                className="mt-1.5 w-full resize-y rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm leading-relaxed text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
              />
            </div>

            {/* Related Resources */}
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                <Link2 size={12} /> Related Resources
              </label>
              {resources.length > 0 && (
                <div className="mt-2 space-y-2">
                  {resources.map((resItem, idx) => (
                    <div
                      key={`${resItem.url}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      <a
                        href={resItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-w-0 flex-1 items-center gap-2 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <ExternalLink size={13} className="shrink-0" />
                        <span className="truncate">{resItem.title}</span>
                        <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] uppercase text-zinc-600 dark:bg-white/10 dark:text-zinc-400">
                          {resItem.type}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveResource(idx)}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-2.5 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto_auto]">
                <input
                  type="text"
                  value={newResTitle}
                  onChange={(e) => setNewResTitle(e.target.value)}
                  placeholder="Resource title (e.g. MDN Closures)"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                />
                <input
                  type="url"
                  value={newResUrl}
                  onChange={(e) => setNewResUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                />
                <select
                  value={newResType}
                  onChange={(e) => setNewResType(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-semibold text-zinc-800 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                >
                  <option value="link">Link</option>
                  <option value="doc">Docs</option>
                  <option value="video">Video</option>
                  <option value="repo">Repo</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddResource}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800 hover:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                >
                  <Plus size={13} /> Add
                </button>
              </div>
            </div>

            {/* Child subtopics preview if any */}
            {childTopics.length > 0 && (
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Subtopics ({childTopics.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {childTopics.map((child) => (
                    <span
                      key={child._id}
                      className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
                    >
                      {child.title} · <span className="text-[10px] opacity-70">{child.status}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Revision History placeholder for Phase 4 */}
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                <History size={14} />
                Revision Sessions History
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Detailed revision logs (duration, confidence before/after, and session notes) will appear here once Phase 4 session logging is enabled.
              </p>
            </div>

            {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDeleteRequest(topic)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                >
                  <Trash2 size={13} />
                  Delete Topic
                </button>
                {!topic.parentTopicId && onAddSubtopic && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAddSubtopic(topic);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 transition hover:border-blue-400 dark:border-white/10 dark:text-zinc-300"
                  >
                    <Plus size={13} />
                    Add Subtopic
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save size={14} />
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
