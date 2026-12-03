import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { App } from '@/app/App';
import {
  dayInMonth,
  dayLabel,
  daysInMonth,
  localToday,
} from '@/features/calendar/dates';
import { profileFixture } from '@/test/profileFixture';

let profile = profileFixture();
let account = 1;
let readsFail = false;
let medicationSummary: unknown;
let examSummary: unknown;
let activitySummary: unknown;
const medicationSummaryUrl = '/api/history/medications/summary/';
const examSummaryUrl = '/api/history/exams/summary/';
const activitySummaryUrl = '/api/history/activity/summary/';
const exam = {
  id: '00000000-0000-0000-0000-000000000001',
  title: 'Examen ficticio',
  uploaded_at: '2026-12-02T13:00:00.123456Z',
};
const saved = {
  kind: 'document_saved',
  id: exam.id,
  title: exam.title,
  occurred_at: exam.uploaded_at,
};
const accepted = {
  kind: 'report_accepted',
  id: '00000000-0000-0000-0000-000000000002',
  title: 'Informe ficticio',
  occurred_at: '2026-12-02T13:10:00Z',
};
const calls: string[] = [];
const json = (value: unknown) =>
  new Response(JSON.stringify(value), {
    headers: { 'Content-Type': 'application/json' },
  });
const notifications = (
  appointments: unknown[] = [],
  medications: unknown[] = [],
) => json({ appointments, medications, refresh_after_ms: 60_000 });

function mount() {
  return render(
    <MemoryRouter initialEntries={['/inicio']} useTransitions={false}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  profile = profileFixture();
  account = 1;
  readsFail = false;
  medicationSummary = { count: 0, names: [], state: 'unanswered' };
  examSummary = { results: [] };
  activitySummary = { results: [] };
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      calls.push(`${init.method} ${input}`);
      if (input === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (input === '/api/auth/session/')
        return json({ authenticated: account !== 0 });
      if (input === '/api/auth/me/')
        return json({ id: account, email: `persona${account}@example.test` });
      if (input === '/api/profile/') {
        if (readsFail) throw new TypeError('Lectura fallida');
        return json(structuredClone(profile));
      }
      if (input === medicationSummaryUrl) return json(medicationSummary);
      if (input === examSummaryUrl) return json(examSummary);
      if (input === activitySummaryUrl) return json(activitySummary);
      if (input === '/api/appointments/summary/') return json({ results: [] });
      if (input.startsWith('/api/notifications/?')) return notifications();
      if (input.startsWith('/api/appointments/?'))
        return json({ count: 0, next: null, previous: null, results: [] });
      if (
        input.startsWith('/api/documents/?') ||
        input.startsWith('/api/history/exams/') ||
        input.startsWith('/api/history/medications/')
      )
        return json({ count: 0, next: null, previous: null, results: [] });
      throw new Error(`Solicitud inesperada: ${input}`);
    }),
  );
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    }),
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    }),
  });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('abre el día de la toma una sola vez y no lo restaura al cambiar de cuenta', async () => {
  const date = '2025-11-19';
  const originalFetch = globalThis.fetch;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, options: RequestInit) => {
      const url = new URL(input, 'http://localhost');
      if (url.pathname === '/api/notifications/' && account === 1)
        return notifications(
          [],
          [
            {
              period_id: exam.id,
              name: 'Toma ficticia enlazada',
              treatment_name: null,
              local_date: date,
              local_time: null,
              occurrence_key: 'untimed',
              time_zone: 'UTC',
              utc_offset_seconds: null,
            },
          ],
        );
      if (url.pathname === '/api/calendar/month/') {
        const month = url.searchParams.get('month')!;
        return json({
          month,
          days: Array.from({ length: daysInMonth(month) }, (_, index) => ({
            date: dayInMonth(month, index + 1),
            has_appointments: false,
            has_medications: false,
          })),
        });
      }
      if (url.pathname === '/api/calendar/day/')
        return json({
          date: url.searchParams.get('date'),
          today: localToday(),
          appointments: [],
          medications: [],
        });
      return originalFetch(input, options);
    }),
  );

  function History() {
    const navigate = useNavigate();
    const location = useLocation();
    return (
      <>
        <button onClick={() => void navigate(-1)}>Atrás</button>
        <button onClick={() => void navigate(1)}>Adelante</button>
        <output data-testid="route-location">
          {JSON.stringify([location.pathname, location.search, location.state])}
        </output>
      </>
    );
  }

  render(
    <MemoryRouter initialEntries={['/inicio']}>
      <History />
      <App />
    </MemoryRouter>,
  );
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Notificaciones, 1 aviso sin ver',
    }),
  );
  fireEvent.click(screen.getByRole('link', { name: 'Toma ficticia enlazada' }));
  const detail = await screen.findByRole('region', { name: dayLabel(date) });
  expect(
    await within(detail).findByText('No tienes entradas para este día.'),
  ).toBeVisible();
  expect(screen.getByTestId('route-location').textContent).not.toContain(date);
  fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
  await screen.findByText('Toma ficticia enlazada', { selector: 'a' });
  expect(
    screen.getByRole('button', { name: 'Notificaciones' }),
  ).toHaveAttribute('aria-expanded', 'false');
  await act(async () => window.dispatchEvent(new Event('focus')));
  await screen.findByText('Toma ficticia enlazada', { selector: 'a' });
  expect(
    screen.getByRole('button', { name: 'Notificaciones' }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Adelante' }));
  await screen.findByRole('region', { name: dayLabel(localToday()) });
  fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
  await screen.findByText('Toma ficticia enlazada', { selector: 'a' });
  account = 2;
  fireEvent.click(screen.getByRole('button', { name: 'Adelante' }));
  await screen.findByRole('region', { name: dayLabel(localToday()) });
  expect(screen.queryByRole('region', { name: dayLabel(date) })).toBeNull();
});

