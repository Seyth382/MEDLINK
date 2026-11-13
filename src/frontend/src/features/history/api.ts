import {
  parseCandidate,
  type Candidate,
} from '@/features/profile/discoveryApi';
import { AccessError, object, responseJson } from '@/shared/http';

export type LaboratoryHistoryEntry = {
  entry_type: 'laboratory';
  entry_id: string;
  document_id: string;
  title: string;
  emission_date: string | null;
  date_mode: 'extracted' | 'corrected' | 'absent' | 'unresolved';
  result_count: number;
  confirmed_at: string;
};
export type ReportHistoryEntry = {
  entry_type: 'report';
  entry_id: string;
  document_id: string;
  title: string;
  emission_date: string | null;
  confirmed_at: string;
  author_reference: Candidate;
};
export type HistoryEntry = LaboratoryHistoryEntry | ReportHistoryEntry;
export type HistoryPage = {
  count: number;
  next: number | null;
  previous: number | null;
  results: HistoryEntry[];
};
const invalid = () =>
  new AccessError('No se pudo interpretar el historial.', 'invalid_response');

export function historyPageNumber(search: string): number | null {
  const values = new URLSearchParams(search).getAll('page');
  if (!values.length) return 1;
  if (values.length !== 1 || !/^[0-9]+$/.test(values[0])) return null;
  const value = Number(values[0]);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function parseEntry(value: unknown): HistoryEntry {
  if (
    !object(value) ||
    !['laboratory', 'report'].includes(String(value.entry_type)) ||
    typeof value.entry_id !== 'string' ||
    !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value.entry_id) ||
    typeof value.document_id !== 'string' ||
    !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value.document_id) ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    typeof value.confirmed_at !== 'string' ||
    !Number.isFinite(Date.parse(value.confirmed_at))
  )
    throw invalid();
  if (
    value.emission_date !== null &&
    (typeof value.emission_date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value.emission_date) ||
      !Number.isFinite(Date.parse(`${value.emission_date}T12:00:00Z`)) ||
      new Date(`${value.emission_date}T12:00:00Z`)
        .toISOString()
        .slice(0, 10) !== value.emission_date)
  )
    throw invalid();
  if (value.entry_type === 'laboratory') {
    if (
      !['extracted', 'corrected', 'absent', 'unresolved'].includes(
        String(value.date_mode),
      ) ||
      !Number.isSafeInteger(value.result_count) ||
      Number(value.result_count) < 1 ||
      ['extracted', 'corrected'].includes(String(value.date_mode)) !==
        (value.emission_date !== null) ||
      value.entry_id !== value.document_id
    )
      throw invalid();
    return value as LaboratoryHistoryEntry;
  }
  if (Object.hasOwn(value, 'result_count') || Object.hasOwn(value, 'date_mode'))
    throw invalid();
  return {
    ...value,
    author_reference: parseCandidate(value.author_reference),
  } as ReportHistoryEntry;
}

function linkedPage(value: unknown, expected: number | null): number | null {
  if (value === null && expected === null) return null;
  if (typeof value !== 'string' || expected === null) throw invalid();
  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    throw invalid();
  }
  if (
    url.origin !== window.location.origin ||
    url.pathname !== '/api/history/' ||
    url.username ||
    url.password ||
    url.hash ||
    [...url.searchParams.keys()].some((key) => key !== 'page') ||
    historyPageNumber(url.search) !== expected
  )
    throw invalid();
  return expected;
}

export async function readHistory(
  page: number,
  signal?: AbortSignal,
): Promise<HistoryPage> {
  let response: Response;
  try {
    response = await fetch(`/api/history/?page=${page}`, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
    });
  } catch {
    throw new AccessError(
      'No se pudo conectar con MEDLINK.',
      'connection_error',
    );
  }
  const { data, status } = await responseJson(response);
  if (
    status !== 200 ||
    !object(data) ||
    !Array.isArray(data.results) ||
    !Number.isSafeInteger(data.count) ||
    Number(data.count) < 0
  )
    throw invalid();
  const count = Number(data.count);
  const pages = Math.max(1, Math.ceil(count / 20));
  if (
    page > pages ||
    data.results.length !== Math.min(20, count - (page - 1) * 20)
  )
    throw invalid();
  const results = data.results.map(parseEntry);
  if (
    new Set(results.map((entry) => `${entry.entry_type}:${entry.entry_id}`))
      .size !== results.length
  )
    throw invalid();
  return {
    count,
    results,
    next: linkedPage(data.next, page < pages ? page + 1 : null),
    previous: linkedPage(data.previous, page > 1 ? page - 1 : null),
  };
}
