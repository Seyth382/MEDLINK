import type { Profile, ResponseState, Section } from '@/features/profile/api';

export type SummarySection = {
  title: string;
  state: ResponseState;
  entries: string[];
  remaining: number;
  message: string;
  updatedAt: string | null;
  source: 'self_declared' | null;
};

function section(
  title: string,
  data: Section,
  negative: string,
  metadata: { updated_at: string | null; source: 'self_declared' | null },
): SummarySection {
  return {
    title,
    state: data.state,
    entries:
      data.state === 'provided'
        ? data.entries.slice(0, 3).map((entry) => entry.text)
        : [],
    remaining:
      data.state === 'provided' ? Math.max(0, data.entries.length - 3) : 0,
    message:
      data.state === 'none'
        ? negative
        : data.state === 'unknown'
          ? 'Desconocido'
          : 'Sin responder',
    updatedAt: metadata.updated_at,
    source: metadata.source,
  };
}

export function dashboardPresentation(profile: Profile) {
  const { name, allergies, conditions, treatments, blood } = profile.steps;
  const displayName = name.data.display_name.trim();
  const medications = treatments.data.medications;
  return {
    greeting: displayName ? `¡Hola, ${displayName}!` : '¡Hola!',
    medicationCount:
      medications.state === 'provided'
        ? medications.entries.length
        : medications.state === 'none'
          ? 0
          : null,
    medicationState:
      medications.state === 'unknown' ? 'Desconocido' : 'Sin responder',
    reminder:
      profile.journey.status === 'completed'
        ? null
        : profile.journey.status === 'pending'
          ? 'Completa tu perfil'
          : 'Retoma tu perfil',
    sections: [
      section(
        'Condiciones',
        conditions.data,
        'Declaras no tener condiciones.',
        conditions,
      ),
      section(
        'Alergias',
        allergies.data,
        'Declaras no tener alergias.',
        allergies,
      ),
      section(
        'Medicamentos',
        medications,
        'Declaras no tomar medicamentos.',
        treatments,
      ),
      section(
        'Otras terapias',
        treatments.data.therapies,
        'Declaras no realizar otras terapias.',
        treatments,
      ),
      {
        title: 'Grupo sanguíneo',
        state: blood.data.state,
        entries: blood.data.state === 'provided' ? [blood.data.value] : [],
        remaining: 0,
        message:
          blood.data.state === 'unknown' ? 'Desconocido' : 'Sin responder',
        updatedAt: blood.updated_at,
        source: blood.source,
      },
    ] satisfies SummarySection[],
  };
}

export function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('es-CL', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}
