import { AccessError, http, object } from '@/shared/http';

export const administrationPath = '/administracion';
export const administrationSections = [
  { path: 'cuentas', title: 'Cuentas' },
  { path: 'personal', title: 'Personal' },
  { path: 'auditoria', title: 'Auditoría' },
] as const;
export type AdministrationSection =
  (typeof administrationSections)[number]['path'];

const root = '/api/administration';
export const roles = {
  user: 'Usuario',
  support: 'Soporte',
  administrator: 'Administrador',
};
export const statuses = {
  active: 'Activa',
  suspended: 'Suspendida',
  inactive: 'Inactiva',
};
export const actionLabels = {
  suspend: 'Suspender cuenta',
  reactivate: 'Reactivar cuenta',
  grant_support: 'Asignar Soporte',
  revoke_support: 'Retirar Soporte',
};
export const actionEffects: Record<ActionCode, string> = {
  suspend:
    'La cuenta perderá acceso, incluidas sus sesiones abiertas. Se conservará su historial y la consulta de sus documentos compartidos quedará suspendida mientras la cuenta esté inactiva.',
  reactivate:
    'La persona podrá iniciar sesión de nuevo. Las sesiones anteriores a la suspensión no se recuperarán.',
  grant_support: 'La cuenta quedará registrada con el rol de Soporte.',
  revoke_support:
    'La cuenta perderá el rol de Soporte. Se conservará la autoría de sus actuaciones.',
};

const auditActions = {
  suspend: 'Suspensión de cuenta',
  reactivate: 'Reactivación de cuenta',
  grant_support: 'Asignación de Soporte',
  revoke_support: 'Retiro de Soporte',
  grant_admin: 'Asignación de Administrador',
  revoke_admin: 'Retiro de Administrador',
};
export const reasons = {
  security_review: 'Revisión de seguridad',
  owner_request: 'Solicitud de la persona titular',
  incident_resolved: 'Incidencia resuelta',
  staff_change: 'Cambio de funciones',
  operational_authorization: 'Autorización operativa',
};

export type AccountRow = {
  id: string;
  email: string;
  role: keyof typeof roles;
  status: keyof typeof statuses;
};
export type ActionCode = keyof typeof actionLabels;
type ReasonCode = keyof typeof reasons;
export type AccountAction = {
  code: ActionCode;
  reasons: { code: ReasonCode; label: string }[];
};
export type AccountDetail = AccountRow & {
  revision: string;
  actions: AccountAction[];
};
export type AuditEvent = {
  id: string;
  origin: 'account' | 'operator';
  actor: string;
  target: string;
  action: keyof typeof auditActions;
  reason: ReasonCode;
  occurred_at: string;
  result: 'applied';
};
export type Page<T> = { page: number; pages: number; items: T[] };
export type Confirmation = {
  action: ActionCode;
  reason: string;
  revision: string;
  request_id: string;
};

function validId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]{0,18}$/.test(value);
}

function parsesAccount(value: unknown): value is AccountRow {
  return (
    object(value) &&
    validId(value.id) &&
    typeof value.email === 'string' &&
    typeof value.role === 'string' &&
    Object.hasOwn(roles, value.role) &&
    typeof value.status === 'string' &&
    Object.hasOwn(statuses, value.status)
  );
}

function parsesAction(value: unknown): value is AccountAction {
  return (
    object(value) &&
    typeof value.code === 'string' &&
    Object.hasOwn(actionLabels, value.code) &&
    Array.isArray(value.reasons) &&
    value.reasons.length > 0 &&
    value.reasons.every(
      (reason) =>
        object(reason) &&
        typeof reason.code === 'string' &&
        Object.hasOwn(reasons, reason.code) &&
        typeof reason.label === 'string',
    )
  );
}

