const dayFormat = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'full',
  timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('es-CL', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function civilDate(date: string) {
  return new Date(date + 'T12:00:00Z');
}

export function isCivilDate(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000')
  )
    return false;
  const date = civilDate(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function dayLabel(day: string) {
  return dayFormat.format(civilDate(day));
}

export function monthLabel(month: string) {
  return monthFormat.format(civilDate(month + '-01'));
}

export function daysInMonth(month: string) {
  const date = civilDate(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.getUTCDate();
}

export function dayInMonth(month: string, day: number) {
  return month + '-' + String(day).padStart(2, '0');
}

export function localToday(date = new Date()) {
  const month =
    String(date.getFullYear()).padStart(4, '0') +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0');
  return dayInMonth(month, date.getDate());
}

export function shiftMonth(day: string, step: number) {
  const current = civilDate(day);
  const total =
    (current.getUTCFullYear() - 1) * 12 + current.getUTCMonth() + step;
  if (total < 0 || total >= 9999 * 12) return null;
  const month =
    String(Math.floor(total / 12) + 1).padStart(4, '0') +
    '-' +
    String((total % 12) + 1).padStart(2, '0');
  return dayInMonth(month, Math.min(current.getUTCDate(), daysInMonth(month)));
}

export function offsetLabel(seconds: number) {
  const absolute = Math.abs(seconds);
  const hours = String(Math.floor(absolute / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((absolute % 3600) / 60)).padStart(2, '0');
  const extra = absolute % 60;
  return (
    'UTC' +
    (seconds < 0 ? '−' : '+') +
    hours +
    ':' +
    minutes +
    (extra ? ':' + String(extra).padStart(2, '0') : '')
  );
}