it.each([false, true])(
  'invalida los avisos entre ventanas antes de reconciliar, confirmación perdida: %s',
  async (lost) => {
    class Channel {
      static instances = new Set<Channel>();
      onmessage: ((event: MessageEvent) => void) | null = null;

      constructor() {
        Channel.instances.add(this);
      }

      postMessage(data: string) {
        expect(data).toBe('session-changed');
        for (const channel of Channel.instances) {
          if (channel !== this)
            queueMicrotask(() =>
              channel.onmessage?.(new MessageEvent('message', { data })),
            );
        }
      }

      close() {
        Channel.instances.delete(this);
      }
    }
    vi.stubGlobal('BroadcastChannel', Channel);
    const originalFetch = globalThis.fetch;
    const appointment = {
      id: exam.id,
      title: 'Aviso privado ficticio A',
      local_date: '2026-12-04',
      local_time: null,
      time_zone: 'UTC',
    };
    let hold = false;
    let deferredSourceCheck = false;
    let finishSource!: (response: Response) => void;
    let finishOld!: (response: Response) => void;
    let oldSignal: AbortSignal | null | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string, init: RequestInit) => {
        if (input === '/api/auth/logout/') {
          account = 2;
          deferredSourceCheck = true;
          if (lost) throw new TypeError('Respuesta perdida');
          return new Response(null, { status: 204 });
        }
        if (input === '/api/auth/csrf/' && deferredSourceCheck) {
          deferredSourceCheck = false;
          return new Promise<Response>((resolve) => {
            finishSource = resolve;
          });
        }
        if (input.startsWith('/api/notifications/?')) {
          if (account === 2)
            return notifications([
              { ...appointment, title: 'Aviso privado ficticio B' },
            ]);
          if (hold) {
            oldSignal = init.signal;
            return new Promise<Response>((resolve) => {
              finishOld = resolve;
            });
          }
          return notifications([appointment]);
        }
        return originalFetch(input, init);
      }),
    );
    const receiving = within(mount().container);
    const sending = within(mount().container);
    const receivingBell = await receiving.findByRole('button', {
      name: 'Notificaciones, 1 aviso sin ver',
    });
    hold = true;
    fireEvent.click(receivingBell);
    expect(
      receiving.getByRole('link', { name: appointment.title }),
    ).toBeVisible();
    fireEvent.click(
      await sending.findByRole('button', { name: 'Cerrar sesión' }),
    );
    await waitFor(() => expect(oldSignal?.aborted).toBe(true));
    expect(finishSource).toBeTypeOf('function');
    await act(async () => finishOld(notifications([appointment])));
    fireEvent.click(
      await receiving.findByRole('button', {
        name: 'Notificaciones, 1 aviso sin ver',
      }),
    );
    expect(
      receiving.getByRole('link', { name: 'Aviso privado ficticio B' }),
    ).toBeVisible();
    expect(
      receiving.queryByRole('link', { name: appointment.title }),
    ).toBeNull();
    await act(async () => finishSource(json({ csrf_token: 'ficticio' })));
  },
);

