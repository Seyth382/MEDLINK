import { AccessError, http } from '@/shared/http';

export const STEPS = [
  'name',
  'birth',
  'allergies',
  'conditions',
  'treatments',
  'blood',
] as const;
export type Step = (typeof STEPS)[number];
export type ResponseState = 'unanswered' | 'unknown' | 'none' | 'provided';
export type Entry = { id?: string | null; text: string };
export type Section = {
  state: ResponseState;
  entries: Entry[];
  discard_entries?: boolean;
};
export type StepData = {
  name: { display_name: string };
  birth: { birth_date: string | null };
  allergies: Section;
  conditions: Section;
  treatments: { medications: Section; therapies: Section };
  blood: { state: Exclude<ResponseState, 'none'>; value: string };
};
export type Data = StepData[Step];
export type Profile = {
  initialized: boolean;
  offered_at: string | null;
  offer_operation_id: string | null;
  journey: {
    status: 'pending' | 'in_progress' | 'omitted' | 'completed';
    last_saved_step: Step | '';
    version: number;
    operation_id: string | null;
    action: string;
  };
  steps: {
    [K in Step]: {
      data: StepData[K];
      version: number;
      operation_id: string | null;
      updated_at: string | null;
      source: 'self_declared' | null;
    };
  };
};
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const nullableString = (value: unknown) =>
  value === null || typeof value === 'string';
const version = (value: unknown) =>
  Number.isSafeInteger(value) && Number(value) >= 0;
function section(value: unknown): boolean {
  return (
    object(value) &&
    ['unanswered', 'unknown', 'none', 'provided'].includes(
      String(value.state),
    ) &&
    Array.isArray(value.entries) &&
    value.entries.length <= 20 &&
    value.entries.every(
      (entry: unknown) =>
        object(entry) &&
        typeof entry.text === 'string' &&
        typeof entry.id === 'string',
    )
  );
}
function validData(step: Step, data: unknown) {
  if (!object(data)) return false;
  if (step === 'name') return typeof data.display_name === 'string';
  if (step === 'birth') return nullableString(data.birth_date);
  if (step === 'blood')
    return (
      ['unanswered', 'unknown', 'provided'].includes(String(data.state)) &&
      typeof data.value === 'string'
    );
  if (step === 'treatments')
    return section(data.medications) && section(data.therapies);
  return section(data);
}
function parseProfile(data: unknown): Profile {
  if (
    !object(data) ||
    typeof data.initialized !== 'boolean' ||
    !nullableString(data.offered_at) ||
    !nullableString(data.offer_operation_id) ||
    !object(data.journey) ||
    !['pending', 'in_progress', 'omitted', 'completed'].includes(
      String(data.journey.status),
    ) ||
    !['', ...STEPS].includes(String(data.journey.last_saved_step)) ||
    !version(data.journey.version) ||
    !nullableString(data.journey.operation_id) ||
    typeof data.journey.action !== 'string' ||
    !object(data.steps)
  )
    throw new AccessError(
      'No se pudo interpretar el perfil.',
      'invalid_response',
    );
  for (const step of STEPS) {
    const value = data.steps[step];
    if (
      !object(value) ||
      !version(value.version) ||
      !nullableString(value.operation_id) ||
      !nullableString(value.updated_at) ||
      ![null, 'self_declared'].includes(value.source as null | string) ||
      !validData(step, value.data)
    )
      throw new AccessError(
        'No se pudo interpretar el perfil.',
        'invalid_response',
      );
  }
  return data as Profile;
}
export async function readProfile() {
  return parseProfile((await http('/api/profile/')).data);
}
export async function writeProfile(route: string, body: unknown, csrf: string) {
  const result = await http(`/api/profile/${route}/`, body, csrf);
  if (result.status !== 200)
    throw new AccessError('No se confirmó el guardado.', 'invalid_response');
  if (route === 'offer') {
    if (!object(result.data) || typeof result.data.granted !== 'boolean')
      throw new AccessError(
        'No se confirmó el ofrecimiento.',
        'invalid_response',
      );
    return {
      profile: parseProfile(result.data.profile),
      granted: result.data.granted,
    };
  }
  return { profile: parseProfile(result.data), granted: false };
}
export function resume(profile: Profile) {
  return profile.journey.status === 'completed'
    ? STEPS.length
    : profile.journey.last_saved_step === ''
      ? 0
      : STEPS.indexOf(profile.journey.last_saved_step) + 1;
}
