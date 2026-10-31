export type Account = { id: number; email: string };
export type FieldErrors = Record<string, string[]>;
export class AccessError extends Error {
  constructor(
    message: string,
    public code: string,
    public errors: FieldErrors = {},
    public retryAfter?: string,
  ) {
    super(message);
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function request(
  route: string,
  body?: Record<string, string>,
  token?: string,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${route}/`, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body
        ? { 'Content-Type': 'application/json', 'X-CSRFToken': token ?? '' }
        : {},
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new AccessError(
      'No se pudo conectar con MEDLINK.',
      'connection_error',
    );
  }
  let data: unknown;
  try {
    data = response.status === 204 ? null : await response.json();
  } catch {
    throw new AccessError(
      'No se pudo interpretar la respuesta.',
      'invalid_response',
    );
  }
  if (!response.ok) {
    if (
      !object(data) ||
      typeof data.code !== 'string' ||
      typeof data.message !== 'string'
    ) {
      throw new AccessError(
        'No se pudo interpretar la respuesta.',
        'invalid_response',
      );
    }
    const errors: FieldErrors = {};
    if (object(data.errors)) {
      for (const [field, messages] of Object.entries(data.errors)) {
        if (
          Array.isArray(messages) &&
          messages.every((message) => typeof message === 'string')
        ) {
          errors[field] = messages as string[];
        }
      }
    }
    throw new AccessError(
      data.message,
      data.code,
      errors,
      response.headers.get('Retry-After') ?? undefined,
    );
  }
  const valid =
    route === 'csrf'
      ? response.status === 200 &&
        object(data) &&
        typeof data.csrf_token === 'string'
      : route === 'session'
        ? response.status === 200 &&
          object(data) &&
          typeof data.authenticated === 'boolean'
        : route === 'me'
          ? response.status === 200 &&
            object(data) &&
            typeof data.id === 'number' &&
            typeof data.email === 'string'
          : route === 'register'
            ? response.status === 201 &&
              object(data) &&
              typeof data.message === 'string'
            : response.status === 204;
  if (!valid)
    throw new AccessError(
      'La respuesta no confirma la operación.',
      'invalid_response',
    );
  return data;
}

export async function prepareCsrf(): Promise<string> {
  const data = (await request('csrf')) as { csrf_token: string };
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