it('muestra el resumen y limita listas sin inventar estados clínicos', async () => {
  profile.steps.name.data.display_name = 'Nombre ficticio';
  profile.steps.allergies.data = {
    state: 'provided',
    entries: Array.from({ length: 20 }, (_, index) => ({
      id: String(index),
      text: `Alergia ficticia ${index}`,
    })),
  };
  profile.steps.allergies.source = 'self_declared';
  profile.steps.allergies.updated_at = '2026-11-03T12:00:00Z';
  profile.steps.conditions.data.state = 'none';
  profile.steps.medications.data = {
    state: 'provided',
    entries: [
      { id: 'm1', text: 'Medicación ficticia' },
      { id: 'm2', text: 'Medicación ficticia' },
    ],
  };
  medicationSummary = {
    count: 1,
    names: ['Medicación ficticia'],
    state: 'provided',
  };
  profile.steps.therapies.data = {
    state: 'provided',
    entries: [{ id: 't1', text: 'Otro tratamiento ficticio' }],
  };
  profile.steps.blood.data = { state: 'provided', value: 'O+' };
  mount();
  await screen.findByRole('heading', { name: '¡Hola, Nombre ficticio!' });
  const allergy = screen.getByRole('region', { name: 'Alergias' });
  expect(within(allergy).getAllByRole('listitem')).toHaveLength(3);
  expect(within(allergy).getByText('17 más en tu perfil.')).toBeInTheDocument();
  const summary = screen.getByRole('region', { name: 'Resumen de salud' });
  const therapies = within(summary).getByRole('region', {
    name: 'Otros tratamientos',
  });
  expect(
    within(therapies).getByText('Otro tratamiento ficticio'),
  ).toBeInTheDocument();
  const indicators = screen.getByRole('region', { name: 'Indicadores' });
  expect(
    within(indicators).queryByText('Otros tratamientos'),
  ).not.toBeInTheDocument();
  expect(
    within(summary).queryByText('Declarado por ti'),
  ).not.toBeInTheDocument();
  expect(
    within(summary).queryByText(/Actualización del dato declarado:/),
  ).not.toBeInTheDocument();
  expect(summary.querySelector('time')).not.toBeInTheDocument();
  expect(screen.queryByText('Alergia ficticia 3')).not.toBeInTheDocument();
  expect(
    screen.getByText('Declaras no tener condiciones.'),
  ).toBeInTheDocument();
  expect(
    await within(screen.getByRole('link', { name: 'Medicamentos' })).findByText(
      '1',
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText('Activos')).not.toBeInTheDocument();
  expect(screen.getByText('O+')).toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Ver perfil completo' }),
  ).toHaveAttribute('href', '/perfil');
  const profileLink = screen.getByRole('link', { name: 'Mi perfil' });
  expect(profileLink).toHaveAttribute('href', '/perfil');
  expect(profileLink).toHaveAccessibleDescription('persona1@example.test');
});

