export type Account = { id: number; email: string; can_administer?: true };
import { AccessError, http, object } from '@/shared/http';
export { AccessError } from '@/shared/http';
export type { FieldErrors } from '@/shared/http';

export async function request(
  route: string,
  body?: Record<string, string>,
  token?: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const { data, status } = await http(
    `/api/auth/${route}/`,
    body,
    token,
    signal,
  );
  const valid =
    route === 'csrf'
      ? status === 200 && object(data) && typeof data.csrf_token === 'string'
      : route === 'session'
        ? status === 200 &&
          object(data) &&
          typeof data.authenticated === 'boolean'
        : route === 'me'
          ? status === 200 &&
            object(data) &&
            typeof data.id === 'number' &&
            typeof data.email === 'string' &&
            (data.can_administer === undefined || data.can_administer === true)
          : route === 'register'
            ? status === 201 && object(data) && typeof data.message === 'string'
            : status === 204;
  if (!valid)
    throw new AccessError(
      'La respuesta no confirma la operación.',
      'invalid_response',
    );
  return data;
}

export async function prepareCsrf(signal?: AbortSignal): Promise<string> {
  const data = (await request('csrf', undefined, undefined, signal)) as {
    csrf_token: string;
  };
  return data.csrf_token;
}

export async function readAccount(): Promise<Account | null> {
  const session = (await request('session')) as { authenticated: boolean };
  if (!session.authenticated) return null;
  try {
    return (await request('me')) as Account;
  } catch (error) {
    if (error instanceof AccessError && error.code === 'session_required')
      return null;
    throw error;
  }
}
