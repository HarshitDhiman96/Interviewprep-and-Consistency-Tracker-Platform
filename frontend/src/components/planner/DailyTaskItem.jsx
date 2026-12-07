import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Clock, Edit3, Trash2 } from 'lucide-react';
import { formatMinutesCompact } from '../revision/revisionConstants';

const PRIORITY_STYLES = {
  high: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  medium: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  low: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-white/10 dark:text-zinc-300 dark:border-white/15',
};

export default function DailyTaskItem({
  task,
  onToggle,
  onEdit,
  onDelete,
  onUpdateActualMinutes,
  compact = false,
}) {
  const [toggling, setToggling] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState(false);
  const [minutesInput, setMinutesInput] = useState(
    String(task.actualDuration || task.estimatedDuration || 30)
  );

  const isCompleted = task.status === 'completed';

  const handleToggle = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      await onToggle(task, !isCompleted);
    } finally {
      setToggling(false);
    }
  };

  const handleMinutesCommit = async () => {
    setEditingMinutes(false);
    const parsed = Number(minutesInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1440) {
      setMinutesInput(String(task.actualDuration || task.estimatedDuration || 30));
      return;
    }
    if (parsed !== task.actualDuration && onUpdateActualMinutes) {
      await onUpdateActualMinutes(task._id, parsed);
    }
  };

  const linkedTopicTitle = task.topicId?.title || null;
  const linkedCategoryName = task.categoryId?.name || null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className={`group flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
        isCompleted
          ? 'border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/[0.05]'
          : 'border-zinc-200 bg-zinc-50/70 hover:border-blue-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-blue-500/30'
      }`}
    >
      {/* Animated Checkbox */}
      <motion.button
        type="button"
        onClick={handleToggle}
        disabled={toggling}
        whileTap={{ scale: 0.88 }}
        aria-label={isCompleted ? `Reopen task "${task.title}"` : `Complete task "${task.title}"`}
        className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          isCompleted
            ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
            : 'border-zinc-300 bg-white hover:border-blue-500 dark:border-white/25 dark:bg-white/5 dark:hover:border-blue-400'
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2.4">
          <motion.path
            d="M3.2 8.4 L6.6 11.6 L12.8 4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: isCompleted ? 1 : 0,
              opacity: isCompleted ? 1 : 0,
            }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          />
        </svg>
      </motion.button>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="relative inline-block max-w-full">
            <span
              className={`text-sm font-bold transition-colors duration-200 ${
                isCompleted
                  ? 'text-zinc-400 dark:text-zinc-500'
                  : 'text-zinc-900 dark:text-white'
              }`}
            >
              {task.title}
            </span>
            {/* Smooth crossover strike-through line */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: isCompleted ? 1 : 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              style={{ transformOrigin: 'left center' }}
              className="pointer-events-none absolute left-0 right-0 top-1/2 h-[1.75px] -translate-y-1/2 rounded-full bg-emerald-500/80 dark:bg-emerald-400/75"
            />
          </span>

          <span
            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
            }`}
          >
            {task.priority}
          </span>
        </div>

        {!compact && task.description && (
          <p
            className={`mt-1 text-xs leading-relaxed transition-opacity ${
              isCompleted ? 'text-zinc-400 opacity-75 dark:text-zinc-500' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {task.description}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          {linkedTopicTitle && (
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <BookOpen size={11} />
              {linkedCategoryName ? `${linkedCategoryName} · ` : ''}
              {linkedTopicTitle}
            </span>
          )}

          <span className="inline-flex items-center gap-1 font-medium">
            <Clock size={11} />
            Est: {formatMinutesCompact(task.estimatedDuration)}
          </span>

          {isCompleted && (
            editingMinutes ? (
              <span className="inline-flex items-center gap-1">
                <span>Actual:</span>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={minutesInput}
                  onChange={(e) => setMinutesInput(e.target.value)}
                  onBlur={handleMinutesCommit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleMinutesCommit();
                    if (e.key === 'Escape') setEditingMinutes(false);
                  }}
                  autoFocus
                  className="w-14 rounded border border-blue-400 bg-white px-1.5 py-0.5 text-[11px] font-bold text-zinc-900 outline-none dark:bg-zinc-900 dark:text-white"
                />
                <span>m</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMinutesInput(String(task.actualDuration || task.estimatedDuration || 30));
                  setEditingMinutes(true);
                }}
                title="Click to adjust actual minutes spent"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-1.5 py-0.5 font-bold text-emerald-700 hover:bg-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                Actual: {formatMinutesCompact(task.actualDuration || task.estimatedDuration)}
              </button>
            )
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1 opacity-75 transition group-hover:opacity-100">
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit task"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Edit3 size={14} />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(task)}
            title="Delete task"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </motion.div>
  );
}
