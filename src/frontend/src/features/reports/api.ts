import { AccessError, http, object } from '@/shared/http';
import {
  parseCandidate,
  type Candidate,
} from '@/features/profile/discoveryApi';
import { historyPageNumber } from '@/features/history/api';

export const reportStates = {
  draft: 'Borrador privado',
  pending: 'Pendiente',
  accepted: 'Aceptado',
  rejected: 'Rechazado',
  withdrawn: 'Retirado',
} as const;
export type ReportState = keyof typeof reportStates;
export type Group = 'own' | 'received';
export type Action = 'save' | 'submit' | 'withdraw' | 'accept' | 'reject';
export type Content = {
  title: string;
  content: string;
  report_date: string | null;
};
export type ReportSummary = {
  id: string;
  document_id: string;
  access_id: string;
  correction_of_id: string | null;
  document_title: string;
  title: string;
  report_date: string | null;
  state: ReportState;
  version: number;
  owner_reference: Candidate;
  author_reference: Candidate;
  contribution_granted_at: string;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  decided_at: string | null;
  decision_actor: 'author' | 'owner' | null;
};
export type ReportDetail = ReportSummary & { content: string };
export type Command = { version: number; operation_id: string };
export type Creation = Content &
  Command & {
    access_id: string;
    correction_of: string | null;
    action: 'save' | 'submit';
  };
export type ReportOperation = {
  operation_id: string;
  action: Action | 'create_save' | 'create_submit';
  expected_version: number;
  resulting_version: number;
  resulting_state: ReportState;
  created_at: string;
  report: ReportDetail;
};
export type ReportPage = {
  count: number;
  results: ReportSummary[];
  next: number | null;
  previous: number | null;
};
export const validUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(v);
const integer = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const instant = (v: unknown): v is string =>
  typeof v === 'string' && Number.isFinite(Date.parse(v));
export function calendarDate(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(`${v}T12:00:00Z`)) &&
    new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v
  );
}
function invalid(): never {
  throw new AccessError(
    'No se pudo interpretar el informe.',
    'invalid_response',
  );
}
export function parseReport(v: unknown, full: true): ReportDetail;
export function parseReport(v: unknown, full?: false): ReportSummary;
export function parseReport(
  v: unknown,
  full = false,
): ReportSummary | ReportDetail {
  if (
    !object(v) ||
    !validUuid(v.id) ||
    !validUuid(v.document_id) ||
    !validUuid(v.access_id) ||
    (v.correction_of_id !== null && !validUuid(v.correction_of_id)) ||
    v.correction_of_id === v.id ||
    typeof v.title !== 'string' ||
    v.title.length > 160 ||
    typeof v.document_title !== 'string' ||
    !integer(v.version) ||
    v.version < 1 ||
    typeof v.state !== 'string' ||
    !Object.hasOwn(reportStates, v.state) ||
    (v.report_date !== null && !calendarDate(v.report_date)) ||
    !instant(v.created_at) ||
    !instant(v.updated_at) ||
    !instant(v.contribution_granted_at) ||
    (v.state === 'draft'
      ? v.submitted_at !== null
      : !instant(v.submitted_at)) ||
    (['draft', 'pending'].includes(v.state)
      ? v.decided_at !== null || v.decision_actor !== null
      : !instant(v.decided_at) ||
        v.decision_actor !== (v.state === 'withdrawn' ? 'author' : 'owner')) ||
    (full
      ? typeof v.content !== 'string' || v.content.length > 10000
      : Object.hasOwn(v, 'content'))
  )
    invalid();
  return {
    ...v,
    owner_reference: parseCandidate(v.owner_reference),
    author_reference: parseCandidate(v.author_reference),
  } as ReportSummary | ReportDetail;
}
export function parseReportOperation(
  v: unknown,
  operationId: string,
): ReportOperation {
  if (
    !object(v) ||
    v.operation_id !== operationId ||
    ![
      'create_save',
      'create_submit',
      'save',
      'submit',
      'withdraw',
      'accept',
      'reject',
    ].includes(String(v.action)) ||
    !integer(v.expected_version) ||
    v.resulting_version !== v.expected_version + 1 ||
    !instant(v.created_at) ||
    typeof v.resulting_state !== 'string' ||
    !Object.hasOwn(reportStates, v.resulting_state)
  )
    invalid();
  const report = parseReport(v.report, true);
  if (report.version < Number(v.resulting_version)) invalid();
  return { ...v, report } as ReportOperation;
}
export async function readReport(group: Group, id: string) {
  const { data, status } = await http(`/api/reports/${group}/${id}/`);
  if (status !== 200) invalid();
  const report = parseReport(data, true);
  if (report.id !== id || (group === 'received' && report.state === 'draft'))
    invalid();
  return report;
}
export async function readReports(
  group: Group,
  page: number,
  documentId?: string,
): Promise<ReportPage> {
  const path = `/api/reports/${group}/`;
  const params = new URLSearchParams({ page: String(page) });
  if (documentId) params.set('document', documentId);
  const { data, status } = await http(`${path}?${params}`);
  if (
    status !== 200 ||
    !object(data) ||
    !integer(data.count) ||
    page > Math.max(1, Math.ceil(data.count / 20)) ||
    !Array.isArray(data.results) ||
    data.results.length !==
      Math.min(20, Math.max(0, data.count - (page - 1) * 20))
  )
    invalid();
  function linked(v: unknown, expected: number | null) {
    if (v === null && expected === null) return null;
    if (typeof v !== 'string' || expected === null) invalid();
    const url = new URL(v, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      url.pathname !== path ||
      historyPageNumber(url.search) !== expected ||
      (url.searchParams.get('document') ?? undefined) !== documentId
    )
      invalid();
    return expected;
  }
  const results = data.results.map((v) => parseReport(v));
  if (
    new Set(results.map((r) => r.id)).size !== results.length ||
    results.some(
      (r) =>
        (group === 'received' && r.state === 'draft') ||
        (documentId && r.document_id !== documentId),
    )
  )
    invalid();
  return {
    count: data.count,
    results,
    next: linked(data.next, page * 20 < data.count ? page + 1 : null),
    previous: linked(data.previous, page > 1 ? page - 1 : null),
  };
}
export async function writeReport(
  group: Group,
  id: string | null,
  action: Action,
  body: Command | (Content & Command) | Creation,
  csrf: string,
) {
  const { data, status } = await http(
    id ? `/api/reports/${group}/${id}/${action}/` : '/api/reports/own/',
    body,
    csrf,
  );
  if (status !== 200) invalid();
  const result = parseReportOperation(data, body.operation_id);
  if (
    result.action !== (id ? action : `create_${action}`) ||
    result.expected_version !== body.version ||
    (id && result.report.id !== id) ||
    (!id && 'access_id' in body && result.report.access_id !== body.access_id)
  )
    invalid();
  return result;
}
export async function recoverReportOperation(id: string) {
  const { data, status } = await http(`/api/reports/operations/${id}/`);
  if (status !== 200) invalid();
  return parseReportOperation(data, id);
}
