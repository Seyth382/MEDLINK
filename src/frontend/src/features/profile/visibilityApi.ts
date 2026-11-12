import { AccessError, http, object } from '@/shared/http';
import type { ResponseState } from './api';

export const VISIBILITY_KEYS = [
  'allergies',
  'conditions',
  'medications',
  'therapies',
  'blood',
] as const;
export type VisibilityKey = (typeof VISIBILITY_KEYS)[number];
export type Selection = Record<VisibilityKey, boolean>;
export type Visibility = {
  initialized: boolean;
  data: Selection;
  version: number;
  operation_id: string | null;
  updated_at: string | null;
};
type Metadata = { source: 'self_declared' | null; updated_at: string | null };
export type PreviewSection = Metadata &
  (
    | { state: ResponseState; entries: string[] }
    | { state: Exclude<ResponseState, 'none'>; value: string }
  );
export type Preview = {
  sections: Partial<Record<VisibilityKey, PreviewSection>>;
};
const uuid = (value: unknown) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const date = (value: unknown) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));
function exact(
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> {
  return (
    object(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}
function invalid(): never {
  throw new AccessError(
    'No se pudo interpretar la visibilidad.',
    'invalid_response',
  );
}
export function parseVisibility(value: unknown): Visibility {
  if (
    !exact(value, [
      'initialized',
      'data',
      'version',
      'operation_id',
      'updated_at',
    ]) ||
    typeof value.initialized !== 'boolean' ||
    !Number.isSafeInteger(value.version) ||
    Number(value.version) < 0 ||
    !exact(value.data, VISIBILITY_KEYS) ||
    !Object.values(value.data).every((item) => typeof item === 'boolean')
  )
    invalid();
  if (value.initialized) {
    if (
      Number(value.version) < 1 ||
      !uuid(value.operation_id) ||
      !date(value.updated_at)
    )
      invalid();
  } else if (
    value.version !== 0 ||
    value.operation_id !== null ||
    value.updated_at !== null ||
    !Object.values(value.data).every(Boolean)
  )
    invalid();
  return value as Visibility;
}
export function parsePreview(value: unknown): Preview {
  if (
    !exact(value, ['sections']) ||
    !object(value.sections) ||
    Object.keys(value.sections).some(
      (key) => !VISIBILITY_KEYS.includes(key as VisibilityKey),
    )
  )
    invalid();
  for (const [key, section] of Object.entries(value.sections)) {
    if (
      !exact(section, [
        'state',
        key === 'blood' ? 'value' : 'entries',
        'source',
        'updated_at',
      ]) ||
      ![null, 'self_declared'].includes(section.source as null | string) ||
      !(section.updated_at === null || date(section.updated_at)) ||
      (section.source === null && section.updated_at !== null)
    )
      invalid();
    if (key === 'blood') {
      if (
        !['unanswered', 'unknown', 'provided'].includes(
          String(section.state),
        ) ||
        (section.state === 'provided'
          ? !['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(
              String(section.value),
            )
          : section.value !== '')
      )
        invalid();
    } else if (
      !['unanswered', 'unknown', 'none', 'provided'].includes(
        String(section.state),
      ) ||
      !Array.isArray(section.entries) ||
      section.entries.length > 20 ||
      section.entries.some(
        (text: unknown) =>
          typeof text !== 'string' || !text.trim() || [...text].length > 200,
      ) ||
      (section.state === 'provided') !== section.entries.length > 0
    )
      invalid();
  }
  return value as Preview;
}
export async function readVisibility() {
  return parseVisibility((await http('/api/profile/visibility/')).data);
}
export async function readPreview() {
  return parsePreview((await http('/api/profile/visibility/preview/')).data);
}
export type VisibilityCommand = {
  version: number;
  operation_id: string;
  data: Selection;
};
export async function writeVisibility(body: VisibilityCommand, csrf: string) {
  const response = await http('/api/profile/visibility/', body, csrf);
  if (response.status !== 200) invalid();
  return parseVisibility(response.data);
}
export function visibilityMode(pathname: string) {
  const path = pathname.replace(/\/+$/, '');
  return path === '/perfil/visibilidad'
    ? 'settings'
    : path === '/perfil/visibilidad/vista-previa'
      ? 'preview'
      : null;
}
