import { prepareCsrf } from '@/features/auth/api';
import { isHistoryName } from '@/features/history/historyName';
import type { MedicationFields } from '@/features/medications/api';
import { AccessError, http, object } from '@/shared/http';
import { dayInMonth, daysInMonth, isCivilDate } from './dates';

export const calendarPath = '/calendario';
const root = '/api/calendar/';
const uuidPattern = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const utcInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}
function isVersion(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 2147483647
  );
}
function invalid(): never {
  throw new AccessError(
    'No se pudo interpretar la respuesta de Calendario.',
    'invalid_response',
  );
}

export function calendarAccount(owner: number) {
  return { 'X-Calendar-Account': String(owner) };
}

function scheduleContract(owner: number) {
  return { ...calendarAccount(owner), 'X-Medlink-Calendar-Contract': '2' };
}

export function isClockTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export type MedicationSchedule =
  | { mode: 'untimed' }
  | { mode: 'fixed'; fixed_times: string[] }
  | { mode: 'interval'; interval_hours: number; first_time: string };

export type ScheduleChange = {
  effective_date: string;
  schedule: MedicationSchedule;
  time_zone?: string;
};

export type PeriodDates = { start_date: string; end_date: string | null };
export type PeriodInput = PeriodDates & {
  schedule: MedicationSchedule;
  time_zone: string;
} & (
    | { medication_id: string; new_medication?: never }
    | { new_medication: MedicationFields; medication_id?: never }
  );
type Intake = {
  local_date: string;
  time_zone: string;
  taken: boolean;
  occurrence_key: string;
};
type Command = { owner: number; id: string };
export type CalendarCommand = Command &
  (
    | { action: 'create'; fields: PeriodInput }
    | { action: 'edit'; period: string; version: number; fields: PeriodDates }
    | {
        action: 'schedule';
        period: string;
        version: number;
        fields: ScheduleChange;
      }
    | { action: 'intake'; period: string; version: number; fields: Intake }
  );

export type DayIndicator = {
  date: string;
  has_appointments: boolean;
  has_medications: boolean;
};
type Appointment = {
  id: string;
  title: string;
  local_time: string | null;
  time_zone: string;
  is_past: boolean;
};
export type DailyMedication = PeriodDates & {
  period_id: string;
  version: number;
  name: string;
  treatment_name: string | null;
  archived: boolean;
  time_zone: string | null;
  today: string;
  schedule: MedicationSchedule | null;
  intakes: DailyIntake[];
};
export type DailyIntake = {
  occurrence_key: string;
  local_time: string | null;
  utc_offset_seconds: number | null;
  status: 'scheduled' | 'unrecorded' | 'taken';
  recorded_at: string | null;
};
export type CalendarReceipt = { ambiguityOffset: number | null };
export type CalendarDay = {
  date: string;
  today: string;
  appointments: Appointment[];
  medications: DailyMedication[];
};

function isText(value: unknown, limit: number): value is string {
  return (
    typeof value === 'string' && value.length > 0 && [...value].length <= limit
  );
}

export async function readCalendarMonth(
  owner: number,
  month: string,
  signal: AbortSignal,
) {
  const { data, status } = await http(
    root + 'month/?' + new URLSearchParams({ month }),
    undefined,
    undefined,
    signal,
    calendarAccount(owner),
  );
  if (
    status !== 200 ||
    !object(data) ||
    data.month !== month ||
    !Array.isArray(data.days) ||
    data.days.length !== daysInMonth(month)
  )
    return invalid();
  return data.days.map((value: unknown, index): DayIndicator => {
    if (
      !object(value) ||
      value.date !== dayInMonth(month, index + 1) ||
      typeof value.has_appointments !== 'boolean' ||
      typeof value.has_medications !== 'boolean'
    )
      return invalid();
    return {
      date: value.date,
      has_appointments: value.has_appointments,
      has_medications: value.has_medications,
    };
  });
}

