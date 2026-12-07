import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import RevisionReviewActions from '../RevisionReviewActions';
import { STATUS_META } from './revisionConstants';

export default function RevisionOverviewView({
  summary,
  categories = [],
  topics = [],
  dsaRevisions = [],
  onMarkDsaRevised,
  onOpenTopic,
  onSwitchTab,
}) {
  const overall = summary?.overall || {
    totalTopics: 0,
    masteredCount: 0,
    comfortableCount: 0,
    inProgressCount: 0,
    learningCount: 0,
    needsRevisionCount: 0,
    notStartedCount: 0,
    completionPct: 0,
  };

  const categoryBreakdown = summary?.categoryBreakdown || [];

  const categoryNameMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(String(c._id), c.name));
    return map;
  }, [categories]);

  const parentIds = useMemo(
    () => new Set(topics.filter((t) => t.parentTopicId).map((t) => String(t.parentTopicId))),
    [topics]
  );

  const attentionTopics = useMemo(() => {
    return topics
      .filter((t) => !parentIds.has(String(t._id)))
      .filter(
        (t) =>
          t.status === 'Needs Revision' ||
          (t.status !== 'Mastered' && t.status !== 'Not Started' && (t.confidence || 1) <= 2)
      )
      .slice(0, 8);
  }, [topics, parentIds]);

  const activeProgressCount =
    (overall.inProgressCount || 0) +
    (overall.learningCount || 0) +
    (overall.comfortableCount || 0);

  const statCards = [
    { label: 'Total Topics', value: overall.totalTopics, icon: Layers, accent: '#3b82f6' },
    { label: 'Mastered', value: overall.masteredCount, icon: CheckCircle2, accent: '#10b981' },
    { label: 'In Progress', value: activeProgressCount, icon: Clock, accent: '#0ea5e9' },
    { label: 'Needs Revision', value: overall.needsRevisionCount, icon: AlertCircle, accent: '#f59e0b' },
    { label: 'Not Started', value: overall.notStartedCount, icon: Target, accent: '#71717a' },
  ];

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  {card.label}
                </span>
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{ background: `${card.accent}1f` }}
                >
                  <Icon size={14} style={{ color: card.accent }} />
                </div>
              </div>
              <p className="text-2xl font-black text-zinc-950 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Overall Completion Bar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Overall Syllabus Progress
            </p>
            <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
              {overall.masteredCount} mastered · {overall.comfortableCount} comfortable · {overall.totalTopics} total topics
            </p>
          </div>
          <span className="text-2xl font-black text-blue-600 dark:text-blue-400" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {overall.completionPct}%
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${overall.completionPct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
          />
        </div>
      </div>

      {/* Category Progress + Needs Attention */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Category-wise Progress
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('topics')}
              className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              Browse All Topics
            </button>
          </div>
          <div className="space-y-3.5">
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No categories found yet.
              </p>
            ) : (
              categoryBreakdown.map((cat) => (
                <div key={cat.categoryId}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">{cat.name}</span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {cat.masteredCount}/{cat.totalTopics} mastered · <strong className="text-zinc-900 dark:text-white">{cat.completionPct}%</strong>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${cat.completionPct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Topics Needing Attention
            </h3>
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Needs Revision or low confidence
            </span>
          </div>

          {attentionTopics.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center dark:border-white/10">
              <Sparkles size={22} className="mx-auto mb-2 text-blue-500" />
              <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                No urgent weak topics flagged
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Mark topics as &ldquo;Needs Revision&rdquo; or rate confidence 1–2 in All Topics to track weak spots here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {attentionTopics.map((topic) => {
                const st = STATUS_META[topic.status] || STATUS_META['Not Started'];
                return (
                  <button
                    key={topic._id}
                    type="button"
                    onClick={() => onOpenTopic(topic)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-left transition hover:border-blue-400 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                        {topic.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {categoryNameMap.get(String(topic.categoryId)) || 'Category'} · Confidence {topic.confidence || 1}/5
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${st.badgeClass}`}>
                      {topic.status}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Preserved DSA Recall Queue */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <RotateCcw size={17} />
            </div>
            <div>
              <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                DSA Problem Recall Queue
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Auto-scheduled from your Dashboard DSA logs ({dsaRevisions.length} items)
              </p>
            </div>
          </div>
        </div>

        {dsaRevisions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center dark:border-white/10">
            <BookOpenCheck size={24} className="mx-auto mb-2 text-zinc-400" />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              DSA problems you log on the Dashboard with a revision schedule will appear here for recall review.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {dsaRevisions.slice(0, 6).map((rev) => (
              <div
                key={rev._id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    {rev.skill || 'DSA'}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {rev.revisionCount || 1}x
                  </span>
                </div>
                <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                  {rev.problemName || rev.topic}
                  {rev.leetcodeNumber && (
                    <span className="ml-1.5 text-xs font-normal text-zinc-400">LC#{rev.leetcodeNumber}</span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {rev.nextReviewAt ? `Next review: ${new Date(rev.nextReviewAt).toLocaleDateString()}` : 'No review date'}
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
        )}
      </div>
    </div>
  );
}
