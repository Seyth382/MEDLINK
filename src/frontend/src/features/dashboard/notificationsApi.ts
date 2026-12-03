import {
  parseAppointmentSummary,
  type AppointmentSummary,
} from '@/features/appointments/api';
import { isClockTime, isUuid } from '@/features/calendar/api';
import { isCivilDate } from '@/features/calendar/dates';
import { AccessError, http, object } from '@/shared/http';

export type MedicationReminder = {
  period_id: string;
  occurrence_key: string;
  local_date: string;
  local_time: string | null;
  time_zone: string;
  name: string;
  treatment_name: string | null;
  utc_offset_seconds: number | null;
};

export type Notifications = {
  appointments: AppointmentSummary[];
  medications: MedicationReminder[];
  refreshAfter: number;
};

function invalid() {
  return new AccessError(
    'No se pudieron interpretar las notificaciones.',
    'invalid_response',
  );
}

export function medicationReminderKey(item: MedicationReminder) {
  return `${item.period_id}:${item.local_date}:${item.occurrence_key}`;
}

function parseMedicationReminder(value: unknown): MedicationReminder {
  if (
    !object(value) ||
    !isUuid(value.period_id) ||
    !isCivilDate(value.local_date) ||
    (value.local_time !== null && !isClockTime(value.local_time)) ||
    typeof value.occurrence_key !== 'string' ||
    value.occurrence_key.length === 0 ||
    value.occurrence_key.length > 32 ||
    typeof value.time_zone !== 'string' ||
    value.time_zone.length === 0 ||
    value.time_zone.length > 128 ||
    typeof value.name !== 'string' ||
    value.name.length === 0 ||
    (value.treatment_name !== null &&
      typeof value.treatment_name !== 'string') ||
    (value.utc_offset_seconds !== null &&
      (typeof value.utc_offset_seconds !== 'number' ||
        !Number.isInteger(value.utc_offset_seconds) ||
        Math.abs(value.utc_offset_seconds) >= 86400))
  )
    throw invalid();
  return {
    period_id: value.period_id,
    occurrence_key: value.occurrence_key,
    local_date: value.local_date,
    local_time: value.local_time,
    time_zone: value.time_zone,
    name: value.name,
    treatment_name: value.treatment_name,
    utc_offset_seconds: value.utc_offset_seconds,
  };
}

export async function readNotifications(owner: number, signal: AbortSignal) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const params = new URLSearchParams({ time_zone: timeZone });
  const { data, status } = await http(
    `/api/notifications/?${params}`,
    undefined,
    undefined,
    signal,
    { 'X-Notifications-Account': String(owner) },
  );
  if (
    status !== 200 ||
    !object(data) ||
    !Array.isArray(data.appointments) ||
    !Array.isArray(data.medications) ||
    typeof data.refresh_after_ms !== 'number' ||
    !Number.isInteger(data.refresh_after_ms) ||
    data.refresh_after_ms < 1 ||
    data.refresh_after_ms > 60_000
  )
    throw invalid();
  const appointments = data.appointments.map(parseAppointmentSummary);
  const medications = data.medications.map(parseMedicationReminder);
  if (
    new Set(appointments.map((item) => item.id)).size !== appointments.length ||
    new Set(medications.map(medicationReminderKey)).size !== medications.length
  )
    throw invalid();
  return { appointments, medications, refreshAfter: data.refresh_after_ms };
}