function appointment(value: unknown, day: string): Appointment {
  if (
    !object(value) ||
    !isUuid(value.id) ||
    !isText(value.title, 160) ||
    value.local_date !== day ||
    !isText(value.time_zone, 128) ||
    typeof value.is_past !== 'boolean' ||
    (value.local_time !== null &&
      (typeof value.local_time !== 'string' ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.local_time)))
  )
    return invalid();
  const { id, title, local_time, time_zone, is_past } = value;
  return { id, title, local_time, time_zone, is_past };
}

function offset(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' &&
      Number.isInteger(value) &&
      Math.abs(value) < 86400)
  );
}

function readSchedule(value: unknown): MedicationSchedule {
  if (!object(value)) return invalid();
  if (value.mode === 'untimed') return { mode: 'untimed' };
  if (
    value.mode === 'fixed' &&
    Array.isArray(value.fixed_times) &&
    value.fixed_times.length > 0 &&
    value.fixed_times.length <= 1440 &&
    value.fixed_times.every(isClockTime) &&
    new Set(value.fixed_times).size === value.fixed_times.length
  )
    return { mode: 'fixed', fixed_times: value.fixed_times };
  if (
    value.mode === 'interval' &&
    isVersion(value.interval_hours) &&
    isClockTime(value.first_time) &&
    isCivilDate(value.first_date)
  )
    return {
      mode: 'interval',
      interval_hours: value.interval_hours,
      first_time: value.first_time,
    };
  return invalid();
}

function intake(
  value: unknown,
  day: string,
  today: string,
  archived: boolean,
): DailyIntake {
  if (!object(value)) return invalid();
  const {
    occurrence_key,
    local_time,
    utc_offset_seconds,
    status,
    recorded_at,
  } = value;
  if (typeof occurrence_key !== 'string' || !offset(utc_offset_seconds))
    return invalid();
  if (occurrence_key === 'untimed') {
    if (local_time !== null || utc_offset_seconds !== null) return invalid();
  } else if (!isClockTime(local_time)) {
    return invalid();
  } else if (occurrence_key.startsWith('interval:')) {
    const instant = occurrence_key.slice('interval:'.length);
    if (
      !utcInstant.test(instant) ||
      !Number.isFinite(Date.parse(instant)) ||
      utc_offset_seconds === null
    )
      return invalid();
  } else if (
    occurrence_key !== 'fixed:' + local_time ||
    utc_offset_seconds !== null
  ) {
    return invalid();
  }
  if (status === 'taken') {
    if (
      typeof recorded_at !== 'string' ||
      !utcInstant.test(recorded_at) ||
      !Number.isFinite(Date.parse(recorded_at))
    )
      return invalid();
  } else if (
    archived ||
    recorded_at !== null ||
    (status !== 'scheduled' && status !== 'unrecorded') ||
    status !== (day > today ? 'scheduled' : 'unrecorded')
  ) {
    return invalid();
  }
  return {
    occurrence_key,
    local_time,
    utc_offset_seconds,
    status,
    recorded_at,
  };
}

function medication(value: unknown, day: string): DailyMedication {
  if (
    !object(value) ||
    !isUuid(value.period_id) ||
    !isVersion(value.version) ||
    !isHistoryName(value.name) ||
    (value.treatment_name !== null && !isHistoryName(value.treatment_name)) ||
    !isCivilDate(value.start_date) ||
    value.start_date > day ||
    (value.end_date !== null &&
      (!isCivilDate(value.end_date) || value.end_date < day)) ||
    typeof value.archived !== 'boolean' ||
    (value.time_zone !== null && !isText(value.time_zone, 128)) ||
    !isCivilDate(value.today) ||
    !Array.isArray(value.intakes)
  )
    return invalid();
  const {
    period_id,
    version,
    name,
    treatment_name,
    start_date,
    end_date,
    archived,
    time_zone,
    today,
  } = value;
  const intakes = value.intakes.map((entry: unknown) =>
    intake(entry, day, today, archived),
  );
  if (
    new Set(intakes.map((item) => item.occurrence_key)).size !==
      intakes.length ||
    (archived && (value.schedule !== null || intakes.length === 0))
  )
    return invalid();
  return {
    period_id,
    version,
    name,
    treatment_name,
    start_date,
    end_date,
    archived,
    time_zone,
    today,
    schedule: archived ? null : readSchedule(value.schedule),
    intakes,
  };
}

