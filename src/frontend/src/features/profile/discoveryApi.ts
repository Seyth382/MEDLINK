import { AccessError, http, object } from '@/shared/http';
import { parsePreview, type Preview } from './visibilityApi';

export type Username = {
  username: string | null;
  version: number;
  operation_id: string | null;
  updated_at: string | null;
};
export type UsernameCommand = {
  username: string | null;
  version: number;
  operation_id: string;
};
export type Candidate = {
  username: string;
  display_name: string;
  profession: string;
};
export type VisibleProfile = Candidate & Preview;
export type Search = {
  mode: 'username' | 'name';
  criterion: string;
  page: number;
};
export type SearchResult = {
  count: number;
  page: number;
  previous_page: number | null;
  next_page: number | null;
  results: Candidate[];
};
function exact(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  return (
    object(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}
function invalid(): never {
  throw new AccessError(
    'No se pudo interpretar el perfil consultado.',
    'invalid_response',
  );
}
function username(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9_]{3,30}$/.test(value);
}
function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
export function parseUsername(value: unknown): Username {
  if (
    !exact(value, ['username', 'version', 'operation_id', 'updated_at']) ||
    !(value.username === null || username(value.username)) ||
    !integer(value.version)
  )
    invalid();
  if (value.version === 0) {
    if (
      value.username !== null ||
      value.operation_id !== null ||
      value.updated_at !== null
    )
      invalid();
  } else if (
    typeof value.operation_id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value.operation_id,
    ) ||
    typeof value.updated_at !== 'string' ||
    Number.isNaN(Date.parse(value.updated_at))
  )
    invalid();
  return value as Username;
}
export function parseCandidate(value: unknown): Candidate {
  if (
    !exact(value, ['username', 'display_name', 'profession']) ||
    !username(value.username) ||
    typeof value.display_name !== 'string' ||
    [...value.display_name].length > 80 ||
    typeof value.profession !== 'string' ||
    [...value.profession].length > 100
  )
    invalid();
  return value as Candidate;
}
export function parseSearchResult(value: unknown): SearchResult {
  if (
    !exact(value, ['count', 'page', 'previous_page', 'next_page', 'results']) ||
    !integer(value.count) ||
    !integer(value.page) ||
    value.page < 1 ||
    value.previous_page !== (value.page > 1 ? value.page - 1 : null) ||
    value.next_page !==
      (value.page * 20 < value.count ? value.page + 1 : null) ||
    !Array.isArray(value.results) ||
    value.results.length > 20
  )
    invalid();
  const results = value.results.map(parseCandidate);
  // El servidor define el orden con su collation; solo comprobamos duplicados.
  if (new Set(results.map((item) => item.username)).size !== results.length)
    invalid();
  return { ...value, results } as SearchResult;
}
export function parseVisibleProfile(value: unknown): VisibleProfile {
  if (!exact(value, ['username', 'display_name', 'profession', 'sections']))
    invalid();
  return {
    ...parseCandidate({
      username: value.username,
      display_name: value.display_name,
      profession: value.profession,
    }),
    ...parsePreview({ sections: value.sections }),
  };
}
export async function readUsername() {
  return parseUsername((await http('/api/profile/username/')).data);
}
export async function writeUsername(body: UsernameCommand, csrf: string) {
  const response = await http('/api/profile/username/', body, csrf);
  if (response.status !== 200) invalid();
  return parseUsername(response.data);
}
export async function searchProfiles(body: Search, csrf: string) {
  const response = await http('/api/profiles/search/', body, csrf);
  if (response.status !== 200) invalid();
  const result = parseSearchResult(response.data);
  if (result.page !== body.page) invalid();
  return result;
}
export async function readVisibleProfile(name: string) {
  const result = parseVisibleProfile(
    (await http(`/api/profiles/by-username/${encodeURIComponent(name)}/`)).data,
  );
  if (result.username !== name.toLowerCase()) invalid();
  return result;
}

export async function searchPartialUsername(
  criterion: string,
  page: number,
  csrf: string,
  signal: AbortSignal,
) {
  const response = await http(
    '/api/profiles/search/',
    { mode: 'username_partial', criterion, page },
    csrf,
    signal,
  );
  if (response.status !== 200) invalid();
  const result = parseSearchResult(response.data);
  if (result.page !== page) invalid();
  return result;
}