function parsesDetail(value: unknown): value is AccountDetail {
  if (!object(value)) return false;
  return (
    (value.revision === '0' || validId(value.revision)) &&
    Array.isArray(value.actions) &&
    value.actions.every(parsesAction) &&
    parsesAccount(value)
  );
}

function parsesEvent(value: unknown): value is AuditEvent {
  return (
    object(value) &&
    validId(value.id) &&
    validId(value.target) &&
    (value.origin === 'account' || value.origin === 'operator') &&
    typeof value.actor === 'string' &&
    typeof value.action === 'string' &&
    Object.hasOwn(auditActions, value.action) &&
    typeof value.reason === 'string' &&
    Object.hasOwn(reasons, value.reason) &&
    typeof value.occurred_at === 'string' &&
    Number.isFinite(Date.parse(value.occurred_at)) &&
    value.result === 'applied'
  );
}

function invalidResponse(): never {
  throw new AccessError(
    'La respuesta no confirma la operación.',
    'invalid_response',
  );
}

function readPage<T>(
  data: unknown,
  parses: (value: unknown) => value is T,
): Page<T> {
  if (
    !object(data) ||
    typeof data.page !== 'number' ||
    typeof data.pages !== 'number' ||
    !Number.isInteger(data.page) ||
    !Number.isInteger(data.pages) ||
    data.page < 1 ||
    data.pages < data.page ||
    !Array.isArray(data.items) ||
    !data.items.every(parses)
  )
    return invalidResponse();
  return { page: data.page, pages: data.pages, items: data.items };
}

function send(
  owner: number,
  path: string,
  signal?: AbortSignal,
  body?: unknown,
  csrf?: string,
) {
  return http(root + path, body, csrf, signal, {
    'X-Administration-Account': String(owner),
  });
}

export async function readAccounts(
  owner: number,
  section: 'cuentas' | 'personal',
  page: number,
  signal: AbortSignal,
) {
  const { data } = await send(
    owner,
    (section === 'personal' ? '/staff/' : '/accounts/') + '?page=' + page,
    signal,
  );
  return readPage(data, parsesAccount);
}

export async function searchAccounts(
  owner: number,
  query: string,
  page: number,
  csrf: string,
  signal: AbortSignal,
) {
  const { data } = await send(
    owner,
    '/accounts/search/',
    signal,
    { query, page },
    csrf,
  );
  return readPage(data, parsesAccount);
}

export async function readAccountDetail(
  owner: number,
  target: string,
  signal: AbortSignal,
) {
  const { data } = await send(owner, `/accounts/${target}/`, signal);
  if (!parsesDetail(data) || data.id !== target) return invalidResponse();
  return data;
}

export async function readAudit(
  owner: number,
  page: number,
  signal: AbortSignal,
) {
  const { data } = await send(owner, '/audit/?page=' + page, signal);
  return readPage(data, parsesEvent);
}

export async function readConfirmation(
  owner: number,
  target: string,
  confirmation: Confirmation,
  signal: AbortSignal,
) {
  const { data } = await send(
    owner,
    '/audit/?request_id=' + encodeURIComponent(confirmation.request_id),
    signal,
  );
  if (!object(data)) return invalidResponse();
  if (data.event === null) return null;
  return confirmed(data, target, confirmation);
}

export async function commitConfirmation(
  owner: number,
  target: string,
  confirmation: Confirmation,
  csrf: string,
) {
  const { data } = await send(
    owner,
    `/accounts/${target}/actions/`,
    undefined,
    confirmation,
    csrf,
  );
  return confirmed(data, target, confirmation);
}

function confirmed(data: unknown, target: string, confirmation: Confirmation) {
  if (
    !object(data) ||
    !parsesEvent(data.event) ||
    data.event.target !== target ||
    data.event.action !== confirmation.action ||
    data.event.reason !== confirmation.reason
  )
    return invalidResponse();
  return data.event;
}

export function auditActionLabel(event: AuditEvent) {
  return auditActions[event.action];
}