export async function readCalendarDay(
  owner: number,
  date: string,
  timeZone: string,
  signal: AbortSignal,
): Promise<CalendarDay> {
  const { data, status } = await http(
    root + 'day/?' + new URLSearchParams({ date, time_zone: timeZone }),
    undefined,
    undefined,
    signal,
    scheduleContract(owner),
  );
  if (
    status !== 200 ||
    !object(data) ||
    data.date !== date ||
    !isCivilDate(data.today) ||
    !Array.isArray(data.appointments) ||
    !Array.isArray(data.medications)
  )
    return invalid();
  const today = data.today;
  const appointments = data.appointments.map((value: unknown) =>
    appointment(value, date),
  );
  const medications = data.medications.map((value: unknown) =>
    medication(value, date),
  );
  if (
    new Set(appointments.map((item) => item.id.toLowerCase())).size !==
      appointments.length ||
    new Set(medications.map((item) => item.period_id.toLowerCase())).size !==
      medications.length
  )
    return invalid();
  return { date, today, appointments, medications };
}

function receipt(value: unknown, command: CalendarCommand): CalendarReceipt {
  if (
    !object(value) ||
    value.operation_id !== command.id ||
    value.action !== command.action ||
    !isUuid(value.period_id) ||
    !isVersion(value.resulting_version) ||
    !offset(value.ambiguity_offset) ||
    (command.action === 'intake' &&
      (value.occurrence_key !== command.fields.occurrence_key ||
        value.local_date !== command.fields.local_date)) ||
    (command.action === 'create'
      ? value.resulting_version !== 1
      : value.period_id !== command.period ||
        ![command.version, command.version + 1].includes(
          value.resulting_version,
        ))
  )
    return invalid();
  return { ambiguityOffset: value.ambiguity_offset };
}

async function withDeadline<T>(
  signal: AbortSignal,
  run: (inner: AbortSignal) => Promise<T>,
) {
  return run(AbortSignal.any([signal, AbortSignal.timeout(15_000)]));
}

export async function submitCalendar(
  command: CalendarCommand,
  csrf: string,
  signal: AbortSignal,
) {
  const periods = root + 'medication-periods/';
  const existing = command.action !== 'create';
  const path = existing
    ? periods + encodeURIComponent(command.period) + '/'
    : periods;
  const { data, status } = await withDeadline(signal, (inner) =>
    http(
      command.action === 'intake' || command.action === 'schedule'
        ? path + command.action + '/'
        : path,
      {
        ...command.fields,
        operation_id: command.id,
        ...(existing ? { version: command.version } : {}),
      },
      csrf,
      inner,
      scheduleContract(command.owner),
    ),
  );
  if (status !== 200 && (existing || status !== 201)) return invalid();
  return receipt(data, command);
}

export async function recoverCalendar(
  command: CalendarCommand,
  signal: AbortSignal,
) {
  const { data, status } = await withDeadline(signal, (inner) =>
    http(
      root + 'operations/' + encodeURIComponent(command.id) + '/',
      undefined,
      undefined,
      inner,
      scheduleContract(command.owner),
    ),
  );
  if (status !== 200) return invalid();
  return receipt(data, command);
}

export function renewCalendarCsrf(signal: AbortSignal) {
  return withDeadline(signal, prepareCsrf);
}
