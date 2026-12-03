import { prepareCsrf } from '@/features/auth/api';
import { PAGE_SIZE, parsePage } from '@/features/history/treatmentsApi';
import { AccessError, http, object } from '@/shared/http';

const url = '/api/appointments/';
export const appointmentsPath = '/consultas';
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

export type AppointmentSummary = {
  id: string;
  title: string;
  local_date: string;
  local_time: string | null;
  time_zone: string;
};

export type AppointmentFields = Pick<
  AppointmentSummary,
  'title' | 'local_date' | 'local_time'
> & { professional: string; location: string };

export type Appointment = AppointmentSummary &
  AppointmentFields & { version: number };

type Target = { appointmentId: string; version: number };
export type AppointmentCommand = { operationId: string } & (
  | { action: 'create'; fields: AppointmentFields & { time_zone: string } }
  | ({ action: 'edit'; fields: AppointmentFields } & Target)
  | ({ action: 'withdraw' } & Target)
);

function invalid() {
  return new AccessError(
    'No se pudo interpretar la respuesta de Consultas.',
    'invalid_response',
  );
}

function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && [...value].length <= max;
}

function calendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function parseAppointmentSummary(value: unknown): AppointmentSummary {
  if (
    !object(value) ||
    typeof value.id !== 'string' ||
    !uuid.test(value.id) ||
    !text(value.title, 160) ||
    value.title.length === 0 ||
    !calendarDate(value.local_date) ||
    (value.local_time !== null &&
      (typeof value.local_time !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.local_time))) ||
    !text(value.time_zone, 128) ||
    value.time_zone.length === 0
  )
    throw invalid();
  return {
    id: value.id,
    title: value.title,
    local_date: value.local_date,
    local_time: value.local_time,
    time_zone: value.time_zone,
  };
}

function appointment(value: unknown): Appointment {
  if (
    !object(value) ||
    !text(value.professional, 160) ||
    !text(value.location, 160) ||
    typeof value.version !== 'number' ||
    !Number.isInteger(value.version) ||
    value.version < 1 ||
    value.version > 2147483647
  )
    throw invalid();
  return {
    ...parseAppointmentSummary(value),
    professional: value.professional,
    location: value.location,
    version: value.version,
  };
}

function unique(items: AppointmentSummary[]) {
  return (
    new Set(items.map((item) => item.id.toLowerCase())).size === items.length
  );
}

export async function readAppointments(page: number, signal: AbortSignal) {
  const { data, status } = await http(
    `${url}?page=${page}`,
    undefined,
    undefined,
    signal,
  );
  if (status !== 200) throw invalid();
  const result = parsePage(data, '', page, appointment, url);
  if (
    !unique(result.results) ||
    result.results.length !==
      Math.min(PAGE_SIZE, result.count - (page - 1) * PAGE_SIZE)
  )
    throw invalid();
  return result;
}

export async function readAppointmentSummary(signal: AbortSignal) {
  const { data, status } = await http(
    `${url}summary/`,
    undefined,
    undefined,
    signal,
  );
  if (
    status !== 200 ||
    !object(data) ||
    !Array.isArray(data.results) ||
    data.results.length > 3
  )
    throw invalid();
  const results = data.results.map(parseAppointmentSummary);
  if (!unique(results)) throw invalid();
  return results;
}

function receipt(value: unknown, command: AppointmentCommand) {
  if (
    !object(value) ||
    value.operation_id !== command.operationId ||
    value.action !== command.action ||
    typeof value.appointment_id !== 'string' ||
    !uuid.test(value.appointment_id) ||
    (command.action !== 'create' &&
      value.appointment_id !== command.appointmentId) ||
    value.resulting_version !==
      (command.action === 'create' ? 1 : command.version + 1) ||
    (value.ambiguity_offset !== null &&
      (command.action === 'withdraw' ||
        typeof value.ambiguity_offset !== 'number' ||
        !Number.isInteger(value.ambiguity_offset) ||
        Math.abs(value.ambiguity_offset) >= 86400))
  )
    throw invalid();
  return { ambiguityOffset: value.ambiguity_offset };
}

export type AppointmentReceipt = ReturnType<typeof receipt>;

async function limited<T>(
  lifetime: AbortSignal,
  request: (signal: AbortSignal) => Promise<T>,
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const failure = () =>
    new AccessError('Venció la espera de Consultas.', 'connection_error');
  if (lifetime.aborted) throw failure();
  lifetime.addEventListener('abort', abort, { once: true });
  const timer = window.setTimeout(abort, 15000);
  try {
    const cancelled = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(failure()), {
        once: true,
      });
    });
    return await Promise.race([cancelled, request(controller.signal)]);
  } finally {
    window.clearTimeout(timer);
    lifetime.removeEventListener('abort', abort);
  }
}

export function renewAppointmentCsrf(signal: AbortSignal) {
  return limited(signal, prepareCsrf);
}

export async function submitAppointment(
  command: AppointmentCommand,
  csrf: string,
  signal: AbortSignal,
) {
  const operation = { operation_id: command.operationId };
  const base =
    command.action === 'create' ? url : `${url}${command.appointmentId}/`;
  const path = command.action === 'withdraw' ? `${base}withdraw/` : base;
  const body =
    command.action === 'create'
      ? { ...operation, ...command.fields }
      : command.action === 'edit'
        ? { ...operation, ...command.fields, version: command.version }
        : { ...operation, version: command.version };
  const { data, status } = await limited(signal, (requestSignal) =>
    http(path, body, csrf, requestSignal),
  );
  if (status !== 200 && !(command.action === 'create' && status === 201))
    throw invalid();
  return receipt(data, command);
}

export async function recoverAppointment(
  command: AppointmentCommand,
  signal: AbortSignal,
) {
  const { data, status } = await limited(signal, (requestSignal) =>
    http(
      `${url}operations/${command.operationId}/`,
      undefined,
      undefined,
      requestSignal,
    ),
  );
  if (status !== 200) throw invalid();
  return receipt(data, command);
}

const dateFormat = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

export function appointmentDate(item: AppointmentSummary) {
  const date = dateFormat.format(new Date(`${item.local_date}T12:00:00Z`));
  return `${date} · ${item.local_time ?? 'Sin hora'}`;
}
