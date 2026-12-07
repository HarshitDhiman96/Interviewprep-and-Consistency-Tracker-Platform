import { useState } from 'react';

const RATINGS = [
  { value: 'again', label: 'Again' },
  { value: 'hard', label: 'Hard' },
  { value: 'good', label: 'Good' },
  { value: 'easy', label: 'Easy' },
];

export default function RevisionReviewActions({ onSubmit, compact = false }) {
  const [rating, setRating] = useState('good');
  const [minutes, setMinutes] = useState('5');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const timeSpentMinutes = Number(minutes);
    if (!Number.isInteger(timeSpentMinutes) || timeSpentMinutes < 1 || timeSpentMinutes > 1440) {
      setError('Enter 1–1440 minutes.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit(rating, timeSpentMinutes);
    } catch (submitError) {
      setError(submitError.message || 'Unable to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`mt-3 ${compact ? 'space-y-2' : 'space-y-3'}`}>
      <div>
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          How well did you recall it?
        </p>
        <div className="grid grid-cols-4 gap-1">
          {RATINGS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={rating === option.value}
              onClick={() => setRating(option.value)}
              className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-bold transition-colors ${
                rating === option.value
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300'
                  : 'border-zinc-200 text-zinc-500 hover:border-zinc-300 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/20'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          Time
          <input
            type="number"
            min="1"
            max="1440"
            step="1"
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            aria-label="Revision time in minutes"
            className="w-16 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 outline-none focus:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
          min
        </label>
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save review'}
        </button>
      </div>
      {error && <p role="alert" className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}
