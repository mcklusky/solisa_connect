// Every date and time in the product is shown in the hospital's own time zone.
const TIME_ZONE = 'Africa/Accra';
const formatter = (options) => { const format = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...options }); return (value) => value ? format.format(new Date(value)) : ''; };

export const time = formatter({ hour: '2-digit', minute: '2-digit' });
export const date = formatter({ day: 'numeric', month: 'short', year: 'numeric' });
export const shortDate = formatter({ weekday: 'short', day: 'numeric', month: 'short' });
export const longDate = formatter({ weekday: 'long', day: 'numeric', month: 'long' });

const key = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
export const dayKey = (value) => key.format(new Date(value)); // 2026-12-31
export const minutesOfDay = (value) => { const [hours, minutes] = time(value).split(':').map(Number); return hours * 60 + minutes; };
export const daysBetween = (from, to) => Math.round((Date.parse(dayKey(to)) - Date.parse(dayKey(from))) / 86_400_000);

export function relativeDay(value, now = new Date()) { return { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[daysBetween(now, value)] || shortDate(value); }
// The same words inside a sentence: "Due today", "Due Sat 2 Jan".
export const inSentence = (text) => text.replace(/^(Yesterday|Today|Tomorrow|Just)/, (word) => word.toLowerCase());
export function when(value, now = new Date()) {
  const minutes = Math.floor((now - new Date(value)) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const days = daysBetween(value, now);
  return days === 0 ? time(value) : days === 1 ? `Yesterday, ${time(value)}` : days < 300 ? `${shortDate(value)}, ${time(value)}` : date(value);
}
export function duration(milliseconds) {
  const minutes = Math.max(0, Math.round(milliseconds / 60_000));
  return [minutes >= 60 && `${Math.floor(minutes / 60)} h`, (minutes % 60 || minutes < 60) && `${minutes % 60} min`].filter(Boolean).join(' ');
}
const dayMonth = formatter({ day: 'numeric', month: 'short' });
// 28 Dec 2026 to 3 Jan 2027 (7 days), or 18 Jan to 25 Jan 2027 (8 days)
export function dateRange(start, end) { const days = daysBetween(start, end) + 1; return `${start === end ? '' : `${start.slice(0, 4) === end.slice(0, 4) ? dayMonth(start) : date(start)} to `}${date(end)} (${plural(days, 'day')})`; }
export const fileSize = (bytes) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export const people = (count) => count === 1 ? '1 person' : `${count} people`;
// IN_PROGRESS or in_progress -> "In progress"
export const sentence = (value) => { const words = value.replaceAll('_', ' ').toLowerCase(); return words[0].toUpperCase() + words.slice(1); };
