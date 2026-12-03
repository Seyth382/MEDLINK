import { CATEGORIES, type Category } from '@/features/documents/api';
import {
  parseCandidate,
  type Candidate,
} from '@/features/profile/discoveryApi';
import { AccessError, http, object } from '@/shared/http';
import { isHistoryName } from './historyName';
import { treatmentColors, type TreatmentColor } from './treatmentColors';

export const PAGE_SIZE = 20;
export const treatmentPath = (id: string) =>
  `treatments/${encodeURIComponent(id)}/`;
export const documentLinkPath = (treatment: string, document: string) =>
  `${treatmentPath(treatment)}documents/${encodeURIComponent(document)}/`;
const prefix = '/api/history/';
export const unassignedPath = 'unassigned/';
export const treatmentsPath = 'treatments/';
export const acceptedPath = (id: string) =>
  `documents/${encodeURIComponent(id)}/accepted-reports/`;
const creationPath = (id: string) =>
  `treatments/creation/${encodeURIComponent(id)}/`;

export const processingLabels = {
  saved: 'Guardado',
  confirmed: 'Laboratorio confirmado',
  running: 'Extracción en curso',
  unfinished: 'Extracción sin finalizar',
  pending: 'Pendiente de revisión',
  discarded: 'Borrador descartado',
  failed: 'La extracción no se completó',
  completed: 'Procesado sin confirmación',
  no_content: 'Sin datos extraídos',
  unreadable: 'No se obtuvieron datos legibles',
  out_of_scope: 'Documento fuera del alcance de extracción',
} as const;

type Processing = keyof typeof processingLabels;
export type TreatmentReference = {
  id: string;
  name: string;
};
export type Treatment = TreatmentReference & {
  version: number;
  color: TreatmentColor;
};
export type TreatmentSummary = Treatment & { document_count: number };
export type Membership = Treatment & { included: boolean };
export type HistoryDocument = {
  id: string;
  title: string;
  category: Category;
  document_date: string | null;
  processing: Processing;
  accepted_report_count: number;
};
export type AcceptedReport = {
  id: string;
  title: string;
  author_reference: Candidate;
  report_date: string | null;
};
export type TreatmentPage<T> = { count: number; results: T[] };

const invalid = () =>
  new AccessError(
    'No se pudo interpretar la respuesta del historial.',
    'invalid_response',
  );

function record(value: unknown) {
  if (!object(value)) throw invalid();
  return value;
}

function string(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) throw invalid();
  return value;
}

function uuid(value: unknown) {
  const id = string(value);
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) throw invalid();
  return id;
}

function integer(value: unknown, min = 0) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min)
    throw invalid();
  return value;
}