it('las funciones futuras no tienen enlaces, campos ni solicitudes ficticias', async () => {
  mount();
  await screen.findByRole('heading', { name: 'Completa tu perfil' });
  const before = [...calls];
  for (const element of screen.getAllByText('Próximamente'))
    fireEvent.click(element);
  expect(calls).toEqual(before);
  expect(
    screen.getByRole('textbox', { name: 'Buscar perfiles por usuario' }),
  ).toBeInTheDocument();
  expect(
    screen
      .getAllByRole('link')
      .every((link) =>
        [
          '/inicio',
          '/perfil',
          '/perfil/configuracion',
          '/medicamentos',
          '/consultas',
          '/documentos',
          '/historial',
          '/examenes',
          '/perfiles',
          '/informes/propios',
        ].includes(link.getAttribute('href') ?? ''),
      ),
  ).toBe(true);
  expect(
    screen.getByRole('button', { name: 'Buscar perfiles' }),
  ).toHaveAttribute('type', 'submit');
  expect(calls.every((call) => call.startsWith('GET'))).toBe(true);
});

it('distingue ambos cuadros vacíos y permite abrir Documentos', async () => {
  mount();
  await screen.findByRole('heading', { name: 'Completa tu perfil' });
  const exams = within(
    screen.getByRole('region', { name: 'Exámenes recientes' }),
  );
  const activity = within(
    screen.getByRole('region', { name: 'Actividad reciente' }),
  );
  expect(
    await exams.findByText('Todavía no tienes exámenes cargados.'),
  ).toBeVisible();
  expect(
    await activity.findByText('Todavía no tienes actividad de este tipo.'),
  ).toBeVisible();
  expect(exams.getByRole('link', { name: 'Ir a Documentos' })).toHaveAttribute(
    'href',
    '/documentos',
  );
  expect(activity.queryByRole('link')).not.toBeInTheDocument();
});

it('muestra exámenes y acciones en el orden recibido con enlaces privados', async () => {
  const confirmed = {
    ...saved,
    kind: 'results_confirmed',
    occurred_at: '2026-12-02T13:05:00Z',
  };
  const olderExam = {
    id: '00000000-0000-0000-0000-000000000003',
    title: 'Examen ficticio anterior',
    uploaded_at: '2026-12-01T12:00:00Z',
  };
  examSummary = { results: [exam, olderExam] };
  activitySummary = { results: [accepted, confirmed, saved] };
  mount();
  const exams = within(
    await screen.findByRole('region', { name: 'Exámenes recientes' }),
  );
  expect(await exams.findByRole('link', { name: exam.title })).toHaveAttribute(
    'href',
    `/documentos/${exam.id}`,
  );
  expect(exams.getByRole('list')).toHaveAttribute('role', 'list');
  expect(
    exams
      .getAllByRole('listitem')
      .map((item) => within(item).getByRole('link').textContent),
  ).toEqual([exam.title, olderExam.title]);
  expect(
    exams.getAllByRole('listitem')[0].querySelector('time'),
  ).toHaveAttribute('datetime', exam.uploaded_at);
  const activity = within(
    screen.getByRole('region', { name: 'Actividad reciente' }),
  );
  expect(
    (await activity.findAllByRole('link')).map((link) =>
      link.getAttribute('href'),
    ),
  ).toEqual([
    `/informes/recibidos/${accepted.id}`,
    `/documentos/${exam.id}/revision`,
    `/documentos/${exam.id}`,
  ]);
  expect(activity.getByRole('list')).toHaveAttribute('role', 'list');
  expect(
    activity.getByRole('link', {
      name: `Resultados confirmados ${exam.title}`,
    }),
  ).toBeVisible();
  expect(
    activity.getByRole('link', { name: `Documento guardado ${exam.title}` }),
  ).toBeVisible();
  expect(
    activity.getByRole('link', { name: `Informe aceptado ${accepted.title}` }),
  ).toBeVisible();

  fireEvent.click(exams.getByRole('link', { name: 'Ver todos los exámenes' }));
  await screen.findByRole('heading', { name: 'Exámenes', level: 1 });
  activitySummary = { results: [saved] };
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const updated = within(
    await screen.findByRole('region', { name: 'Actividad reciente' }),
  );
  expect(
    await updated.findByRole('link', {
      name: `Documento guardado ${exam.title}`,
    }),
  ).toBeVisible();
  expect(updated.queryByText(accepted.title)).not.toBeInTheDocument();
  expect(
    calls.filter((call) => call === `GET ${activitySummaryUrl}`),
  ).toHaveLength(2);
});

