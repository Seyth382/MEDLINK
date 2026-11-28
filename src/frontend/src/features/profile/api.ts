import { AccessError, http } from '@/shared/http';

export const STEPS = [
  'name',
  'birth',
  'allergies',
  'conditions',
  'medications',
  'therapies',
  'blood',
] as const;
export type Step = (typeof STEPS)[number];
const LEGACY_TREATMENTS_STEP = 'treatments';
const PROFILE_HEADERS = { 'X-Medlink-Profile-Contract': '2' };
export const DECLARED_TREATMENT_LABELS = {
  medications: 'Medicamentos',
  therapies: 'Otros tratamientos',
} as const;
export const SECTIONS = [...STEPS, 'profession', 'avatar'] as const;
export const AVATARS = [
  'default',
  'man',
  'woman',
  'doctor_man',
  'doctor_woman',
] as const;
export type Avatar = (typeof AVATARS)[number];
export const AVATAR_LABELS: Record<Avatar, string> = {
  default: 'Icono predeterminado',
  man: 'Hombre',
  woman: 'Mujer',
  doctor_man: 'Doctor',
  doctor_woman: 'Doctora',
};
export type EditableSection = (typeof SECTIONS)[number];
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
  medications: Section;
  therapies: Section;
  blood: { state: Exclude<ResponseState, 'none'>; value: string };
};
export type Data = StepData[Step] | { profession: string } | { avatar: Avatar };
export type SavedSection<T = Data> = {
  data: T;
  version: number;
  operation_id: string | null;
  updated_at: string | null;
  source: 'self_declared' | null;
};
export type Profile = {
  initialized: boolean;
  offered_at: string | null;
  offer_operation_id: string | null;
  journey: {
    status: 'pending' | 'in_progress' | 'omitted' | 'completed';
    last_saved_step: Step | typeof LEGACY_TREATMENTS_STEP | '';
    version: number;
    operation_id: string | null;
    action: string;
  };
  profession: SavedSection<{ profession: string }>;
  avatar: SavedSection<{ avatar: Avatar }>;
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
function validData(step: EditableSection, data: unknown) {
  if (!object(data)) return false;
  if (step === 'avatar')
    return (
      typeof data.avatar === 'string' &&
      AVATARS.some((value) => value === data.avatar)
    );
  if (step === 'profession')
    return (
      typeof data.profession === 'string' && [...data.profession].length <= 100
    );
  if (step === 'name') return typeof data.display_name === 'string';
  if (step === 'birth') return nullableString(data.birth_date);
  if (step === 'blood')
    return (
      ['unanswered', 'unknown', 'provided'].includes(String(data.state)) &&
      typeof data.value === 'string'
    );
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
    !['', ...STEPS, LEGACY_TREATMENTS_STEP].includes(
      String(data.journey.last_saved_step),
    ) ||
    !version(data.journey.version) ||
    !nullableString(data.journey.operation_id) ||
    typeof data.journey.action !== 'string' ||
    !object(data.steps)
  )
    throw new AccessError(
      'No se pudo interpretar el perfil.',
      'invalid_response',
    );
  for (const step of SECTIONS) {
    const value =
      step === 'profession' || step === 'avatar'
        ? data[step]
        : data.steps[step];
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
  const { data } = await http(
    '/api/profile/',
    undefined,
    undefined,
    undefined,
    PROFILE_HEADERS,
  );
  return parseProfile(data);
}
export async function writeProfile(route: string, body: unknown, csrf: string) {
  const result = await http(
    `/api/profile/${route}/`,
    body,
    csrf,
    undefined,
    PROFILE_HEADERS,
  );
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
  if (profile.journey.status === 'completed') return STEPS.length;
  const last = profile.journey.last_saved_step;
  if (last === '') return 0;
  return (
    STEPS.indexOf(last === LEGACY_TREATMENTS_STEP ? 'therapies' : last) + 1
  );
}

export function savedSection(
  profile: Profile,
  section: EditableSection,
): SavedSection {
  return section === 'profession' || section === 'avatar'
    ? profile[section]
    : profile.steps[section];
}
export function editorSection(pathname: string): EditableSection | null {
  pathname = pathname.replace(/\/+$/, '');
  const section = pathname.startsWith('/perfil/editar/')
    ? pathname.slice('/perfil/editar/'.length)
    : '';
  return SECTIONS.find((item) => item === section) ?? null;
}

export function profileMode(pathname: string) {
  const path = pathname.replace(/\/+$/, '');
  if (path === '/perfil') return 'overview';
  if (path === '/perfil/configuracion') return 'questionnaire';
  return editorSection(path) ? 'editor' : null;
}
