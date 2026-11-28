import {
  documentSummary,
  parsePage,
  type HistoryDocument,
} from '@/features/history/treatmentsApi';
import { AccessError, http, object } from '@/shared/http';

export type Exam = HistoryDocument & {
  treatments: { id: string; name: string }[];
};
const path = 'exams/';
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const invalid = () =>
  new AccessError(
    'No se pudo interpretar la respuesta de Exámenes.',
    'invalid_response',
  );

export async function readExams(page: number, signal: AbortSignal) {
  const { data, status } = await http(
    `/api/history/${path}?page=${page}`,
    undefined,
    undefined,
    signal,
  );
  if (status !== 200) throw invalid();
  const result = parsePage(data, path, page, (value): Exam => {
    const document = documentSummary(value);
    if (
      !object(value) ||
      document.category !== 'examen' ||
      !Array.isArray(value.treatments)
    )
      throw invalid();
    const seen = new Set<string>();
    const treatments = value.treatments.map((item: unknown) => {
      if (
        !object(item) ||
        typeof item.id !== 'string' ||
        !uuid.test(item.id) ||
        typeof item.name !== 'string' ||
        !item.name.trim() ||
        [...item.name].length > 100 ||
        seen.has(item.id.toLowerCase())
      )
        throw invalid();
      seen.add(item.id.toLowerCase());
      return { id: item.id, name: item.name };
    });
    return { ...document, treatments };
  });
  if (
    new Set(result.results.map((item) => item.id.toLowerCase())).size !==
      result.results.length ||
    result.results.length !== Math.min(20, result.count - (page - 1) * 20)
  )
    throw invalid();
  return result;
}
