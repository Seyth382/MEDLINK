import { AccessError, http, object } from '@/shared/http';

const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const utcInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;

export type RecentExam = { id: string; title: string; uploaded_at: string };
export type ActivityKind =
  'document_saved' | 'results_confirmed' | 'report_accepted';
export type RecentActivity = {
  id: string;
  title: string;
  kind: ActivityKind;
  occurred_at: string;
};

function invalid() {
  return new AccessError(
    'No se pudo interpretar la respuesta.',
    'invalid_response',
  );
}

function parseInstant(value: unknown) {
  if (typeof value !== 'string' || !utcInstant.test(value)) throw invalid();
  const date = new Date(value);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 19) !== value.slice(0, 19)
  )
    throw invalid();
  return value;
}

function parseResource(value: unknown) {
  if (
    !object(value) ||
    typeof value.id !== 'string' ||
    !uuid.test(value.id) ||
    typeof value.title !== 'string' ||
    !value.title.trim()
  )
    throw invalid();
  return { id: value.id.toLowerCase(), title: value.title, fields: value };
}

function activityKind(value: unknown): ActivityKind {
  if (
    value === 'document_saved' ||
    value === 'results_confirmed' ||
    value === 'report_accepted'
  )
    return value;
  throw invalid();
}

async function readSummary<T>(
  resource: 'exams' | 'activity',
  limit: number,
  signal: AbortSignal,
  parse: (item: unknown) => T,
  key: (item: T) => string,
) {
  const { status, data } = await http(
    `/api/history/${resource}/summary/`,
    undefined,
    undefined,
    signal,
  );
  if (
    status !== 200 ||
    !object(data) ||
    !Array.isArray(data.results) ||
    data.results.length > limit
  )
    throw invalid();
  const results = data.results.map(parse);
  if (new Set(results.map(key)).size !== results.length) throw invalid();
  return results;
}

export function readRecentExams(signal: AbortSignal) {
  return readSummary(
    'exams',
    3,
    signal,
    (item): RecentExam => {
      const { id, title, fields } = parseResource(item);
      return { id, title, uploaded_at: parseInstant(fields.uploaded_at) };
    },
    (item) => item.id,
  );
}

export function readRecentActivity(signal: AbortSignal) {
  return readSummary(
    'activity',
    5,
    signal,
    (item): RecentActivity => {
      const { id, title, fields } = parseResource(item);
      return {
        id,
        title,
        kind: activityKind(fields.kind),
        occurred_at: parseInstant(fields.occurred_at),
      };
    },
    (item) => `${item.kind}:${item.id}`,
  );
}
