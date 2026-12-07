import { motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Target,
} from 'lucide-react';
import { formatMinutesCompact } from '../revision/revisionConstants';

export default function WeeklyProgressView({ weeklyData, onOpenTopicById }) {
  const data = weeklyData || {
    weekStart: '',
    weekEnd: '',
    days: [],
    weeklyTotalTasks: 0,
    weeklyCompletedTasks: 0,
    weeklyPlannedMinutes: 0,
    weeklyActualMinutes: 0,
    weeklyActualHours: 0,
    weeklyCompletionPct: 0,
    mostRevisedTopics: [],
    attentionTopics: [],
  };

  const maxDayMinutes = Math.max(
    ...(data.days || []).map((d) => Math.max(d.actualMinutes || 0, d.plannedMinutes || 0)),
    30
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Weekly Completion
            </span>
            <Target size={14} className="text-blue-500" />
          </div>
          <p className="text-2xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {data.weeklyCompletionPct}%
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Study Hours
            </span>
            <Clock size={14} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {data.weeklyActualHours}h
          </p>
          <p className="text-[11px] text-zinc-400">
            {formatMinutesCompact(data.weeklyActualMinutes)} actual
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Completed Tasks
            </span>
            <CheckCircle2 size={14} className="text-blue-500" />
          </div>
          <p className="text-2xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {data.weeklyCompletedTasks}/{data.weeklyTotalTasks}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Planned Time
            </span>
            <BarChart3 size={14} className="text-amber-500" />
          </div>
          <p className="text-2xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {formatMinutesCompact(data.weeklyPlannedMinutes)}
          </p>
        </div>
      </div>

      {/* Mon-Sun Chart + Day Breakdown */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Monday – Sunday Activity
            </h3>
            {data.weekStart && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {data.weekStart} to {data.weekEnd}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Actual study time
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-300 dark:bg-white/20" /> Planned
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4">
          {(data.days || []).map((day) => {
            const actualHeightPct = Math.round((day.actualMinutes / maxDayMinutes) * 100);
            const plannedHeightPct = Math.round((day.plannedMinutes / maxDayMinutes) * 100);
            return (
              <div key={day.date} className="flex flex-col items-center gap-2">
                <div className="relative flex h-40 w-full items-end justify-center gap-1 rounded-xl bg-zinc-100/80 p-2 dark:bg-white/[0.03]">
                  {/* Planned bar */}
                  <div
                    title={`Planned: ${formatMinutesCompact(day.plannedMinutes)}`}
                    className="w-2.5 rounded-t-md bg-zinc-300/80 transition-all dark:bg-white/15"
                    style={{ height: `${Math.max(plannedHeightPct, day.plannedMinutes > 0 ? 6 : 0)}%` }}
                  />
                  {/* Actual bar */}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(actualHeightPct, day.actualMinutes > 0 ? 8 : 0)}%` }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    title={`Actual: ${formatMinutesCompact(day.actualMinutes)} (${day.completedTasks}/${day.totalTasks} tasks)`}
                    className="w-3 rounded-t-md bg-blue-600 dark:bg-blue-500"
                  />
                </div>
                <div className="text-center">
                  <p className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                    {day.dayLabel}
                  </p>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    {day.completedTasks}/{day.totalTasks}
                  </p>
                  <p className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                    {day.actualMinutes > 0 ? formatMinutesCompact(day.actualMinutes) : '—'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Most Revised & Needs Attention */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-3 flex items-center gap-2">
            <Flame size={16} className="text-blue-500" />
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Most Revised Topics This Week
            </h3>
          </div>
          {data.mostRevisedTopics?.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Complete topic-linked tasks this week to see your top focus areas here.
            </p>
          ) : (
            <div className="space-y-2">
              {data.mostRevisedTopics.map((item) => (
                <button
                  key={item.topicId}
                  type="button"
                  onClick={() => onOpenTopicById && onOpenTopicById(item.topicId)}
                  className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-left transition hover:border-blue-400 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {item.categoryName} · {item.status}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-black text-blue-600 dark:text-blue-400">
                      {item.sessions} {item.sessions === 1 ? 'session' : 'sessions'}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatMinutesCompact(item.minutes)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-3 flex items-center gap-2">
            <AlertCircle size={16} className="text-amber-500" />
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Topics Needing Attention
            </h3>
          </div>
          {data.attentionTopics?.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No overdue or low-confidence topics flagged right now.
            </p>
          ) : (
            <div className="space-y-2">
              {data.attentionTopics.map((item) => (
                <button
                  key={item.topicId}
                  type="button"
                  onClick={() => onOpenTopicById && onOpenTopicById(item.topicId)}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/50 px-3.5 py-2.5 text-left transition hover:border-amber-400 dark:border-amber-500/20 dark:bg-amber-500/[0.06]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {item.categoryName} · Confidence {item.confidence}/5
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    {item.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
