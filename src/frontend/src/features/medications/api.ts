import { prepareCsrf } from '@/features/auth/api';
import { isHistoryName, trimHistoryName } from '@/features/history/historyName';
import {
  PAGE_SIZE,
  parsePage,
  treatmentReference,
  type TreatmentReference,
} from '@/features/history/treatmentsApi';
import { AccessError, http, object } from '@/shared/http';

export type Medication = {
  id: string;
  name: string;
  treatment: TreatmentReference | null;
  version: number;
};

export type MedicationFields = { name: string; treatment_id: string | null };

export type MedicationSummary = {
  count: number;
  names: string[];
  state: 'provided' | 'none' | 'unknown' | 'unanswered';
};

const path = 'medications/';
const prefix = `/api/history/${path}`;
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const invalid = () =>
  new AccessError(
    'No se pudo interpretar la respuesta de Medicamentos.',
    'invalid_response',
  );

function medication(value: unknown, expectedId?: string): Medication {
  if (
    !object(value) ||
    typeof value.id !== 'string' ||
    !uuid.test(value.id) ||
    (expectedId && value.id.toLowerCase() !== expectedId.toLowerCase()) ||
    !isHistoryName(value.name) ||
    typeof value.version !== 'number' ||
    !Number.isSafeInteger(value.version) ||
    value.version < 1 ||
    value.version > 2147483647
  )
    throw invalid();
  return {
    id: value.id,
    name: value.name,
    treatment:
      value.treatment === null ? null : treatmentReference(value.treatment),
    version: value.version,
  };
}

export async function readMedicationSummary(
  signal: AbortSignal,
): Promise<MedicationSummary> {
  const { data, status } = await http(
    `${prefix}summary/`,
    undefined,
    undefined,
    signal,
  );
  if (status !== 200 || !object(data)) throw invalid();
  const { count, names, state } = data;
  if (
    typeof count !== 'number' ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    !Array.isArray(names) ||
    names.length !== Math.min(3, count) ||
    !names.every(
      (name: unknown): name is string =>
        typeof name === 'string' &&
        trimHistoryName(name).length > 0 &&
        [...name].length <= 200,
    ) ||
    (state !== 'provided' &&
      state !== 'none' &&
      state !== 'unknown' &&
      state !== 'unanswered') ||
    (state === 'provided') !== count > 0
  )
    throw invalid();
  return { count, names, state };
}

export async function readMedications(
  page: number,
  signal: AbortSignal,
  headers?: Record<string, string>,
) {
  const result = await http(
    `${prefix}?page=${page}`,
    undefined,
    undefined,
    signal,
    headers,
  );
  if (result.status !== 200) throw invalid();
  const list = parsePage(result.data, path, page, (value) => medication(value));
  if (
    new Set(list.results.map((item) => item.id.toLowerCase())).size !==
      list.results.length ||
    list.results.length !==
      Math.min(PAGE_SIZE, list.count - (page - 1) * PAGE_SIZE)
  )
    throw invalid();
  return list;
}

export async function readMedication(id: string, signal: AbortSignal) {
  const { data, status } = await http(
    `${prefix}${encodeURIComponent(id)}/`,
    undefined,
    undefined,
    signal,
  );
  if (status !== 200) throw invalid();
  return medication(data, id);
}

export async function recoverMedication(
  operationId: string,
  signal: AbortSignal,
) {
  const { data, status } = await http(
    `${prefix}creation/${encodeURIComponent(operationId)}/`,
    undefined,
    undefined,
    signal,
  );
  if (status !== 200) throw invalid();
  return medication(data);
}

export async function createMedication(
  fields: MedicationFields,
  operationId: string,
  csrf: string,
  signal: AbortSignal,
) {
  const { data, status } = await http(
    prefix,
    { ...fields, operation_id: operationId },
    csrf,
    signal,
  );
  if (status !== 200 && status !== 201) throw invalid();
  return medication(data);
}

export async function editMedication(
  current: Medication,
  fields: MedicationFields,
  csrf: string,
  signal: AbortSignal,
) {
  const { data, status } = await http(
    `${prefix}${encodeURIComponent(current.id)}/`,
    { ...fields, version: current.version },
    csrf,
    signal,
  );
  if (status !== 200) throw invalid();
  return medication(data, current.id);
}

export type MedicationDeletionState =
  { deleted: true } | { deleted: false; medication: Medication };

function deletionPath(id: string) {
  return `${prefix}${encodeURIComponent(id)}/deletion/`;
}

async function deletionRequest<T>(
  lifetime: AbortSignal,
  request: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const failure = () =>
    new AccessError('Venció la espera de la eliminación.', 'connection_error');
  if (lifetime.aborted) throw failure();
  lifetime.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    const cancelled = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(failure()), {
        once: true,
      });
    });
    return await Promise.race([cancelled, request(controller.signal)]);
  } finally {
    clearTimeout(timer);
    lifetime.removeEventListener('abort', abort);
  }
}

export async function deleteMedication(
  current: Medication,
  csrf: string,
  signal: AbortSignal,
): Promise<MedicationDeletionState> {
  const result = await deletionRequest(signal, (requestSignal) =>
    http(
      deletionPath(current.id),
      { version: current.version },
      csrf,
      requestSignal,
    ),
  );
  if (result.status !== 204 || result.data !== null) throw invalid();
  return { deleted: true };
}

export async function readMedicationDeletion(
  id: string,
  signal: AbortSignal,
): Promise<MedicationDeletionState> {
  const { data, status } = await deletionRequest(signal, (requestSignal) =>
    http(deletionPath(id), undefined, undefined, requestSignal),
  );
  if (status !== 200 || !object(data) || typeof data.deleted !== 'boolean')
    throw invalid();
  if (data.deleted) return { deleted: true };
  return { deleted: false, medication: medication(data.medication, id) };
}

export function renewMedicationDeletionCsrf(signal: AbortSignal) {
  return deletionRequest(signal, prepareCsrf);
}