it('reintenta solo el cuadro con error de red y conserva el foco', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let rejectRead = true;
  examSummary = { results: [exam] };
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === activitySummaryUrl && rejectRead)
      throw new TypeError('Red no disponible');
    return original(input, init);
  });
  mount();
  const activity = within(
    await screen.findByRole('region', { name: 'Actividad reciente' }),
  );
  expect(await activity.findByRole('alert')).toHaveTextContent(
    'No se pudo consultar tu actividad reciente.',
  );
  const exams = within(
    screen.getByRole('region', { name: 'Exámenes recientes' }),
  );
  expect(await exams.findByRole('link', { name: exam.title })).toBeVisible();
  const examCalls = calls.filter(
    (call) => call === `GET ${examSummaryUrl}`,
  ).length;
  const heading = activity.getByRole('heading');
  rejectRead = false;
  activitySummary = { results: [accepted] };
  fireEvent.click(activity.getByRole('button', { name: 'Consultar de nuevo' }));
  expect(heading).toHaveFocus();
  expect(activity.getByRole('status')).toHaveTextContent(
    'Consultando actividad',
  );
  expect(
    await activity.findByRole('link', {
      name: `Informe aceptado ${accepted.title}`,
    }),
  ).toBeVisible();
  expect(heading).toHaveFocus();
  expect(calls.filter((call) => call === `GET ${examSummaryUrl}`)).toHaveLength(
    examCalls,
  );
});

it.each([
  ['Exámenes recientes', Array(4).fill(exam)],
  ['Exámenes recientes', [{ ...exam, id: '../perfil' }]],
  ['Exámenes recientes', [{ ...exam, uploaded_at: '2026-02-30T13:00:00Z' }]],
  ['Exámenes recientes', [exam, exam]],
  ['Actividad reciente', Array(6).fill(accepted)],
  ['Actividad reciente', [{ ...accepted, title: ' ' }]],
  ['Actividad reciente', [{ ...accepted, kind: 'other' }]],
  ['Actividad reciente', [{ ...accepted, occurred_at: '2026-12-02T13:10:00' }]],
  ['Actividad reciente', [accepted, accepted]],
])('informa una respuesta inválida en %s', async (panel, results) => {
  if (panel === 'Exámenes recientes') examSummary = { results };
  else activitySummary = { results };
  mount();
  const section = within(await screen.findByRole('region', { name: panel }));
  expect(await section.findByRole('alert')).toBeVisible();
  expect(section.queryByRole('link')).not.toBeInTheDocument();
});

it('retira los cuadros al invalidar la sesión y descarta una respuesta antigua al cambiar de cuenta', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((value: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === activitySummaryUrl && account === 1)
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    return original(input, init);
  });
  examSummary = {
    results: [{ ...exam, title: 'Examen de primera cuenta ficticia' }],
  };
  mount();
  await screen.findByRole('link', {
    name: 'Examen de primera cuenta ficticia',
  });
  await waitFor(() => expect(release).toBeDefined());
  window.dispatchEvent(
    new PageTransitionEvent('pagehide', { persisted: true }),
  );
  expect(
    screen.queryByRole('region', { name: 'Exámenes recientes' }),
  ).not.toBeInTheDocument();
  account = 2;
  examSummary = { results: [] };
  activitySummary = {
    results: [{ ...accepted, title: 'Informe de segunda cuenta ficticia' }],
  };
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  expect(
    await screen.findByRole('link', {
      name: /Informe de segunda cuenta ficticia/,
    }),
  ).toBeVisible();
  await act(async () => release?.(json({ results: [saved] })));
  expect(screen.queryByText(exam.title)).not.toBeInTheDocument();
  expect(
    screen.queryByText('Examen de primera cuenta ficticia'),
  ).not.toBeInTheDocument();
});

