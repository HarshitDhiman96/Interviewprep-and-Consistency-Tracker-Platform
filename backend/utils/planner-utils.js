const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function resolveLocalDate(input) {
  if (typeof input === 'string' && DATE_REGEX.test(input.trim())) {
    const [y, m, d] = input.trim().split('-').map(Number);
    const candidate = new Date(y, m - 1, d);
    if (
      candidate.getFullYear() === y &&
      candidate.getMonth() === m - 1 &&
      candidate.getDate() === d
    ) {
      return input.trim();
    }
  }
  return formatLocalDate(new Date());
}

function getMondayToSundayWeekDates(localDateStr) {
  const [y, m, d] = resolveLocalDate(localDateStr).split('-').map(Number);
  const anchor = new Date(y, m - 1, d);
  const dayOfWeek = anchor.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(y, m - 1, d + diffToMonday);
  const dates = [];

  for (let i = 0; i < 7; i += 1) {
    const current = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    dates.push({
      date: formatLocalDate(current),
      dayLabel: DAY_NAMES_SHORT[i],
    });
  }

  return dates;
}

module.exports = {
  DATE_REGEX,
  formatLocalDate,
  resolveLocalDate,
  getMondayToSundayWeekDates,
};
