import { formatUpdatedAt } from '@/features/dashboard/presentation';
import { DECLARED_TREATMENT_LABELS } from './api';
import {
  VISIBILITY_KEYS,
  type VisibilityKey,
  type Preview,
} from './visibilityApi';

const LABELS: Record<VisibilityKey, string> = {
  allergies: 'Alergias',
  conditions: 'Condiciones de salud',
  ...DECLARED_TREATMENT_LABELS,
  blood: 'Grupo sanguíneo',
};
const STATES = {
  unanswered: 'Sin responder',
  unknown: 'Desconocido',
  none: 'Declaro no tener',
  provided: 'Información ingresada',
};
export function VisibleHealth({ preview }: { preview: Preview }) {
  if (Object.keys(preview.sections).length === 0)
    return (
      <p role="status" className="profile-panel">
        No hay información de salud visible.
      </p>
    );
  return (
    <div className="profile-sections">
      <p className="profile-disclaimer">
        Información declarada por el titular, sin validación clínica. La última
        actualización es una fecha técnica, no una fecha de diagnóstico.
      </p>
      {VISIBILITY_KEYS.map((key) => {
        const section = preview.sections[key];
        if (!section) return null;
        return (
          <section
            className="profile-section"
            key={key}
            aria-label={LABELS[key]}
          >
            <h2>{LABELS[key]}</h2>
            <p className="mt-3">{STATES[section.state]}</p>
            {'entries' in section && section.entries.length > 0 && (
              <ul className="mt-3 list-inside list-disc space-y-2">
                {section.entries.map((entry, index) => (
                  <li key={index}>{entry}</li>
                ))}
              </ul>
            )}
            {'value' in section && section.value && (
              <p className="mt-3 text-2xl">{section.value}</p>
            )}
            {section.source && (
              <p className="mt-4 text-sm text-slate-600">
                Declarado por el titular
              </p>
            )}
            {section.updated_at && (
              <p className="mt-2 text-sm text-slate-600">
                Última actualización: {formatUpdatedAt(section.updated_at)}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
