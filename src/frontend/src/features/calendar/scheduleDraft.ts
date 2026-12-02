import { isClockTime, type MedicationSchedule } from './api';

type Hour = { id: number; value: string };
export type ScheduleDraft = {
  mode: MedicationSchedule['mode'];
  hours: Hour[];
  interval: string;
  first: string;
};

export function scheduleDraft(
  schedule?: MedicationSchedule | null,
): ScheduleDraft {
  return {
    mode: schedule?.mode ?? 'untimed',
    hours:
      schedule?.mode === 'fixed'
        ? schedule.fixed_times.map((value, id) => ({ id, value }))
        : [{ id: 0, value: '' }],
    interval:
      schedule?.mode === 'interval' ? String(schedule.interval_hours) : '',
    first: schedule?.mode === 'interval' ? schedule.first_time : '',
  };
}

export function scheduleInput(draft: ScheduleDraft): MedicationSchedule | null {
  if (draft.mode === 'untimed') return { mode: 'untimed' };
  if (draft.mode === 'fixed') {
    const times = draft.hours.map(({ value }) => value);
    return times.length &&
      times.every(isClockTime) &&
      new Set(times).size === times.length
      ? { mode: 'fixed', fixed_times: [...times].sort() }
      : null;
  }
  const interval_hours = Number(draft.interval);
  return /^\d+$/.test(draft.interval) &&
    Number.isInteger(interval_hours) &&
    interval_hours > 0 &&
    interval_hours <= 2147483647 &&
    isClockTime(draft.first)
    ? { mode: 'interval', interval_hours, first_time: draft.first }
    : null;
}
