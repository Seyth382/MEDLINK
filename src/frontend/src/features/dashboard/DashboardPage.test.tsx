import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';

let profile = profileFixture();
let account = 1;
let readsFail = false;
const calls: string[] = [];
const json = (value: unknown) =>
  new Response(JSON.stringify(value), {
    headers: { 'Content-Type': 'application/json' },
  });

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
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      calls.push(`${init.method} ${input}`);
      if (input === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (input === '/api/auth/session/') return json({ authenticated: true });
      if (input === '/api/auth/me/')
        return json({ id: account, email: `persona${account}@example.test` });
      if (input === '/api/profile/') {
        if (readsFail) throw new TypeError('Lectura fallida');
        return json(structuredClone(profile));
      }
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
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('muestra el resumen declarado y limita listas sin inventar estados clínicos', async () => {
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
  profile.steps.treatments.data.medications = {
    state: 'provided',
    entries: [
      { id: 'm1', text: 'Medicación ficticia' },
      { id: 'm2', text: 'Medicación ficticia' },
    ],
  };
  profile.steps.blood.data = { state: 'provided', value: 'O+' };
  mount();
  await screen.findByRole('heading', { name: '¡Hola, Nombre ficticio!' });
  const allergy = screen.getByRole('region', { name: 'Alergias' });
  expect(within(allergy).getAllByRole('listitem')).toHaveLength(3);
  expect(within(allergy).getByText('17 más en tu perfil.')).toBeInTheDocument();
  expect(within(allergy).getByText('Declarado por ti')).toBeInTheDocument();
  expect(allergy.querySelector('time')).toHaveAttribute(
    'dateTime',
    '2026-11-03T12:00:00Z',
  );
  expect(screen.queryByText('Alergia ficticia 3')).not.toBeInTheDocument();
  expect(
    screen.getByText('Declaras no tener condiciones.'),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('article', { name: 'Medicamentos' })).getByText(
      '2',
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText('Activos')).not.toBeInTheDocument();
  expect(screen.getByText('O+')).toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Ver perfil completo' }),
  ).toHaveAttribute('href', '/perfil');
});

it('las funciones futuras no tienen enlaces, campos ni solicitudes ficticias', async () => {
  mount();
  await screen.findByRole('heading', { name: 'Completa tu perfil' });
  const before = [...calls];
  for (const element of screen.getAllByText('Próximamente'))
    fireEvent.click(element);
  expect(calls).toEqual(before);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(
    screen
      .getAllByRole('link')
      .every((link) =>
        [
          '/inicio',
          '/perfil',
          '/perfil/configuracion',
          '/documentos',
          '/historial',
          '/perfiles',
          '/informes/propios',
        ].includes(link.getAttribute('href') ?? ''),
      ),
  ).toBe(true);
  expect(screen.getByRole('link', { name: 'Buscar perfiles' })).toHaveAttribute(
    'href',
    '/perfiles',
  );
  expect(
    screen.getByRole('region', { name: 'Actividad reciente' }),
  ).toHaveTextContent('Próximamente');
  expect(calls.every((call) => call.startsWith('GET'))).toBe(true);
});

it('el error de lectura permite recuperar sin representar un perfil vacío', async () => {
  readsFail = true;
  mount();
  await screen.findByRole('button', { name: 'Consultar perfil de nuevo' });
  expect(screen.queryByText('Sin responder')).not.toBeInTheDocument();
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
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Menú de MEDLINK');
  expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();
  expect(document.body.style.overflow).toBe('hidden');
  fireEvent.keyDown(screen.getByRole('button', { name: 'Cerrar menú' }), {
    key: 'Tab',
    shiftKey: true,
  });
  const mobileProfile = within(screen.getByRole('dialog')).getByRole('link', {
    name: 'Documentos',
  });
  expect(mobileProfile).toHaveFocus();
  fireEvent.keyDown(mobileProfile, { key: 'Tab' });
  expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();
  fireEvent(
    screen.getByRole('dialog'),
    new Event('cancel', { cancelable: true }),
  );
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveFocus();
  expect(calls).toEqual(before);
  fireEvent.click(trigger);
  view.unmount();
  expect(document.body.style.overflow).toBe('');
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
