import { expect, it } from 'vitest';
import { profileFixture } from '@/test/profileFixture';
import { dashboardPresentation, formatUpdatedAt } from './presentation';

it('usa el nombre guardado o un saludo neutro sin identidad del mockup', () => {
  const profile = profileFixture();
  expect(dashboardPresentation(profile).greeting).toBe('¡Hola!');
  profile.steps.name.data.display_name = '  Persona ficticia  ';
  expect(dashboardPresentation(profile).greeting).toBe(
    '¡Hola, Persona ficticia!',
  );
});

it.each([
  ['unanswered', null, 'Sin responder'],
  ['unknown', null, 'Desconocido'],
  ['none', 0, 'Declaras no tomar medicamentos.'],
  ['provided', 20, ''],
] as const)(
  'conserva el estado %s de medicamentos y su recuento',
  (state, count, message) => {
    const profile = profileFixture();
    profile.steps.medications.data = {
      state,
      entries:
        state === 'provided'
          ? Array.from({ length: 20 }, (_, index) => ({
              id: String(index),
              text: 'Medicación declarada ficticia',
            }))
          : [],
    };
    profile.steps.therapies.data = {
      state: 'provided',
      entries: [{ id: 'terapia', text: 'Otro tratamiento ficticio' }],
    };
    const result = dashboardPresentation(profile);
    expect(result.medicationCount).toBe(count);
    expect(
      result.sections.find((section) => section.title === 'Otros tratamientos')
        ?.entries,
    ).toEqual(['Otro tratamiento ficticio']);
    const section = result.sections.find(
      (section) => section.title === 'Medicamentos',
    )!;
    expect(section.state).toBe(state);
    if (state === 'provided') {
      expect(section.entries).toHaveLength(3);
      expect(section.remaining).toBe(17);
    } else {
      expect(section.message).toBe(message);
      expect(section.entries).toEqual([]);
    }
  },
);

it('conserva orden, textos completos, procedencia e instante sin mutar el perfil', () => {
  const profile = profileFixture();
  profile.steps.allergies.data = {
    state: 'provided',
    entries: Array.from({ length: 20 }, (_, index) => ({
      id: String(index),
      text: `Entrada ficticia ${index} ${'texto '.repeat(90)}`,
    })),
  };
  profile.steps.allergies.source = 'self_declared';
  profile.steps.allergies.updated_at = '2026-11-03T12:34:56Z';
  const saved = structuredClone(profile);
  const section = dashboardPresentation(profile).sections.find(
    (section) => section.title === 'Alergias',
  )!;
  expect(section.entries).toEqual(
    profile.steps.allergies.data.entries.slice(0, 3).map((entry) => entry.text),
  );
  expect(section.remaining).toBe(17);
  expect(section.source).toBe('self_declared');
  expect(section.updatedAt).toBe('2026-11-03T12:34:56Z');
  expect(formatUpdatedAt(section.updatedAt!)).toBeTruthy();
  expect(formatUpdatedAt('inválido')).toBeNull();
  expect(profile).toEqual(saved);
});

it.each(['pending', 'in_progress', 'omitted', 'completed'] as const)(
  'ofrece acceso voluntario según recorrido %s',
  (status) => {
    const profile = profileFixture();
    profile.journey.status = status;
    expect(dashboardPresentation(profile).reminder).toBe(
      status === 'completed'
        ? null
        : status === 'pending'
          ? 'Completa tu perfil'
          : 'Retoma tu perfil',
    );
  },
);

it.each(['unanswered', 'unknown', 'provided'] as const)(
  'conserva el grupo sanguíneo %s sin calcular edad',
  (state) => {
    const profile = profileFixture();
    profile.steps.blood.data = {
      state,
      value: state === 'provided' ? 'AB-' : '',
    };
    const result = dashboardPresentation(profile);
    const section = result.sections.at(-1)!;
    expect(section.entries).toEqual(state === 'provided' ? ['AB-'] : []);
    expect(section.message).toBe(
      state === 'unknown' ? 'Desconocido' : 'Sin responder',
    );
    expect(result.sections.map((section) => section.title)).toEqual([
      'Condiciones',
      'Alergias',
      'Medicamentos',
      'Otros tratamientos',
      'Grupo sanguíneo',
    ]);
  },
);