it.each([
  ['Documentos', '/documentos', 'Mis documentos'],
  ['Exámenes', '/examenes', 'Exámenes'],
  ['Medicamentos', '/medicamentos', 'Medicamentos'],
  ['Próxima consulta', '/consultas', 'Consultas'],
])(
  'abre %s al seleccionar el contenido de su tarjeta',
  async (label, path, title) => {
    mount();
    await screen.findByRole('heading', { name: 'Completa tu perfil' });
    const indicators = screen.getByRole('region', { name: 'Indicadores' });
    const card = within(indicators).getByRole('link', { name: label });
    expect(card).toHaveAttribute('href', path);
    expect(
      within(card).queryByText(/^Ver (documentos|exámenes)$/i),
    ).not.toBeInTheDocument();
    fireEvent.click(within(card).getByRole('heading', { name: label }));
    expect(
      await screen.findByRole('heading', { name: title, level: 1 }),
    ).toBeVisible();
  },
);

it('el error de lectura permite recuperar sin representar un perfil vacío', async () => {
  readsFail = true;
  mount();
  await screen.findByRole('button', { name: 'Consultar perfil de nuevo' });
  expect(
    screen.queryByRole('region', { name: 'Condiciones' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Completa tu perfil' }),
  ).not.toBeInTheDocument();
  readsFail = false;
  profile.steps.name.data.display_name = 'Perfil recuperado ficticio';
  fireEvent.click(
    screen.getByRole('button', { name: 'Consultar perfil de nuevo' }),
  );
  await screen.findByRole('heading', {
    name: '¡Hola, Perfil recuperado ficticio!',
  });
  expect(calls.filter((call) => call === 'GET /api/profile/')).toHaveLength(2);
  expect(calls.some((call) => call.startsWith('POST'))).toBe(false);
});

it('retira datos y panel al revalidar y no muestra el perfil de otra cuenta', async () => {
  profile.steps.name.data.display_name = 'Primera persona ficticia';
  mount();
  await screen.findByRole('heading', {
    name: '¡Hola, Primera persona ficticia!',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  account = 2;
  profile.steps.name.data.display_name = 'Segunda persona ficticia';
  fireEvent(window, new Event('focus'));
  expect(
    screen.queryByText('¡Hola, Primera persona ficticia!'),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(document.body.style.overflow).toBe('');
  await screen.findByRole('heading', {
    name: '¡Hola, Segunda persona ficticia!',
  });
  expect(screen.queryByText('persona1@example.test')).not.toBeInTheDocument();
});

it('ignora la respuesta del perfil anterior cuando llega tras cambiar de cuenta', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((value: Response) => void) | undefined;
  let held = false;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === '/api/profile/' && !held) {
      held = true;
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    }
    return original(input, init);
  });
  mount();
  await waitFor(() => expect(release).toBeDefined());
  const stale = profileFixture();
  stale.steps.name.data.display_name = 'Respuesta antigua ficticia';
  account = 2;
  profile.steps.name.data.display_name = 'Cuenta vigente ficticia';
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', {
    name: '¡Hola, Cuenta vigente ficticia!',
  });
  await act(async () => release?.(json(stale)));
  expect(
    screen.queryByText('¡Hola, Respuesta antigua ficticia!'),
  ).not.toBeInTheDocument();
});