function date(value: unknown) {
  if (value === null) return null;
  const text = string(value);
  const instant = new Date(`${text}T12:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
    !Number.isFinite(instant.valueOf()) ||
    instant.toISOString().slice(0, 10) !== text
  )
    throw invalid();
  return text;
}

function flag(value: unknown) {
  if (typeof value !== 'boolean') throw invalid();
  return value;
}

export function treatmentReference(value: unknown): TreatmentReference {
  const data = record(value);
  const id = uuid(data.id);
  if (!isHistoryName(data.name)) throw invalid();
  return { id, name: data.name };
}

function treatment(value: unknown, matchingId?: string): Treatment {
  const data = record(value);
  const { id, name } = treatmentReference(data);
  if (matchingId && id.toLowerCase() !== matchingId.toLowerCase())
    throw invalid();
  const color = option(data.color, treatmentColors);
  if (!color) throw invalid();
  return { id, name, version: integer(data.version, 1), color };
}

function summary(value: unknown): TreatmentSummary {
  return {
    ...treatment(value),
    document_count: integer(record(value).document_count),
  };
}

function option<T extends string>(
  value: unknown,
  choices: readonly T[],
): T | null {
  if (value === null) return null;
  const choice = choices.find((item) => item === value);
  if (!choice) throw invalid();
  return choice;
}

export function documentSummary(value: unknown): HistoryDocument {
  const data = record(value);
  const confirmed = flag(data.confirmed);
  const draft = option(data.draft_state, [
    'pending',
    'discarded',
    'confirmed',
  ] as const);
  const attempt = option(data.attempt_state, [
    'running',
    'completed',
    'failed',
    'unfinished',
  ] as const);
  const content = option(data.attempt_content, [
    'readable',
    'date_conflict',
    'no_content',
    'out_of_scope',
    'unreadable',
  ] as const);
  const category = option(data.category, [
    'examen',
    'receta',
    'informe',
    'otro',
  ] as const);
  if (!category || !Object.hasOwn(CATEGORIES, category)) throw invalid();
  let processing: Processing = 'saved';
  if (confirmed) processing = 'confirmed';
  else if (attempt === 'running') processing = 'running';
  else if (draft === 'pending' || draft === 'discarded') processing = draft;
  else if (attempt === 'failed' || attempt === 'unfinished')
    processing = attempt;
  else if (
    content === 'no_content' ||
    content === 'out_of_scope' ||
    content === 'unreadable'
  )
    processing = content;
  else if (attempt === 'completed') processing = 'completed';

  return {
    id: uuid(data.id),
    title: string(data.title),
    category,
    document_date: date(data.document_date),
    processing,
    accepted_report_count: integer(data.accepted_report_count),
  };
}

function acceptedReport(value: unknown): AcceptedReport {
  const data = record(value);
  return {
    id: uuid(data.id),
    title: string(data.title),
    author_reference: parseCandidate(data.author_reference),
    report_date: date(data.report_date),
  };
}

export function parsePage<T>(
  value: unknown,
  path: string,
  page: number,
  parse: (item: unknown) => T,
  apiPrefix = prefix,
) {
  const data = record(value);
  const count = integer(data.count);
  const maxPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (
    !Array.isArray(data.results) ||
    data.results.length > PAGE_SIZE ||
    page > maxPage
  )
    throw invalid();

  function verifyLink(link: unknown, expected: number | null) {
    if (expected === null && link === null) return;
    if (expected === null || typeof link !== 'string') throw invalid();
    let url: URL;
    try {
      url = new URL(link, window.location.origin);
    } catch {
      throw invalid();
    }
    const validPage =
      expected === 1 && !url.search
        ? true
        : url.searchParams.get('page') === String(expected);
    if (
      url.origin !== window.location.origin ||
      url.pathname !== `${apiPrefix}${path}` ||
      url.username ||
      url.password ||
      url.hash ||
      !validPage ||
      [...url.searchParams.keys()].some((key) => key !== 'page') ||
      url.searchParams.getAll('page').length > 1
    )
      throw invalid();
  }
  verifyLink(data.previous, page > 1 ? page - 1 : null);
  verifyLink(data.next, page < maxPage ? page + 1 : null);
  return { count, results: data.results.map(parse) };
}

async function get(
  path: string,
  page: number | null,
  signal: AbortSignal,
  headers?: Record<string, string>,
) {
  const query = page === null ? '' : `?page=${page}`;
  const { data, status } = await http(
    `${prefix}${path}${query}`,
    undefined,
    undefined,
    signal,
    headers,
  );
  if (status !== 200) throw invalid();
  return record(data);
}

async function post(
  path: string,
  body: object,
  token: string,
  acceptedStatus = [200],
) {
  const { data, status } = await http(`${prefix}${path}`, body, token);
  if (!acceptedStatus.includes(status)) throw invalid();
  return data;
}

export async function readTreatments(
  page: number,
  signal: AbortSignal,
  headers?: Record<string, string>,
) {
  const data = await get(treatmentsPath, page, signal, headers);
  return {
    ...parsePage(data, treatmentsPath, page, summary),
    unassignedCount: integer(data.unassigned_count),
  };
}

export async function readTreatment(
  id: string,
  page: number,
  signal: AbortSignal,
) {
  const path = treatmentPath(id);
  const data = await get(path, page, signal);
  return {
    treatment: treatment(data.treatment, id),
    ...parsePage(data, path, page, documentSummary),
  };
}

export async function readHistoryDocuments(
  path: string,
  page: number,
  signal: AbortSignal,
) {
  return parsePage(await get(path, page, signal), path, page, documentSummary);
}

export async function readAcceptedReports(
  id: string,
  page: number,
  signal: AbortSignal,
) {
  const path = acceptedPath(id);
  return parsePage(await get(path, page, signal), path, page, acceptedReport);
}

export async function createTreatment(
  name: string,
  color: TreatmentColor,
  operationId: string,
  token: string,
) {
  return treatment(
    await post(
      treatmentsPath,
      { name, color, operation_id: operationId },
      token,
      [200, 201],
    ),
  );
}

export async function recoverCreation(
  operationId: string,
  signal: AbortSignal,
) {
  return treatment(await get(creationPath(operationId), null, signal));
}

export async function renameTreatment(
  group: Treatment,
  name: string,
  token: string,
) {
  return treatment(
    await post(
      treatmentPath(group.id),
      { name, version: group.version },
      token,
    ),
    group.id,
  );
}

export async function readMembership(
  group: string,
  document: string,
  signal: AbortSignal,
): Promise<Membership> {
  const data = await get(documentLinkPath(group, document), null, signal);
  return { ...treatment(data, group), included: flag(data.included) };
}

export async function recolorTreatment(
  group: Treatment,
  color: TreatmentColor,
  token: string,
) {
  return treatment(
    await post(
      `${treatmentPath(group.id)}color/`,
      { color, version: group.version },
      token,
    ),
    group.id,
  );
}

export async function writeMembership(
  group: Treatment,
  document: string,
  included: boolean,
  token: string,
): Promise<Membership> {
  const data = record(
    await post(
      documentLinkPath(group.id, document),
      { version: group.version, included },
      token,
    ),
  );
  const result = {
    ...treatment(data, group.id),
    included: flag(data.included),
  };
  if (result.included !== included) throw invalid();
  return result;
}
