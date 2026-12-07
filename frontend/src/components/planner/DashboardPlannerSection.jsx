import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  Layers,
  Plus,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  createStudyTask,
  deleteStudyTask,
  fetchPlannerDashboardSummary,
  getLocalDateString,
  toggleStudyTask,
  updateStudyTask,
} from '../../services/plannerService';
import { fetchLearningLibrary } from '../../services/learningService';
import DailyTaskItem from './DailyTaskItem';
import TaskModal from './TaskModal';
import ConfirmDialog from '../revision/ConfirmDialog';
import { formatMinutesCompact } from '../revision/revisionConstants';

export default function DashboardPlannerSection({ onToast }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const today = getLocalDateString();
      const [plannerRes, libRes] = await Promise.all([
        fetchPlannerDashboardSummary(today),
        fetchLearningLibrary(),
      ]);
      setSummary(plannerRes?.data || null);
      setCategories(libRes?.data?.categories || []);
      setTopics(libRes?.data?.topics || []);
    } catch (error) {
      if (onToast) onToast({ type: 'error', message: error.message });
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshSummary = useCallback(async () => {
    try {
      const plannerRes = await fetchPlannerDashboardSummary(getLocalDateString());
      setSummary(plannerRes?.data || null);
    } catch {
      // handled on primary mutation
    }
  }, []);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateStudyTask(editingTask._id, payload);
      if (onToast) onToast({ type: 'success', message: 'Task updated.' });
    } else {
      await createStudyTask(payload);
      if (onToast) onToast({ type: 'success', message: 'Task added to plan.' });
    }
    setEditingTask(null);
    await refreshSummary();
  };

  const handleToggleTask = async (task, completed) => {
    try {
      await toggleStudyTask(task._id, {
        completed,
        localDate: getLocalDateString(),
      });
      await refreshSummary();
      if (onToast) {
        onToast({
          type: 'success',
          message: completed ? `Completed "${task.title}"` : `Reopened "${task.title}"`,
        });
      }
    } catch (error) {
      if (onToast) onToast({ type: 'error', message: error.message });
    }
  };

  const handleUpdateActualMinutes = async (taskId, actualDuration) => {
    try {
      await updateStudyTask(taskId, { actualDuration });
      await refreshSummary();
    } catch (error) {
      if (onToast) onToast({ type: 'error', message: error.message });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudyTask(deleteTarget._id);
      setDeleteTarget(null);
      await refreshSummary();
      if (onToast) onToast({ type: 'success', message: 'Task deleted.' });
    } catch (error) {
      if (onToast) onToast({ type: 'error', message: error.message });
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !summary) {
    return (
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 animate-pulse">
        <div className="h-72 rounded-[32px] bg-zinc-200/60 dark:bg-white/5" />
        <div className="h-72 rounded-[32px] bg-zinc-200/60 dark:bg-white/5" />
        <div className="h-72 rounded-[32px] bg-zinc-200/60 dark:bg-white/5" />
      </div>
    );
  }

  const daily = summary?.daily || {
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    plannedMinutes: 0,
    actualMinutes: 0,
    completionPct: 0,
    tasks: [],
  };

  const weekly = summary?.weekly || {
    days: [],
    weeklyCompletionPct: 0,
    weeklyActualHours: 0,
    weeklyCompletedTasks: 0,
    weeklyTotalTasks: 0,
    mostRevisedTopics: [],
    attentionTopics: [],
  };

  const revOverview = summary?.revisionOverview || {
    overall: {
      totalTopics: 0,
      masteredCount: 0,
      comfortableCount: 0,
      inProgressCount: 0,
      learningCount: 0,
      needsRevisionCount: 0,
      notStartedCount: 0,
      completionPct: 0,
    },
    categoryBreakdown: [],
  };

  const overall = revOverview.overall;
  const activeCount =
    (overall.inProgressCount || 0) +
    (overall.learningCount || 0) +
    (overall.comfortableCount || 0);
  const maxWeekMinutes = Math.max(
    ...(weekly.days || []).map((d) => d.actualMinutes || 0),
    30
  );

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* 1. Daily Progress Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col rounded-[32px] p-6 md:p-7"
          style={{ background: 'var(--surface-container)' }}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <CalendarCheck2 size={18} />
              </div>
              <div>
                <h3 className="text-lg font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Daily Progress
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {daily.completedTasks}/{daily.totalTasks} completed · Planned {formatMinutesCompact(daily.plannedMinutes)} vs Actual {formatMinutesCompact(daily.actualMinutes)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              <Plus size={14} /> Add
            </button>
          </div>

          {/* Animated Daily Progress Bar */}
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-500 dark:text-zinc-400">Today&apos;s completion</span>
              <span className="font-black text-blue-600 dark:text-blue-400">{daily.completionPct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/10">
              <motion.div
                initial={false}
                animate={{ width: `${daily.completionPct}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                className="h-full rounded-full"
                style={{
                  background:
                    daily.completionPct === 100 && daily.totalTasks > 0
                      ? '#10b981'
                      : 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                }}
              />
            </div>
          </div>

          {/* Today's Tasks */}
          <div className="flex-1 space-y-2 max-h-72 overflow-y-auto pr-1">
            {daily.tasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-5 text-center dark:border-white/10">
                <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  No tasks scheduled for today yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  className="mt-2.5 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                >
                  + Quick-add a revision task
                </button>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {daily.tasks.map((task) => (
                  <DailyTaskItem
                    key={task._id}
                    task={task}
                    compact
                    onToggle={handleToggleTask}
                    onEdit={(t) => {
                      setEditingTask(t);
                      setTaskModalOpen(true);
                    }}
                    onDelete={(t) => setDeleteTarget(t)}
                    onUpdateActualMinutes={handleUpdateActualMinutes}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/revision')}
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 py-2 text-xs font-bold text-zinc-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:text-zinc-300"
          >
            Open Full Daily Planner <ArrowRight size={13} />
          </button>
        </motion.div>

        {/* 2. Weekly Progress Card (Mon-Sun) */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col rounded-[32px] p-6 md:p-7"
          style={{ background: 'var(--surface-container)' }}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <BarChart3 size={18} />
              </div>
              <div>
                <h3 className="text-lg font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Weekly Progress
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Mon–Sun · {weekly.weeklyActualHours}h studied · {weekly.weeklyCompletedTasks}/{weekly.weeklyTotalTasks} tasks
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-emerald-500/10 px-2.5 py-1 text-xs font-black text-emerald-600 dark:text-emerald-400">
              {weekly.weeklyCompletionPct}%
            </span>
          </div>

          {/* Mon-Sun mini activity bars */}
          <div className="mb-4 grid grid-cols-7 gap-1.5 rounded-2xl bg-zinc-100/70 p-3 dark:bg-white/[0.03]">
            {(weekly.days || []).map((day) => {
              const heightPct = Math.round(((day.actualMinutes || 0) / maxWeekMinutes) * 100);
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end justify-center rounded-lg bg-zinc-200/70 p-1 dark:bg-white/5">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(heightPct, day.actualMinutes > 0 ? 10 : 0)}%` }}
                      transition={{ duration: 0.45 }}
                      className="w-full rounded-md bg-blue-600 dark:bg-blue-500"
                      title={`${day.dayLabel}: ${formatMinutesCompact(day.actualMinutes)} (${day.completedTasks}/${day.totalTasks})`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-zinc-100/70 p-3 dark:bg-white/[0.03]">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Most Revised
              </p>
              {weekly.mostRevisedTopics.length === 0 ? (
                <p className="text-xs text-zinc-400">No topic sessions this week.</p>
              ) : (
                <ul className="space-y-1">
                  {weekly.mostRevisedTopics.slice(0, 3).map((item) => (
                    <li key={item.topicId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-zinc-800 dark:text-zinc-200">{item.title}</span>
                      <span className="shrink-0 font-bold text-blue-600 dark:text-blue-400">{item.sessions}x</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-zinc-100/70 p-3 dark:bg-white/[0.03]">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Needs Attention
              </p>
              {weekly.attentionTopics.length === 0 ? (
                <p className="text-xs text-zinc-400">All clear right now.</p>
              ) : (
                <ul className="space-y-1">
                  {weekly.attentionTopics.slice(0, 3).map((item) => (
                    <li key={item.topicId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-zinc-800 dark:text-zinc-200">{item.title}</span>
                      <span className="shrink-0 text-[10px] font-bold text-amber-600 dark:text-amber-400">{item.confidence}/5</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </motion.div>

        {/* 3. Revision Overview Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col rounded-[32px] p-6 md:p-7"
          style={{ background: 'var(--surface-container)' }}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <Layers size={18} />
              </div>
              <div>
                <h3 className="text-lg font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Revision Overview
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {overall.totalTopics} total topics · {overall.completionPct}% syllabus coverage
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/revision')}
              className="rounded-xl border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-blue-400 dark:border-white/10 dark:text-zinc-300"
            >
              Syllabus
            </button>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Mastered', val: overall.masteredCount, color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Active', val: activeCount, color: 'text-blue-600 dark:text-blue-400' },
              { label: 'Needs Rev', val: overall.needsRevisionCount, color: 'text-amber-600 dark:text-amber-400' },
              { label: 'Unstarted', val: overall.notStartedCount, color: 'text-zinc-500 dark:text-zinc-400' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-zinc-100/80 p-2.5 text-center dark:bg-white/[0.04]">
                <p className={`text-base font-black ${stat.color}`}>{stat.val}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <div className="flex-1 space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {revOverview.categoryBreakdown.map((cat) => (
              <div key={cat.categoryId}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                    <BookOpen size={12} className="text-blue-500" />
                    {cat.name}
                  </span>
                  <span className="font-bold text-zinc-600 dark:text-zinc-400">
                    {cat.completionPct}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${cat.completionPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <TaskModal
        isOpen={taskModalOpen}
        initialTask={editingTask}
        categories={categories}
        topics={topics}
        defaultDate={getLocalDateString()}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="This removes the task from your planner and reverses any completion log tied to it."
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