it('coordina el panel nativo sin volver a consultar ni ofrecer el perfil', async () => {
  const view = mount();
  await screen.findByRole('heading', { name: 'Completa tu perfil' });
  const before = [...calls];
  const trigger = screen.getByRole('button', { name: 'Menú' });
  expect(
    within(screen.getByRole('banner')).getByRole('button', { name: 'Menú' }),
  ).toBe(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Menú de MEDLINK');
  expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();
  expect(document.body.style.overflow).toBe('hidden');
  fireEvent.keyDown(screen.getByRole('button', { name: 'Cerrar menú' }), {
    key: 'Tab',
    shiftKey: true,
  });
  const lastLink = within(screen.getByRole('dialog')).getByRole('link', {
    name: 'Calendario',
  });
  expect(lastLink).toHaveFocus();
  fireEvent.keyDown(lastLink, { key: 'Tab' });
  expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();
  fireEvent(
    screen.getByRole('dialog'),
    new Event('cancel', { cancelable: true }),
  );
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveFocus();
  expect(calls).toEqual(before);
  fireEvent.click(trigger);
  const panel = screen.getByRole('dialog');
  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(12, 12, 320, 600),
  );
  fireEvent.click(panel, { clientX: 20, clientY: 20 });
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(panel, { clientX: 350, clientY: 30 });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveFocus();
  expect(document.body.style.overflow).toBe('');
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar menú' }));
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(trigger);
  view.unmount();
  expect(document.body.style.overflow).toBe('');
});

it('navega desde el panel y restaura el desplazamiento al salir', async () => {
  mount();
  await screen.findByRole('heading', { name: 'Completa tu perfil' });
  fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
  const panel = screen.getByRole('dialog');
  expect(screen.getAllByRole('navigation')).toHaveLength(1);
  expect(within(panel).getByRole('link', { name: 'Exámenes' })).toHaveAttribute(
    'href',
    '/examenes',
  );
  fireEvent.click(
    within(panel).getByRole('link', { name: 'Resumen · Mi perfil' }),
  );
  await screen.findByRole('heading', { name: 'Mi perfil' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(document.body.style.overflow).toBe('');
});

it('abre Medicamentos desde el menú e incluye las declaraciones anteriores en Inicio', async () => {
  profile.steps.medications.data = {
    state: 'provided',
    entries: [{ id: 'm1', text: 'Solo declarado' }],
  };
  medicationSummary = {
    count: 1,
    names: ['Solo declarado'],
    state: 'provided',
  };
  mount();
  const card = await screen.findByRole('link', { name: 'Medicamentos' });
  await within(card).findByText('Medicamentos en el resumen');
  expect(within(card).getByText('1')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('link', {
      name: 'Medicamentos',
    }),
  );
  expect(
    await screen.findByText('Todavía no tienes medicamentos registrados'),
  ).toBeVisible();
  expect(screen.queryByText('Solo declarado')).not.toBeInTheDocument();
});

it.each([
  ['none', '0', 'Declaras no tomar medicamentos.'],
  ['unknown', 'Desconocido', 'Desconocido'],
  ['unanswered', 'Sin responder', 'Sin responder'],
])(
  'sin nombres conserva el estado %s de la respuesta',
  async (state, indicator, message) => {
    medicationSummary = { count: 0, names: [], state };
    mount();
    const card = await screen.findByRole('link', { name: 'Medicamentos' });
    expect(await within(card).findByText(indicator)).toBeVisible();
    const panel = screen.getByRole('region', { name: 'Medicamentos' });
    expect(within(panel).getByText(message)).toBeVisible();
  },
);

it('recupera ambos espacios de medicamentos aunque el perfil general falle', async () => {
  readsFail = true;
  medicationSummary = { count: 3, names: [], state: 'provided' };
  mount();
  const card = await screen.findByRole('link', { name: 'Medicamentos' });
  expect(await within(card).findByText('No disponible')).toBeVisible();
  const panel = screen.getByRole('region', { name: 'Medicamentos' });
  const declared = 'Declaración anterior\n' + 'x'.repeat(140);
  medicationSummary = {
    count: 4,
    names: ['Ficha reciente', declared, 'Otra declaración'],
    state: 'provided',
  };
  fireEvent.click(
    within(panel).getByRole('button', {
      name: 'Consultar medicamentos de nuevo',
    }),
  );
  expect(await within(card).findByText('4')).toBeVisible();
  expect(
    within(panel)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Ficha reciente', declared, 'Otra declaración']);
  expect(within(panel).getByText('1 más')).toBeVisible();
});

it('descarta un resumen antiguo aunque el transporte ignore el aborto', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((value: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === medicationSummaryUrl && account === 1) {
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    }
    return original(input, init);
  });
  mount();
  await waitFor(() => expect(release).toBeDefined());
  medicationSummary = {
    count: 1,
    names: ['Medicamento de la segunda cuenta'],
    state: 'provided',
  };
  account = 2;
  fireEvent(window, new Event('focus'));
  expect(
    await screen.findByText('Medicamento de la segunda cuenta'),
  ).toBeVisible();
  await act(async () =>
    release?.(
      json({
        count: 1,
        names: ['Medicamento de la primera cuenta'],
        state: 'provided',
      }),
    ),
  );
  expect(
    screen.queryByText('Medicamento de la primera cuenta'),
  ).not.toBeInTheDocument();
});

it('revalida el acceso si se pierde la sesión al consultar el resumen', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === medicationSummaryUrl) {
      account = 0;
      return new Response(
        JSON.stringify({
          code: 'session_required',
          message: 'Sesión vencida.',
        }),
        { status: 403 },
      );
    }
    return original(input, init);
  });
  mount();
  expect(
    await screen.findByRole('heading', { name: /iniciar sesión/i }),
  ).toBeVisible();
  expect(
    screen.queryByRole('region', { name: 'Medicamentos' }),
  ).not.toBeInTheDocument();
});

