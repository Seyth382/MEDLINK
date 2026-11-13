import { AccessError, http, object } from '@/shared/http';
import {
  parseCandidate,
  type Candidate,
} from '@/features/profile/discoveryApi';
import {
  downloadOriginal,
  parseDocument,
  type MedicalDocument,
} from '@/features/documents/api';

export type ContributionAction = 'contribution_grant' | 'contribution_revoke';
export type SharingAction = 'grant' | 'revoke' | ContributionAction;
export type DocumentAccess = {
  contribution_enabled: boolean;
  contribution_granted_at: string | null;
  contribution_revoked_at: string | null;
  contribution_owner_reference: Candidate | null;
  contribution_recipient_reference: Candidate | null;
  id: string;
  document_id: string;
  state: 'granted' | 'revoked';
  version: number;
  granted_at: string;
  revoked_at: string | null;
  updated_at: string;
  owner_reference: Candidate;
  recipient_reference: Candidate;
};
export type Selection = {
  document_id: string;
  owner_username: string;
  recipient: Candidate;
  version: number;
  access: DocumentAccess | null;
};
export type Command = { version: number; operation_id: string };
export type Grant = Command & {
  owner_username: string;
  recipient_username: string;
};
export type Operation = {
  operation_id: string;
  action: SharingAction;
  changed: boolean;
  expected_version: number;
  resulting_version: number;
  created_at: string;
  access: DocumentAccess;
};
export type Received = {
  contribution_enabled: boolean;
  id: string;
  document: MedicalDocument;
  owner_reference: Candidate;
  granted_at: string;
};
export type Page<T> = { results: T[]; count: number; next: number | null };
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(v);
const integer = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const date = (v: unknown): v is string =>
  typeof v === 'string' && Number.isFinite(Date.parse(v));
