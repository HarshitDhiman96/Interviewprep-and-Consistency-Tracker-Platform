import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListTodo,
  Plus,
  RotateCcw,
} from 'lucide-react';
import DailyTaskItem from './DailyTaskItem';
import RevisionReviewActions from '../RevisionReviewActions';
import { formatMinutesCompact } from '../revision/revisionConstants';
import { getLocalDateString } from '../../services/plannerService';

const shiftDateString = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const next = new Date(y, m - 1, d + deltaDays);
  return getLocalDateString(next);
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function DailyPlannerView({
  dailySummary,
  selectedDate,
  onChangeDate,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onUpdateActualMinutes,
  dsaRevisions = [],
  onMarkDsaRevised,
}) {
  const todayStr = getLocalDateString();
  const isToday = selectedDate === todayStr;

  const stats = dailySummary || {
    date: selectedDate,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    plannedMinutes: 0,
    actualMinutes: 0,
    completionPct: 0,
    tasks: [],
  };

  const tasks = stats.tasks || [];

  return (
    <div className="space-y-6">
      {/* Header & Date Switcher */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            <CalendarDays size={14} />
            <span>{isToday ? "Today's Plan" : 'Scheduled Plan'}</span>
          </div>
          <h2 className="mt-1 text-xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {formatDisplayDate(selectedDate)}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateString(selectedDate, -1))}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10"
              aria-label="Previous day"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(todayStr)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                isToday
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateString(selectedDate, 1))}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10"
              aria-label="Next day"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
          >
            <Plus size={15} />
            Add Study Task
          </button>
        </div>
      </div>

      {/* Daily Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Tasks', value: stats.totalTasks },
          { label: 'Completed', value: stats.completedTasks },
          { label: 'Pending', value: stats.pendingTasks },
          { label: 'Planned Time', value: formatMinutesCompact(stats.plannedMinutes) },
          { label: 'Actual Time', value: formatMinutesCompact(stats.actualMinutes) },
          { label: 'Completion', value: `${stats.completionPct}%` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]"
          >
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              {item.label}
            </p>
            <p className="mt-1 text-xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Animated Daily Progress Bar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="font-bold text-zinc-700 dark:text-zinc-200">
            Daily Execution Progress
          </span>
          <span className="font-black text-blue-600 dark:text-blue-400">
            {stats.completedTasks}/{stats.totalTasks} tasks ({stats.completionPct}%)
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
          <motion.div
            initial={false}
            animate={{ width: `${stats.completionPct}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="h-full rounded-full"
            style={{
              background:
                stats.completionPct === 100 && stats.totalTasks > 0
                  ? '#10b981'
                  : 'linear-gradient(90deg, #3b82f6, #60a5fa)',
            }}
          />
        </div>
      </div>

      {/* Task Checklist */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListTodo size={17} className="text-blue-500" />
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Study Checklist
            </h3>
          </div>
          {stats.completedTasks > 0 && stats.completedTasks === stats.totalTasks && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 size={13} /> All tasks completed!
            </span>
          )}
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-8 text-center dark:border-white/10 dark:bg-white/[0.02]">
            <Clock size={28} className="mx-auto mb-2.5 text-zinc-400" />
            <h4 className="text-sm font-black text-zinc-800 dark:text-zinc-200">
              No study tasks planned for {isToday ? 'today' : selectedDate}
            </h4>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Link a topic from your syllabus, estimate a duration, and check it off as you study.
            </p>
            <button
              type="button"
              onClick={onAddTask}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus size={14} /> Plan First Task
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {tasks.map((task) => (
                <DailyTaskItem
                  key={task._id}
                  task={task}
                  onToggle={onToggleTask}
                  onEdit={onEditTask}
                  onDelete={onDeleteTask}
                  onUpdateActualMinutes={onUpdateActualMinutes}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Existing DSA Recall Queue preserved cleanly below */}
      {dsaRevisions.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-3 flex items-center gap-2">
            <RotateCcw size={16} className="text-blue-500" />
            <h3 className="text-sm font-black text-zinc-900 dark:text-white">
              Scheduled DSA Recall Items ({dsaRevisions.length})
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {dsaRevisions.map((rev) => (
              <div
                key={rev._id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  {rev.problemName || rev.topic}
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {rev.skill} · {rev.nextReviewAt ? new Date(rev.nextReviewAt).toLocaleDateString() : 'Unscheduled'}
                </p>
                <RevisionReviewActions
                  compact
                  onSubmit={(rating, minutes) =>
                    onMarkDsaRevised(rev._id, rev.problemName || rev.topic, rating, minutes)
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
