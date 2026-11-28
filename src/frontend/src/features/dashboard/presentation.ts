import type { Profile, ResponseState, Section } from '@/features/profile/api';
import { DECLARED_TREATMENT_LABELS } from '@/features/profile/api';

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
  const { name, allergies, conditions, medications, therapies, blood } =
    profile.steps;
  const displayName = name.data.display_name.trim();
  const medicationState = medications.data.state;
  return {
    greeting: displayName ? `¡Hola, ${displayName}!` : '¡Hola!',
    medicationCount:
      medicationState === 'provided'
        ? medications.data.entries.length
        : medicationState === 'none'
          ? 0
          : null,
    medicationState:
      medicationState === 'unknown' ? 'Desconocido' : 'Sin responder',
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
        DECLARED_TREATMENT_LABELS.medications,
        medications.data,
        'Declaras no tomar medicamentos.',
        medications,
      ),
      section(
        DECLARED_TREATMENT_LABELS.therapies,
        therapies.data,
        'Declaras no seguir otros tratamientos.',
        therapies,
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