it('un perfil completado permite edición sin recordatorio ni nuevo ofrecimiento', async () => {
  profile.journey.status = 'completed';
  mount();
  await screen.findByRole('link', { name: 'Editar mi perfil' });
  expect(
    screen.queryByRole('region', { name: 'Perfil incompleto' }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Ver perfil completo' }));
  await screen.findByRole('heading', { name: 'Mi perfil' });
  expect(
    screen.queryByRole('region', { name: 'Resumen de salud' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(calls.some((call) => call.startsWith('POST'))).toBe(false);
});

it('mantiene texto alternativo del icono durante el bloqueo sin permitir navegar', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: (() => void) | undefined;
  let closed = false;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === '/api/auth/logout/') {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      closed = true;
      return new Response(null, { status: 204 });
    }
    if (input === '/api/auth/session/' && closed)
      return json({ authenticated: false });
    return original(input, init);
  });
  mount();
  const link = await screen.findByRole('link', { name: 'Mi perfil' });
  expect(link).toHaveAttribute('href', '/perfil');
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await waitFor(() => expect(release).toBeDefined());
  expect(
    screen.queryByRole('link', { name: 'Mi perfil' }),
  ).not.toBeInTheDocument();
  const icon = screen
    .getByText('Mi perfil', { exact: true })
    .closest('.dashboard-avatar');
  expect(icon).toHaveAttribute('aria-disabled', 'true');
  expect(icon).not.toHaveAttribute('aria-label');
  expect(icon).not.toHaveAttribute('href');
  const indicators = screen.getByRole('region', { name: 'Indicadores' });
  expect(within(indicators).queryByRole('link')).not.toBeInTheDocument();
  expect(
    within(indicators).getByRole('article', { name: 'Exámenes' }),
  ).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('button', { name: 'Procesando…' })).toBeDisabled();
  await act(async () => {
    release?.();
  });
  await screen.findByRole('button', { name: 'Iniciar sesión' });
});
