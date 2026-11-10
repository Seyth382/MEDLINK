import { AccessError, http, object } from '@/shared/http';

export type ReviewRow = {
  id: string;
  source_id: string | null;
  included: boolean;
  page: number;
  location: string;
  analyte: string;
  result: string;
  unit: string | null;
  reference: string | null;
};
export type ReviewDate = {
  mode: 'extracted' | 'absent' | 'unresolved' | 'corrected';
  value: string | null;
  page: number | null;
  location: string;
};
export type Review = {
  schema_version: 1;
  rows: ReviewRow[];
  emission_date: ReviewDate;
};
export type ExtractedField = {
  state: 'present' | 'absent' | 'ambiguous';
  text: string | null;
  normalized: string | null;
  locations: { page: number; box: number[] }[];
  candidates: ExtractedField[];
};
export type Proposal = {
  state: string;
  page_count: number;
  rows: {
    id: string;
    page: number;
    fields: Record<'analyte' | 'result' | 'unit' | 'reference', ExtractedField>;
  }[];
  emission_date: ExtractedField;
};
export type Processing = {
  document_id: string;
  version: number;
  source_status: string;
  attempt: null | {
    id: string;
    state: 'running' | 'completed' | 'failed';
    content_state: string | null;
    error_code: string;
    started_at: string;
    expires_at: string;
    duration_seconds: number | null;
  };
  draft: null | {
    id: string;
    attempt_id: string;
    version: number;
    state: 'pending' | 'discarded' | 'confirmed';
    current: boolean;
    data: Review;
    proposal: Proposal;
  };
  confirmed: null | {
    content: Review;
    document_id: string;
    attempt_id: string;
    draft_id: string;
    confirmed_by: number;
    confirmed_at: string;
  };
  history: { id: string; attempt_id: string; state: string }[];
};
const integer = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const optionalText = (v: unknown) => v === null || typeof v === 'string';
function review(v: unknown): v is Review {
  if (
    !object(v) ||
    v.schema_version !== 1 ||
    !Array.isArray(v.rows) ||
    !object(v.emission_date)
  )
    return false;
  const d = v.emission_date;
  return (
    typeof d.mode === 'string' &&
    ['extracted', 'absent', 'unresolved', 'corrected'].includes(d.mode) &&
    optionalText(d.value) &&
    (d.page === null || integer(d.page)) &&
    typeof d.location === 'string' &&
    v.rows.every(
      (r) =>
        object(r) &&
        typeof r.id === 'string' &&
        optionalText(r.source_id) &&
        typeof r.included === 'boolean' &&
        integer(r.page) &&
        typeof r.location === 'string' &&
        typeof r.analyte === 'string' &&
        typeof r.result === 'string' &&
        optionalText(r.unit) &&
        optionalText(r.reference),
    )
  );
}
function field(v: unknown, depth = 0): v is ExtractedField {
  return (
    depth <= 1 &&
    object(v) &&
    ['present', 'absent', 'ambiguous'].includes(String(v.state)) &&
    optionalText(v.text) &&
    optionalText(v.normalized) &&
    Array.isArray(v.locations) &&
    v.locations.every(
      (l) =>
        object(l) &&
        integer(l.page) &&
        Array.isArray(l.box) &&
        l.box.length === 4 &&
        l.box.every((n) => typeof n === 'number' && Number.isFinite(n)),
    ) &&
    Array.isArray(v.candidates) &&
    v.candidates.every((c) => field(c, depth + 1))
  );
}
function proposal(v: unknown): v is Proposal {
  return (
    object(v) &&
    typeof v.state === 'string' &&
    integer(v.page_count) &&
    field(v.emission_date) &&
    Array.isArray(v.rows) &&
    v.rows.every(
      (r) =>
        object(r) &&
        typeof r.id === 'string' &&
        integer(r.page) &&
        object(r.fields) &&
        ['analyte', 'result', 'unit', 'reference'].every((k) =>
          field((r.fields as Record<string, unknown>)[k]),
        ),
    )
  );
}
export function parseProcessing(v: unknown, documentId: string): Processing {
  const invalid = () =>
    new AccessError(
      'No se pudo interpretar el estado de extracción.',
      'invalid_response',
    );
  if (
    !object(v) ||
    v.document_id !== documentId ||
    !integer(v.version) ||
    typeof v.source_status !== 'string' ||
    !Array.isArray(v.history) ||
    !v.history.every(
      (h) =>
        object(h) &&
        typeof h.id === 'string' &&
        typeof h.attempt_id === 'string' &&
        typeof h.state === 'string',
    )
  )
    throw invalid();
  if (v.attempt !== null) {
    const a = v.attempt;
    if (
      !object(a) ||
      typeof a.id !== 'string' ||
      !['running', 'completed', 'failed'].includes(String(a.state)) ||
      !optionalText(a.content_state) ||
      typeof a.error_code !== 'string' ||
      typeof a.started_at !== 'string' ||
      typeof a.expires_at !== 'string' ||
      !(a.duration_seconds === null || typeof a.duration_seconds === 'number')
    )
      throw invalid();
  }
  if (v.draft !== null) {
    const d = v.draft;
    if (
      !object(d) ||
      typeof d.id !== 'string' ||
      typeof d.attempt_id !== 'string' ||
      !integer(d.version) ||
      typeof d.current !== 'boolean' ||
      !['pending', 'discarded', 'confirmed'].includes(String(d.state)) ||
      !review(d.data) ||
      !proposal(d.proposal)
    )
      throw invalid();
  }
  if (v.confirmed !== null) {
    const c = v.confirmed;
    if (
      !object(c) ||
      c.document_id !== documentId ||
      typeof c.attempt_id !== 'string' ||
      typeof c.draft_id !== 'string' ||
      !integer(c.confirmed_by) ||
      typeof c.confirmed_at !== 'string' ||
      !Number.isFinite(Date.parse(c.confirmed_at)) ||
      !review(c.content)
    )
      throw invalid();
  }
  return v as Processing;
}
export async function readProcessing(id: string, draftId?: string) {
  const { data, status } = await http(
    `/api/documents/${encodeURIComponent(id)}/processing/${draftId ? `?draft_id=${encodeURIComponent(draftId)}` : ''}`,
  );
  if (status !== 200)
    throw new AccessError('Estado no disponible.', 'invalid_response');
  return parseProcessing(data, id);
}
export async function processingCommand(
  id: string,
  command: 'start' | 'save' | 'discard' | 'confirm',
  body: object,
  csrf: string,
) {
  const { data, status } = await http(
    `/api/documents/${encodeURIComponent(id)}/processing/${command}/`,
    body,
    csrf,
  );
  if (status !== 200)
    throw new AccessError('Resultado no disponible.', 'invalid_response');
  return parseProcessing(data, id);
}
