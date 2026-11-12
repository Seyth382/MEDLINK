import { AccessError, object, responseJson } from '@/shared/http';

export const CATEGORIES = {
  examen: 'Examen',
  receta: 'Receta',
  informe: 'Informe',
  otro: 'Otro',
} as const;
export const MAX_BYTES = 10_485_760;
export type Category = keyof typeof CATEGORIES;
export type MedicalDocument = {
  id: string;
  title: string;
  category: Category;
  document_date: string | null;
  original_name: string;
  format: 'PDF' | 'JPEG' | 'PNG';
  size: number;
  uploaded_at: string;
};
const invalid = () =>
  new AccessError(
    'No se pudo interpretar la respuesta de documentos.',
    'invalid_response',
  );
export function parseDocument(value: unknown): MedicalDocument {
  if (
    !object(value) ||
    typeof value.id !== 'string' ||
    !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value.id) ||
    typeof value.title !== 'string' ||
    !value.title ||
    typeof value.category !== 'string' ||
    !Object.hasOwn(CATEGORIES, value.category) ||
    !(
      value.document_date === null ||
      (typeof value.document_date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(value.document_date))
    ) ||
    typeof value.original_name !== 'string' ||
    !['PDF', 'JPEG', 'PNG'].includes(String(value.format)) ||
    !Number.isSafeInteger(value.size) ||
    Number(value.size) <= 0 ||
    Number(value.size) > MAX_BYTES ||
    typeof value.uploaded_at !== 'string' ||
    !Number.isFinite(Date.parse(value.uploaded_at))
  )
    throw invalid();
  return value as MedicalDocument;
}
async function transfer(url: string, options: RequestInit = {}) {
  try {
    return await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options,
    });
  } catch {
    throw new AccessError(
      'No se pudo conectar con MEDLINK.',
      'connection_error',
    );
  }
}
export async function readDocuments(page = 1, signal?: AbortSignal) {
  const response = await transfer(`/api/documents/?page=${page}`, { signal });
  const { data, status } = await responseJson(response);
  if (
    status !== 200 ||
    !object(data) ||
    !Array.isArray(data.results) ||
    !Number.isSafeInteger(data.count) ||
    !(data.next === null || typeof data.next === 'string')
  )
    throw invalid();
  let next: number | null = null;
  if (typeof data.next === 'string') {
    const url = new URL(data.next, window.location.origin);
    next = Number(url.searchParams.get('page'));
    if (
      url.pathname !== '/api/documents/' ||
      !Number.isSafeInteger(next) ||
      next <= page
    )
      throw invalid();
  }
  return { documents: data.results.map(parseDocument), next };
}
export async function readDocument(id: string, signal?: AbortSignal) {
  const { data, status } = await responseJson(
    await transfer(`/api/documents/${encodeURIComponent(id)}/`, { signal }),
  );
  if (status !== 200) throw invalid();
  const value = parseDocument(data);
  if (value.id !== id) throw invalid();
  return value;
}
export async function uploadDocument(body: FormData, csrf: string) {
  const { data, status } = await responseJson(
    await transfer('/api/documents/', {
      method: 'POST',
      headers: { 'X-CSRFToken': csrf },
      body,
    }),
  );
  if (
    !object(data) ||
    typeof data.reused !== 'boolean' ||
    (data.reused ? status !== 200 : status !== 201)
  )
    throw invalid();
  return { document: parseDocument(data.document), reused: data.reused };
}
export async function downloadDocument(
  document: MedicalDocument,
  signal?: AbortSignal,
) {
  return downloadOriginal(
    document,
    `/api/documents/${document.id}/download/`,
    signal,
  );
}
export async function downloadOriginal(
  document: MedicalDocument,
  endpoint: string,
  signal?: AbortSignal,
) {
  const response = await transfer(endpoint, { signal });
  if (!response.ok) {
    await responseJson(response);
    throw invalid();
  }
  const types = {
    PDF: 'application/pdf',
    JPEG: 'image/jpeg',
    PNG: 'image/png',
  };
  if (
    response.status !== 200 ||
    response.headers.get('Content-Type') !== types[document.format] ||
    Number(response.headers.get('Content-Length')) !== document.size
  )
    throw invalid();
  let blob: Blob;
  try {
    blob = await response.blob();
  } catch {
    throw new AccessError(
      'La descarga se interrumpió. Vuelve a intentar.',
      'connection_error',
    );
  }
  if (blob.size !== document.size) throw invalid();
  return blob;
}