function invalid(): never {
  throw new AccessError(
    'No se pudo interpretar la compartición.',
    'invalid_response',
  );
}
function exact(v: unknown, keys: string[]): v is Record<string, unknown> {
  return (
    object(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k))
  );
}
export function parseAccess(v: unknown): DocumentAccess {
  if (
    !exact(v, [
      'contribution_enabled',
      'contribution_granted_at',
      'contribution_revoked_at',
      'contribution_owner_reference',
      'contribution_recipient_reference',
      'id',
      'document_id',
      'state',
      'version',
      'granted_at',
      'revoked_at',
      'updated_at',
      'owner_reference',
      'recipient_reference',
    ]) ||
    typeof v.contribution_enabled !== 'boolean' ||
    (v.contribution_granted_at !== null && !date(v.contribution_granted_at)) ||
    (v.contribution_revoked_at !== null && !date(v.contribution_revoked_at)) ||
    (v.contribution_enabled &&
      (v.state !== 'granted' ||
        !date(v.contribution_granted_at) ||
        v.contribution_revoked_at !== null ||
        v.contribution_owner_reference === null ||
        v.contribution_recipient_reference === null)) ||
    !uuid(v.id) ||
    !uuid(v.document_id) ||
    !integer(v.version) ||
    v.version < 1 ||
    !['granted', 'revoked'].includes(String(v.state)) ||
    !date(v.granted_at) ||
    !date(v.updated_at) ||
    (v.state === 'granted' ? v.revoked_at !== null : !date(v.revoked_at))
  )
    invalid();
  return {
    ...v,
    contribution_owner_reference:
      v.contribution_owner_reference === null
        ? null
        : parseCandidate(v.contribution_owner_reference),
    contribution_recipient_reference:
      v.contribution_recipient_reference === null
        ? null
        : parseCandidate(v.contribution_recipient_reference),
    owner_reference: parseCandidate(v.owner_reference),
    recipient_reference: parseCandidate(v.recipient_reference),
  } as DocumentAccess;
}
export function parseSelection(
  v: unknown,
  documentId: string,
  username: string,
): Selection {
  if (
    !exact(v, [
      'document_id',
      'owner_username',
      'recipient',
      'version',
      'access',
    ]) ||
    v.document_id !== documentId ||
    typeof v.owner_username !== 'string' ||
    !/^[a-z0-9_]{3,30}$/.test(v.owner_username) ||
    !integer(v.version)
  )
    invalid();
  const recipient = parseCandidate(v.recipient);
  if (recipient.username !== username) invalid();
  const access = v.access === null ? null : parseAccess(v.access);
  if (
    access
      ? access.document_id !== documentId || access.version !== v.version
      : v.version !== 0
  )
    invalid();
  return { ...v, recipient, access } as Selection;
}
export function parseOperation(v: unknown, operationId: string): Operation {
  if (
    !exact(v, [
      'operation_id',
      'action',
      'changed',
      'expected_version',
      'resulting_version',
      'created_at',
      'access',
    ]) ||
    v.operation_id !== operationId ||
    !['grant', 'revoke', 'contribution_grant', 'contribution_revoke'].includes(
      String(v.action),
    ) ||
    typeof v.changed !== 'boolean' ||
    !integer(v.expected_version) ||
    !integer(v.resulting_version) ||
    v.resulting_version !== v.expected_version + (v.changed ? 1 : 0) ||
    !date(v.created_at)
  )
    invalid();
  const access = parseAccess(v.access);
  if (access.version < v.resulting_version) invalid();
  return { ...v, access } as Operation;
}
export function parseReceived(v: unknown): Received {
  if (
    !exact(v, [
      'id',
      'document',
      'owner_reference',
      'granted_at',
      'contribution_enabled',
    ]) ||
    typeof v.contribution_enabled !== 'boolean' ||
    !uuid(v.id) ||
    !date(v.granted_at)
  )
    invalid();
  return {
    id: v.id,
    contribution_enabled: v.contribution_enabled as boolean,
    document: parseDocument(v.document),
    owner_reference: parseCandidate(v.owner_reference),
    granted_at: v.granted_at,
  };
}
async function readPage<T>(
  url: string,
  page: number,
  parse: (v: unknown) => T,
): Promise<Page<T>> {
  const { data, status } = await http(`${url}?page=${page}`);
  if (
    status !== 200 ||
    !exact(data, ['count', 'next', 'previous', 'results']) ||
    !integer(data.count) ||
    !Array.isArray(data.results) ||
    data.results.length > 20
  )
    invalid();
  let next: number | null = null;
  if (data.next !== null) {
    if (typeof data.next !== 'string') invalid();
    const link = new URL(data.next, window.location.origin);
    next = Number(link.searchParams.get('page'));
    if (link.pathname !== url || !integer(next) || next !== page + 1) invalid();
  }
  if (page * 20 < data.count !== (next !== null)) invalid();
  return { results: data.results.map(parse), count: data.count, next };
}
export async function selectRecipient(
  id: string,
  username: string,
  csrf: string,
) {
  const { data, status } = await http(
    `/api/sharing/documents/${id}/selection/`,
    { username },
    csrf,
  );
  if (status !== 200) invalid();
  return parseSelection(data, id, username);
}
export const readAccesses = (id: string, page = 1) =>
  readPage(`/api/sharing/documents/${id}/accesses/`, page, (v) => {
    const access = parseAccess(v);
    if (access.document_id !== id) invalid();
    return access;
  });
export async function changeAccess(
  action: SharingAction,
  resource: string,
  body: Grant | Command,
  csrf: string,
) {
  const path =
    action === 'grant'
      ? `documents/${resource}/grant`
      : action === 'revoke'
        ? `accesses/${resource}/revoke`
        : `accesses/${resource}/contribution/${action === 'contribution_grant' ? 'grant' : 'revoke'}`;
  const { data, status } = await http(`/api/sharing/${path}/`, body, csrf);
  if (status !== 200) invalid();
  const result = parseOperation(data, body.operation_id);
  if (
    result.action !== action ||
    result.expected_version !== body.version ||
    (action === 'grant'
      ? result.access.document_id !== resource
      : result.access.id !== resource)
  )
    invalid();
  return result;
}
export async function recoverOperation(id: string) {
  const { data, status } = await http(`/api/sharing/operations/${id}/`);
  if (status !== 200) invalid();
  return parseOperation(data, id);
}
export const readReceived = (page = 1) =>
  readPage('/api/sharing/received/', page, parseReceived);
export async function readReceivedDetail(id: string) {
  const { data, status } = await http(`/api/sharing/received/${id}/`);
  if (status !== 200) invalid();
  const result = parseReceived(data);
  if (result.id !== id) invalid();
  return result;
}
export const downloadReceived = (value: Received, signal?: AbortSignal) =>
  downloadOriginal(
    value.document,
    `/api/sharing/received/${value.id}/download/`,
    signal,
  );
