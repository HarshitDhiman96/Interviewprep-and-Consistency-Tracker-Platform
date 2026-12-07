import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import RevisionReviewActions from './RevisionReviewActions';

// ── Helpers ───────────────────────────────────────────────────────────────────

const getDaysUntil = (date) => {
  if (!date) return null;
  const now = new Date();
  const target = new Date(date);
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return diff;
};

const getUrgencyColor = (days) => {
  if (days === null) return '#84adff';
  if (days < 0) return '#ef4444';   // overdue
  if (days === 0) return '#fd8b00'; // due today
  if (days <= 2) return '#f59e0b';  // due soon
  return '#10b981';                  // future
};

const getUrgencyLabel = (days) => {
  if (days === null) return '';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `In ${days}d`;
};

// ── Circular Wheel ────────────────────────────────────────────────────────────

function RevisionWheel({ total, overdue, dueSoon, upcoming }) {
  const radius = 54;
  const stroke = 10;
  const circumference = 2 * Math.PI * radius;
  const size = (radius + stroke) * 2;

  const overdueRatio = total > 0 ? overdue / total : 0;
  const dueSoonRatio = total > 0 ? dueSoon / total : 0;
  const upcomingRatio = total > 0 ? upcoming / total : 0;

  const overdueLen = overdueRatio * circumference;
  const dueSoonLen = dueSoonRatio * circumference;
  const upcomingLen = upcomingRatio * circumference;

  // Stacked arcs: rotate each segment after the previous
  const overdueOffset = circumference * 0.25; // start at top (90° offset)
  const dueSoonOffset = overdueOffset - overdueLen;
  const upcomingOffset = dueSoonOffset - dueSoonLen;

  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background circle */}
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-zinc-200 dark:text-white/10"
          />
          {/* Upcoming (green) */}
          {upcomingLen > 0 && (
            <circle
              cx={cx} cy={cy} r={radius}
              fill="none"
              stroke="#10b981"
              strokeWidth={stroke}
              strokeDasharray={`${upcomingLen} ${circumference - upcomingLen}`}
              strokeDashoffset={upcomingOffset}
              strokeLinecap="round"
            />
          )}
          {/* Due soon (amber) */}
          {dueSoonLen > 0 && (
            <circle
              cx={cx} cy={cy} r={radius}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={stroke}
              strokeDasharray={`${dueSoonLen} ${circumference - dueSoonLen}`}
              strokeDashoffset={dueSoonOffset}
              strokeLinecap="round"
            />
          )}
          {/* Overdue (red) */}
          {overdueLen > 0 && (
            <circle
              cx={cx} cy={cy} r={radius}
              fill="none"
              stroke="#ef4444"
              strokeWidth={stroke}
              strokeDasharray={`${overdueLen} ${circumference - overdueLen}`}
              strokeDashoffset={overdueOffset}
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {total}
          </span>
          <span className="text-[10px] font-bold text-zinc-500 dark:text-white/40 uppercase tracking-wider">
            due this week
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 justify-center">
        {overdue > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
            <span className="text-[11px] text-zinc-600 dark:text-zinc-300 font-semibold">{overdue} overdue</span>
          </div>
        )}
        {dueSoon > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
            <span className="text-[11px] text-zinc-600 dark:text-zinc-300 font-semibold">{dueSoon} due soon</span>
          </div>
        )}
        {upcoming > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[11px] text-zinc-600 dark:text-zinc-300 font-semibold">{upcoming} upcoming</span>
          </div>
        )}
        {total === 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-white/20 shrink-0" />
            <span className="text-[11px] text-zinc-500 font-semibold">No revisions due this week</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Revision Item Card ────────────────────────────────────────────────────────

function RevisionItem({ revision, onMark }) {
  const days = getDaysUntil(revision.nextReviewAt);
  const color = getUrgencyColor(days);
  const label = getUrgencyLabel(days);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      className="flex flex-wrap items-start gap-3 p-3 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20 transition-all"
    >
      <div
        className="w-2 h-2 rounded-full mt-2 shrink-0"
        style={{ background: color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
          {revision.problemName || revision.topic}
          {revision.leetcodeNumber && (
            <span className="ml-1 text-[10px] font-normal text-zinc-400 dark:text-white/30">
              LC#{revision.leetcodeNumber}
            </span>
          )}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {revision.difficulty && (
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-white/30">
              {revision.difficulty}
            </span>
          )}
          {label && (
            <span
              className="text-[10px] font-black"
              style={{ color }}
            >
              {label}
            </span>
          )}
          <span className="text-[10px] text-zinc-400 dark:text-white/30">
            {revision.attemptCount || 1} attempts · {revision.reviewCount || 0} reviews
          </span>
          {(revision.missedCount || 0) > 0 && (
            <span className="text-[10px] font-bold text-red-500">{revision.missedCount} missed</span>
          )}
        </div>
      </div>
      <span className="shrink-0 pt-1 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 size={16} />
      </span>
      <div className="basis-full pl-5">
        <RevisionReviewActions
          compact
          onSubmit={(rating, minutes) => onMark(revision._id, revision.problemName || revision.topic, rating, minutes)}
        />
      </div>
    </motion.div>
  );
}

// ── Main RevisionSidePanel ────────────────────────────────────────────────────

export default function RevisionSidePanel({ revisions = [], onMark, isOpen, onClose }) {
  const navigate = useNavigate();

  const stats = useMemo(() => {
    let overdue = 0, dueSoon = 0, upcoming = 0;
    let reviewCount = 0, goodReviews = 0, missedCount = 0, reviewMinutes = 0;

    revisions.forEach((r) => {
      const days = getDaysUntil(r.nextReviewAt);
      if (days === null || days < 0) overdue += days === null ? 0 : 1;
      else if (days <= 2) dueSoon += 1;
      else if (days <= 7) upcoming += 1;
      reviewCount += r.reviewHistory?.length || 0;
      goodReviews += (r.reviewHistory || []).filter((review) => ['good', 'easy'].includes(review.rating)).length;
      reviewMinutes += (r.reviewHistory || []).reduce((total, review) => total + (review.timeSpentMinutes || 0), 0);
      missedCount += r.missedCount || 0;
    });

    const total = overdue + dueSoon + upcoming;
    return {
      overdue,
      dueSoon,
      upcoming,
      total,
      queueTotal: revisions.length,
      reviewCount,
      missedCount,
      recallPct: reviewCount ? Math.round((goodReviews / reviewCount) * 100) : null,
      averageMinutes: reviewCount ? Math.round(reviewMinutes / reviewCount) : null,
    };
  }, [revisions]);

  // Sort: overdue first, then dueSoon, then upcoming
  const sorted = useMemo(() => {
    return [...revisions].sort((a, b) => {
      const da = getDaysUntil(a.nextReviewAt) ?? 999;
      const db = getDaysUntil(b.nextReviewAt) ?? 999;
      return da - db;
    });
  }, [revisions]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/20 dark:bg-black/40 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[380px] bg-white dark:bg-[#111] border-l border-zinc-200 dark:border-white/10 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                  <RotateCcw size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">Revision Queue</p>
                  <h2 className="text-lg font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {stats.queueTotal} {stats.queueTotal === 1 ? 'Problem' : 'Problems'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Wheel */}
            <div className="px-6 py-5 border-b border-zinc-100 dark:border-white/10">
              <RevisionWheel
                total={stats.total}
                overdue={stats.overdue}
                dueSoon={stats.dueSoon}
                upcoming={stats.upcoming}
              />
              <p className="mt-3 text-center text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {stats.reviewCount} reviews · {stats.missedCount} missed · {stats.recallPct === null ? 'No recall data yet' : `${stats.recallPct}% good recall`}
                {stats.averageMinutes !== null && ` · avg ${stats.averageMinutes} min`}
              </p>
            </div>

            {/* Notifications banner for overdue */}
            {stats.overdue > 0 && (
              <div className="mx-6 mt-4 flex items-start gap-3 p-3 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-red-700 dark:text-red-400">
                    {stats.overdue} overdue {stats.overdue === 1 ? 'question' : 'questions'}!
                  </p>
                  <p className="text-[11px] text-red-600 dark:text-red-400 opacity-80 mt-0.5">
                    You missed these scheduled revisions. Revise them now to stay on track.
                  </p>
                </div>
              </div>
            )}

            {stats.dueSoon > 0 && (
              <div className="mx-6 mt-3 flex items-start gap-3 p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                <Bell size={16} className="text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    {stats.dueSoon} due within 2 days
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 opacity-80 mt-0.5">
                    Plan your revision session today to avoid overdue items.
                  </p>
                </div>
              </div>
            )}

            {/* List */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
              <AnimatePresence mode="popLayout">
                {sorted.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-12 text-center"
                  >
                    <BookOpenCheck size={36} className="text-zinc-300 dark:text-white/20 mb-3" />
                    <p className="font-bold text-zinc-500 dark:text-zinc-400">Queue is clean! 🎉</p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                      Log a DSA problem and schedule it for revision to see it here.
                    </p>
                  </motion.div>
                ) : (
                  sorted.map((r) => (
                    <RevisionItem key={r._id} revision={r} onMark={onMark} />
                  ))
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-zinc-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => { navigate('/revision'); onClose(); }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
              >
                <BookOpenCheck size={16} />
                Full Revision Page
                <ChevronRight size={14} />
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
