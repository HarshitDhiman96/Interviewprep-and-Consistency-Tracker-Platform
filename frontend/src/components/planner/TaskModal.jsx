import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { getLocalDateString } from '../../services/plannerService';

const DURATION_PRESETS = [15, 30, 45, 60, 90];

export default function TaskModal({
  isOpen,
  initialTask = null,
  categories = [],
  topics = [],
  defaultDate = getLocalDateString(),
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [priority, setPriority] = useState('medium');
  const [estimatedDuration, setEstimatedDuration] = useState(30);
  const [scheduledDate, setScheduledDate] = useState(defaultDate);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setTitle(initialTask.title || '');
      setSelectedCategoryId(
        String(initialTask.categoryId?._id || initialTask.categoryId || '')
      );
      setTopicId(String(initialTask.topicId?._id || initialTask.topicId || ''));
      setPriority(initialTask.priority || 'medium');
      setEstimatedDuration(initialTask.estimatedDuration || 30);
      setScheduledDate(initialTask.scheduledDate || defaultDate);
      setDescription(initialTask.description || '');
    } else {
      setTitle('');
      setSelectedCategoryId(categories[0]?._id ? String(categories[0]._id) : '');
      setTopicId('');
      setPriority('medium');
      setEstimatedDuration(30);
      setScheduledDate(defaultDate || getLocalDateString());
      setDescription('');
    }
    setTopicSearch('');
    setError('');
  }, [isOpen, initialTask, categories, defaultDate]);

  // Exclude pure parent group folders when listing actionable topics, or fall back to all
  const parentFolderIds = useMemo(
    () => new Set(topics.filter((t) => t.parentTopicId).map((t) => String(t.parentTopicId))),
    [topics]
  );

  const selectableTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    return topics
      .filter((t) => !parentFolderIds.has(String(t._id)))
      .filter((t) =>
        selectedCategoryId ? String(t.categoryId) === String(selectedCategoryId) : true
      )
      .filter((t) => (!q ? true : t.title?.toLowerCase().includes(q)));
  }, [topics, parentFolderIds, selectedCategoryId, topicSearch]);

  const handleTopicSelect = (nextTopicId) => {
    setTopicId(nextTopicId);
    if (!initialTask && nextTopicId && !title.trim()) {
      const match = topics.find((t) => String(t._id) === String(nextTopicId));
      if (match) {
        setTitle(`Revise ${match.title}`);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    const mins = Number(estimatedDuration);
    if (!Number.isInteger(mins) || mins < 1 || mins > 720) {
      setError('Estimated duration must be between 1 and 720 minutes.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        topicId: topicId || null,
        priority,
        estimatedDuration: mins,
        scheduledDate,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            className="w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#151515]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {initialTask ? 'Edit Study Task' : 'Plan Study Task'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Linked Topic Picker */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Link Revision Topic (optional)
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => {
                      setSelectedCategoryId(e.target.value);
                      setTopicId('');
                    }}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Filter topics..."
                      className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-8 pr-3 text-xs text-zinc-900 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                    />
                  </div>
                </div>

                <select
                  value={topicId}
                  onChange={(e) => handleTopicSelect(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                >
                  <option value="">No linked topic (General task)</option>
                  {selectableTopics.map((topic) => (
                    <option key={topic._id} value={topic._id}>
                      {topic.title} ({topic.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Task Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Revise JavaScript Closures"
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  autoFocus
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Priority
                  </label>
                  <div className="mt-1.5 flex gap-1.5">
                    {['low', 'medium', 'high'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={`flex-1 rounded-xl border py-2 text-xs font-bold capitalize transition ${
                          priority === p
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Estimated Duration (minutes)
                  </label>
                  <div className="flex gap-1">
                    {DURATION_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setEstimatedDuration(mins)}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                          Number(estimatedDuration) === mins
                            ? 'bg-blue-600 text-white'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-white/10 dark:text-zinc-300'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Notes / Focus Details (optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What specifically should you practice or review?"
                  className="mt-1.5 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
              </div>

              {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

              <div className="flex justify-end gap-2 pt-1">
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
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : initialTask ? 'Save Task' : 'Add to Plan'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
