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

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function http(
  url: string,
  body?: unknown,
  token?: string,
  signal?: AbortSignal,
  headers?: Record<string, string>,
): Promise<{ data: unknown; status: number }> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
      headers: {
        ...headers,
        ...(body
          ? { 'Content-Type': 'application/json', 'X-CSRFToken': token ?? '' }
          : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new AccessError(
      'No se pudo conectar con MEDLINK.',
      'connection_error',
    );
  }
  return responseJson(response);
}

export async function responseJson(response: Response) {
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
    function collect(value: unknown, path: string) {
      if (typeof value === 'string')
        errors[path] = [...(errors[path] ?? []), value];
      else if (Array.isArray(value))
        value.forEach((item) => collect(item, path));
      else if (object(value))
        for (const [key, item] of Object.entries(value))
          collect(item, path ? `${path}.${key}` : key);
    }
    if (object(data.errors)) collect(data.errors, '');
    throw new AccessError(
      data.message,
      data.code,
      errors,
      response.headers.get('Retry-After') ?? undefined,
    );
  }
  return { data, status: response.status };
}
