export const TOPIC_STATUSES = [
  'Not Started',
  'Learning',
  'Needs Revision',
  'In Progress',
  'Comfortable',
  'Mastered',
];

export const STATUS_META = {
  'Not Started': {
    badgeClass: 'bg-zinc-200/70 text-zinc-700 border-zinc-300 dark:bg-white/5 dark:text-zinc-400 dark:border-white/10',
    dotColor: '#71717a',
    rank: 0,
  },
  Learning: {
    badgeClass: 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    dotColor: '#0ea5e9',
    rank: 1,
  },
  'Needs Revision': {
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotColor: '#f59e0b',
    rank: 2,
  },
  'In Progress': {
    badgeClass: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    dotColor: '#3b82f6',
    rank: 3,
  },
  Comfortable: {
    badgeClass: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
    dotColor: '#14b8a6',
    rank: 4,
  },
  Mastered: {
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotColor: '#10b981',
    rank: 5,
  },
};

export const CONFIDENCE_LABELS = {
  1: 'Shaky',
  2: 'Familiar',
  3: 'Decent',
  4: 'Solid',
  5: 'Confident',
};

export const formatMinutesCompact = (minutes) => {
  const total = Number(minutes) || 0;
  if (total <= 0) return '0m';
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
};

export const formatShortDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};
