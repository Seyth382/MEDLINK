import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import { resume, STEPS, type Profile, type Step, type Avatar } from './api';

let profile: Profile;
let account: number | null;
let readsFail: boolean;
let mode:
  | 'ok'
  | 'lost'
  | 'lost-unreadable'
  | 'conflict'
  | 'validation'
  | 'csrf'
  | 'refresh';
let hold: boolean;
let release: (() => void) | null;
let commands: Array<{ path: string; body: Record<string, unknown> }>;
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
function Probe() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => void navigate(-1)}>Historial atrás</button>
      <button onClick={() => void navigate('/inicio')}>Historial inicio</button>
    </>
  );
}
function mount(path = '/perfil/configuracion') {
  return render(
    <MemoryRouter initialEntries={['/inicio', path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
async function click(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
}
async function nameField() {
  return await screen.findByLabelText('Nombre para mostrar');
}
async function skip() {
  await click('Responder después');
}
beforeEach(() => {
  profile = profileFixture();
  account = 1;
  readsFail = false;
  mode = 'ok';
  hold = false;
  release = null;
  commands = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      if (input.startsWith('/api/auth/')) {
        if (input.endsWith('/csrf/')) return json({ csrf_token: 'ficticio' });
        if (input.endsWith('/session/'))
          return json({ authenticated: account !== null });
        if (input.endsWith('/me/'))
          return json({ id: account, email: `persona${account}@example.test` });
        if (input.endsWith('/logout/')) {
          account = null;
          return new Response(null, { status: 204 });
        }
      }
      if (input === '/api/history/medications/summary/')
        return json({ count: 0, names: [], state: 'unanswered' });
      if (input === '/api/appointments/summary/') return json({ results: [] });
      if (
        input === '/api/history/exams/summary/' ||
        input === '/api/history/activity/summary/'
      )
        return json({ results: [] });
      expect(new Headers(init.headers).get('X-Medlink-Profile-Contract')).toBe(
        '2',
      );
      if (init.method === 'GET') {
        if (readsFail) throw new TypeError('sin conexión');
        return json(structuredClone(profile));
      }
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      commands.push({ path: input, body });
      if (hold)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      if (mode === 'validation')
        return json(
          {
            code: 'validation_error',
            message: 'Revisa los campos indicados.',
            errors: { data: ['Respuesta inválida.'] },
          },
          400,
        );
      if (mode === 'csrf')
        return json(
          { code: 'csrf_failed', message: 'Preparar protección.' },
          403,
        );
      if (mode === 'refresh')
        return json(
          {
            code: 'profile_refresh_required',
            message: 'Recarga la página para continuar.',
          },
          409,
        );
      if (mode === 'conflict') {
        if (input.endsWith('/avatar/'))
          profile.avatar = {
            ...profile.avatar,
            version: 2,
            data: { avatar: 'woman' },
            operation_id: 'posterior',
          };
        if (input.endsWith('/profession/'))
          profile.profession = {
            ...profile.profession,
            version: 2,
            data: { profession: 'Otra profesión ficticia' },
            operation_id: 'posterior',
          };
        profile.steps.name = {
          ...profile.steps.name,
          version: 2,
          data: { display_name: 'Otra vista' },
          operation_id: 'posterior',
        };
        return json({ code: 'version_conflict', message: 'Conflicto' }, 409);
      }
      if (input.endsWith('/offer/')) {
        const granted = !profile.offered_at;
        if (granted) {
          profile.offered_at = '2026-11-02T13:00:00Z';
          profile.offer_operation_id = String(body.operation_id);
        }
        if (mode === 'lost') throw new TypeError('respuesta perdida');
        return json({ granted, profile: structuredClone(profile) });
      }
      if (input.endsWith('/journey/')) {
        profile.journey = {
          ...profile.journey,
          version: profile.journey.version + 1,
          operation_id: String(body.operation_id),
          action: String(body.action),
          status:
            body.action === 'complete' || profile.journey.status === 'completed'
              ? 'completed'
              : 'omitted',
        };
      } else if (input.endsWith('/avatar/')) {
        profile.avatar = {
          data: { avatar: (body.data as { avatar: Avatar }).avatar },
          version: Number(body.version) + 1,
          operation_id: String(body.operation_id),
          source: 'self_declared',
          updated_at: '2026-11-17T16:00:00Z',
        };
      } else if (input.endsWith('/profession/')) {
        profile.profession = {
          data: {
            profession: (body.data as { profession: string }).profession.trim(),
          },
          version: Number(body.version) + 1,
          operation_id: String(body.operation_id),
          source: 'self_declared',
          updated_at: '2026-11-11T12:00:00Z',
        };
      } else {
        const step = input.split('/').at(-2) as Step;
        // El mock conserva el contrato; la validación y transacción se prueban en PostgreSQL.
        const data = structuredClone(
          body.data,
        ) as Profile['steps'][Step]['data'];
        if ('entries' in data) {
          data.entries = data.entries.map((entry) => ({
            ...entry,
            id: entry.id ?? crypto.randomUUID(),
          }));
          delete data.discard_entries;
        }
        profile.steps = {
          ...profile.steps,
          [step]: {
            data,
            version: Number(body.version) + 1,
            operation_id: String(body.operation_id),
            source: 'self_declared',
            updated_at: '2026-11-02T14:00:00Z',
          },
        };
        if (input.includes('/steps/'))
          profile.journey = {
            ...profile.journey,
            version: profile.journey.version + 1,
            last_saved_step: step,
            status:
              profile.journey.status === 'completed'
                ? 'completed'
                : 'in_progress',
            operation_id: null,
          };
      }
      if (mode === 'lost-unreadable') readsFail = true;
      if (mode === 'lost' || mode === 'lost-unreadable')
        throw new TypeError('respuesta perdida');
      return json(structuredClone(profile));
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['Hombre', 'man'],
  ['Mujer', 'woman'],
  ['Doctor', 'doctor_man'],
  ['Doctora', 'doctor_woman'],
] as const)(
  'elige %s, confirma y muestra el avatar en el header',
  async (label, avatar) => {
    profile.journey.status = 'completed';
    const journey = structuredClone(profile.journey);
    mount('/perfil');
    await click('Cambiar icono');
    fireEvent.click(await screen.findByRole('radio', { name: label }));
    expect(screen.getByLabelText(`Vista previa: ${label}`)).toBeInTheDocument();
    expect(profile.avatar.data.avatar).toBe('default');
    await click('Guardar cambios');
    await screen.findByRole('heading', { name: 'Mi perfil' });
    expect(profile.avatar.data.avatar).toBe(avatar);
    expect(profile.journey).toEqual(journey);
    expect(commands.map((command) => command.path)).toEqual([
      '/api/profile/avatar/',
    ]);
    await click('Inicio');
    await screen.findByRole('link', { name: 'Mi perfil' });
    await waitFor(() =>
      expect(document.querySelector('.dashboard-avatar svg')).toHaveAttribute(
        'data-avatar',
        avatar,
      ),
    );
  },
);

it('cancela el borrador, decide sobre cambios y restablece la silueta', async () => {
  profile.avatar.data.avatar = 'doctor_man';
  mount('/perfil/editar/avatar');
  fireEvent.click(await screen.findByRole('radio', { name: 'Mujer' }));
  await click('Cancelar');
  await click('Seguir editando');
  expect(screen.getByRole('radio', { name: 'Mujer' })).toBeChecked();
  await click('Cancelar');
  await click('Descartar cambios y continuar');
  await screen.findByText('Doctor', { exact: true });
  expect(commands).toHaveLength(0);
  await click('Cambiar icono');
  fireEvent.click(
    await screen.findByRole('radio', { name: 'Usar icono predeterminado' }),
  );
  await click('Mi perfil');
  await click('Guardar cambios y continuar');
  await screen.findByText('Icono predeterminado');
  expect(profile.avatar.data.avatar).toBe('default');
  expect(commands).toHaveLength(1);
});

it.each(['lost', 'lost-unreadable', 'conflict', 'validation', 'csrf'] as const)(
  'el avatar recupera %s sin duplicar el guardado',
  async (failure) => {
    mount('/perfil/editar/avatar');
    fireEvent.click(await screen.findByRole('radio', { name: 'Doctora' }));
    mode = failure;
    await click('Guardar cambios');
    if (failure === 'lost') {
      await screen.findByRole('heading', { name: 'Mi perfil' });
      expect(profile.avatar.data.avatar).toBe('doctor_woman');
    } else {
      await screen.findByRole('alert');
      expect(screen.getByRole('radio', { name: 'Doctora' })).toBeChecked();
      if (failure === 'lost-unreadable') {
        expect(
          screen.getByRole('button', { name: 'Guardar cambios' }),
        ).toBeDisabled();
        readsFail = false;
        await click('Consultar estado guardado');
        await screen.findByRole('heading', { name: 'Editar avatar' });
        expect(screen.getByRole('radio', { name: 'Doctora' })).toBeChecked();
      } else if (failure === 'conflict') {
        expect(
          screen.getByRole('button', { name: 'Guardar cambios' }),
        ).toBeDisabled();
        await click('Recuperar la versión vigente');
        expect(screen.getByRole('radio', { name: 'Mujer' })).toBeChecked();
      }
    }
    expect(commands).toHaveLength(1);
  },
);

it('un intento de avatar perdido antes de guardar recupera vigente y conserva el borrador', async () => {
  mount('/perfil/editar/avatar');
  fireEvent.click(await screen.findByRole('radio', { name: 'Doctor' }));
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/avatar/')) throw new TypeError('sin envío');
    return original(input, init);
  });
  await click('Guardar cambios');
  await screen.findByRole('alert');
  expect(screen.getByRole('radio', { name: 'Doctor' })).toBeChecked();
  expect(
    screen.getByRole('button', { name: 'Guardar cambios' }),
  ).toBeDisabled();
  await click('Recuperar la versión vigente');
  expect(
    screen.getByRole('radio', { name: 'Usar icono predeterminado' }),
  ).toBeChecked();
  expect(profile.avatar.version).toBe(0);
});

it('oculta el avatar en sesión incierta, recupera solo la misma cuenta y descarta la respuesta al navegar', async () => {
  mount('/perfil/editar/avatar');
  fireEvent.click(await screen.findByRole('radio', { name: 'Doctor' }));
  fireEvent(window, new Event('focus'));
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  expect(await screen.findByRole('radio', { name: 'Doctor' })).toBeChecked();
  hold = true;
  await click('Guardar cambios');
  await click('Historial atrás');
  await act(async () => release?.());
  await screen.findByRole('heading', { name: /^¡Hola/ });
  expect(
    screen.queryByRole('heading', { name: 'Mi perfil' }),
  ).not.toBeInTheDocument();
  account = 2;
  profile = profileFixture();
  fireEvent(window, new Event('focus'));
  await screen.findByText('persona2@example.test');
  fireEvent.click(screen.getByRole('link', { name: 'Mi perfil' }));
  await screen.findByText('Icono predeterminado');
  expect(screen.queryByText('Doctor', { exact: true })).not.toBeInTheDocument();
});

it('pagehide retira el borrador de avatar y una sesión rechazada vuelve al ingreso', async () => {
  mount('/perfil/editar/avatar');
  fireEvent.click(await screen.findByRole('radio', { name: 'Doctora' }));
  fireEvent(window, new Event('pagehide'));
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  fireEvent(window, new Event('focus'));
  expect(
    await screen.findByRole('radio', { name: 'Usar icono predeterminado' }),
  ).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: 'Doctora' }));
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/avatar/')) {
      account = null;
      return json({ code: 'session_required', message: 'Inicia sesión.' }, 403);
    }
    return original(input, init);
  });
  await click('Guardar cambios');
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
});

it.each([2, null])(
  'descarta un guardado de avatar tardío tras cambiar la sesión a %s',
  async (nextAccount) => {
    mount('/perfil/editar/avatar');
    fireEvent.click(await screen.findByRole('radio', { name: 'Doctor' }));
    const original = vi.mocked(fetch).getMockImplementation()!;
    let finish: (() => void) | undefined;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (String(input).endsWith('/avatar/')) {
        const body = JSON.parse(String(init?.body)) as { operation_id: string };
        const old = structuredClone(profile);
        old.avatar = {
          ...old.avatar,
          data: { avatar: 'doctor_man' },
          version: 1,
          operation_id: body.operation_id,
        };
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        return json(old);
      }
      return original(input, init);
    });
    await click('Guardar cambios');
    await waitFor(() => expect(finish).toBeDefined());
    account = nextAccount;
    profile = profileFixture();
    fireEvent(window, new Event('focus'));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await act(async () => finish?.());
    if (nextAccount === null) {
      await screen.findByRole('button', { name: 'Iniciar sesión' });
      expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    } else {
      expect(
        await screen.findByRole('radio', { name: 'Usar icono predeterminado' }),
      ).toBeChecked();
      expect(
        screen.getByRole('heading', { name: 'Editar avatar' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Doctor' })).not.toBeChecked();
    }
  },
);

it('ofrece una sola vez, omite y vuelve voluntariamente sin repetir el comando', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  mount('/inicio');
  await nameField();
  expect(
    commands.filter((command) => command.path.endsWith('/offer/')),
  ).toHaveLength(1);
  await click('Omitir por ahora');
  await screen.findByText('persona1@example.test');
  expect(profile.journey.status).toBe('omitted');
  fireEvent.click(
    await screen.findByRole('link', { name: 'Configurar o retomar perfil' }),
  );
  await nameField();
  expect(
    commands.filter((command) => command.path.endsWith('/offer/')),
  ).toHaveLength(1);
});

it('recupera el ofrecimiento confirmado con respuesta perdida sin otro POST', async () => {
  profile.offered_at = null;
  mode = 'lost';
  mount('/inicio');
  await nameField();
  expect(commands).toHaveLength(1);
});

it('guarda únicamente el paso y continúa, sin guardar al escribir ni duplicar envíos', async () => {
  mount();
  fireEvent.change(await nameField(), { target: { value: 'Nombre ficticio' } });
  expect(commands).toHaveLength(0);
  hold = true;
  await click('Guardar y continuar');
  expect(
    screen.getByRole('button', { name: 'Guardar y continuar' }),
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeDisabled();
  expect(commands).toHaveLength(1);
  expect(commands[0].body.data).toEqual({ display_name: 'Nombre ficticio' });
  await act(async () => release?.());
  await screen.findByLabelText('Fecha de nacimiento');
  expect(profile.steps.name.version).toBe(1);
});

it('ofrece seguir editando, descartar o guardar antes de salir y omitir', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Borrador ficticio' },
  });
  await click('Volver al inicio');
  await screen.findByRole('group', {
    name: 'Decidir sobre cambios pendientes',
  });
  await click('Seguir editando');
  expect(await nameField()).toHaveValue('Borrador ficticio');
  await click('Responder después');
  await click('Descartar cambios y continuar');
  await screen.findByLabelText('Fecha de nacimiento');
  expect(profile.steps.name.data.display_name).toBe('');
  expect(commands).toHaveLength(0);
  await click('Volver');
  fireEvent.change(await nameField(), {
    target: { value: 'Guardado ficticio' },
  });
  await click('Omitir por ahora');
  await click('Guardar cambios y continuar');
  await screen.findByText('persona1@example.test');
  expect(commands.map((command) => command.path)).toEqual([
    '/api/profile/steps/name/',
    '/api/profile/journey/',
  ]);
  expect(commands[1].body.version).toBe(1);
  expect(profile.steps.name.data.display_name).toBe('Guardado ficticio');
});

it.each(['validation', 'csrf'] as const)(
  'conserva borrador ante error %s y permite envío explícito',
  async (failure) => {
    mount();
    fireEvent.change(await nameField(), { target: { value: 'Se conserva' } });
    mode = failure;
    await click('Guardar y continuar');
    await screen.findByRole('alert');
    expect(await nameField()).toHaveValue('Se conserva');
    expect(commands).toHaveLength(1);
    mode = 'ok';
    await click('Guardar y continuar');
    await screen.findByLabelText('Fecha de nacimiento');
  },
);

it('reconcilia confirmación perdida y no reenvía', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Persistido ficticio' },
  });
  mode = 'lost';
  await click('Guardar y continuar');
  await screen.findByLabelText('Fecha de nacimiento');
  expect(commands).toHaveLength(1);
});

it('bloquea otra escritura hasta consultar un resultado incierto', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Persistido ficticio' },
  });
  mode = 'lost-unreadable';
  await click('Guardar y continuar');
  await screen.findByRole('alert');
  expect(
    screen.getByRole('button', { name: 'Guardar y continuar' }),
  ).toBeDisabled();
  readsFail = false;
  await click('Consultar estado guardado');
  await screen.findByLabelText('Fecha de nacimiento');
  expect(commands).toHaveLength(1);
});

it('detecta conflicto, conserva borrador y recupera la versión vigente explícitamente', async () => {
  mount();
  fireEvent.change(await nameField(), { target: { value: 'Borrador' } });
  mode = 'conflict';
  await click('Guardar y continuar');
  await screen.findByRole('button', { name: 'Recuperar la versión vigente' });
  expect(await nameField()).toHaveValue('Borrador');
  expect(
    screen.getByRole('button', { name: 'Guardar y continuar' }),
  ).toBeDisabled();
  await click('Recuperar la versión vigente');
  expect(await nameField()).toHaveValue('Otra vista');
});

it('retira DOM al revalidar, conserva borrador solo para la misma cuenta y lo destruye al cambiar', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Privado ficticio' },
  });
  fireEvent(window, new Event('focus'));
  expect(
    screen.queryByDisplayValue('Privado ficticio'),
  ).not.toBeInTheDocument();
  expect(await nameField()).toHaveValue('Privado ficticio');
  account = 2;
  profile = profileFixture();
  fireEvent(window, new Event('focus'));
  expect(await nameField()).toHaveValue('');
  expect(
    screen.queryByDisplayValue('Privado ficticio'),
  ).not.toBeInTheDocument();
});

it('pagehide destruye borradores; vencimiento y cierre retiran información privada', async () => {
  mount();
  fireEvent.change(await nameField(), { target: { value: 'No restaurar' } });
  fireEvent(window, new PageTransitionEvent('pagehide', { persisted: true }));
  expect(screen.queryByDisplayValue('No restaurar')).not.toBeInTheDocument();
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  expect(await nameField()).toHaveValue('');
  account = null;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(
    screen.queryByLabelText('Nombre para mostrar'),
  ).not.toBeInTheDocument();
});

it('descarta efectos tardíos al abandonar un guardado con el historial', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Guardar sin desplazar' },
  });
  hold = true;
  await click('Guardar y continuar');
  await click('Historial atrás');
  expect(
    screen.queryByDisplayValue('Guardar sin desplazar'),
  ).not.toBeInTheDocument();
  await act(async () => release?.());
  await screen.findByText('persona1@example.test');
  expect(
    screen.queryByLabelText('Fecha de nacimiento'),
  ).not.toBeInTheDocument();
  expect(commands).toHaveLength(1);
});

it('diferencia estados de listas, pide confirmación y conserva terapias independientes', async () => {
  profile.journey.last_saved_step = 'birth';
  profile.steps.allergies.data = {
    state: 'provided',
    entries: [{ id: 'entry-1', text: 'Alergia ficticia' }],
  };
  mount();
  await screen.findByText('¿Tienes alguna alergia que conozcas?');
  fireEvent.click(screen.getByLabelText('No estoy seguro'));
  expect(screen.getByDisplayValue('Alergia ficticia')).toBeInTheDocument();
  await click('Confirmar retiro de entradas');
  expect(
    screen.queryByDisplayValue('Alergia ficticia'),
  ).not.toBeInTheDocument();
  await click('Guardar y continuar');
  expect(profile.steps.allergies.data).toEqual({
    state: 'unknown',
    entries: [],
  });
  await skip();
  await screen.findByRole('heading', {
    name: '¿Tomas algún medicamento actualmente?',
  });
  const medications = screen.getByRole('group', { name: 'Tu respuesta' });
  const before = structuredClone(profile.steps.therapies);
  fireEvent.click(within(medications).getByLabelText('No que yo sepa'));
  await click('Guardar y continuar');
  await screen.findByRole('heading', {
    name: '¿Sigues algún otro tratamiento o terapia?',
  });
  expect(profile.steps.medications.data.state).toBe('none');
  expect(profile.steps.therapies).toEqual(before);
  expect(profile.journey.last_saved_step).toBe('medications');
  await skip();
  await screen.findByLabelText('Grupo sanguíneo');
  expect(profile.steps.therapies).toEqual(before);
  await click('Volver');
  await screen.findByRole('heading', {
    name: '¿Sigues algún otro tratamiento o terapia?',
  });
  const reopened = screen.getByRole('group', { name: 'Tu respuesta' });
  fireEvent.click(within(reopened).getByLabelText('Sí'));
  fireEvent.change(within(reopened).getByLabelText('Respuesta 1'), {
    target: { value: 'Terapia ficticia' },
  });
  await click('Guardar y continuar');
  await screen.findByLabelText('Grupo sanguíneo');
  expect(profile.steps.medications.data.state).toBe('none');
  expect(profile.steps.therapies.data.entries[0].text).toBe('Terapia ficticia');
});

it('permite completar sin respuestas y editar después un perfil completado', async () => {
  mount();
  await nameField();
  for (let index = 0; index < STEPS.length; index++) await skip();
  await screen.findByRole('heading', { name: 'Revisa tu perfil' });
  expect(commands).toHaveLength(0);
  await click('Finalizar');
  await screen.findByText('persona1@example.test');
  expect(profile.journey.status).toBe('completed');
  fireEvent.click(
    await screen.findByRole('link', { name: 'Editar mi perfil' }),
  );
  await screen.findByRole('heading', { name: 'Mi perfil' });
  await click('Editar nombre para mostrar');
  fireEvent.change(await nameField(), { target: { value: 'Nombre revisado' } });
  await click('Guardar cambios');
  await screen.findByRole('heading', { name: 'Mi perfil' });
  expect(profile.journey.status).toBe('completed');
});

it('una lectura fallida no aparenta un perfil vacío', async () => {
  readsFail = true;
  mount();
  await screen.findByRole('alert');
  expect(
    screen.queryByLabelText('Nombre para mostrar'),
  ).not.toBeInTheDocument();
  readsFail = false;
  await click('Consultar de nuevo');
  await nameField();
});

it('reanudación deriva del último guardado y del estado completado', () => {
  expect(resume(profile)).toBe(0);
  for (const [index, step] of STEPS.entries()) {
    profile.journey.last_saved_step = step;
    expect(resume(profile)).toBe(index + 1);
  }
  profile.journey.last_saved_step = 'treatments';
  expect(STEPS[resume(profile)]).toBe('blood');
  profile.journey.status = 'completed';
  profile.journey.last_saved_step = 'name';
  expect(resume(profile)).toBe(STEPS.length);
});

it.each([
  ['medications', '¿Sigues algún otro tratamiento o terapia?'],
  ['treatments', '¿Conoces tu grupo sanguíneo?'],
  ['blood', 'Revisa tu perfil'],
] as const)('retoma después de %s en el paso correcto', async (saved, next) => {
  profile.journey.status = 'in_progress';
  profile.journey.last_saved_step = saved;
  mount();
  expect(
    await screen.findByRole('heading', { name: next, level: 1 }),
  ).toHaveFocus();
  expect(commands).toHaveLength(0);
});

it('el enlace anterior abre Mi perfil y permite guardar cada fila por separado', async () => {
  profile.journey.status = 'completed';
  profile.journey.last_saved_step = 'blood';
  profile.steps.medications.data = {
    state: 'provided',
    entries: [{ id: 'med-ficticio', text: 'Medicamento ficticio' }],
  };
  profile.steps.therapies.data = {
    state: 'provided',
    entries: [{ id: 'terapia-ficticia', text: 'Tratamiento ficticio' }],
  };
  const before = structuredClone(profile);
  mount('/perfil/editar/treatments');
  await screen.findByRole('heading', { name: 'Mi perfil' });
  await click('Editar medicamentos');
  await screen.findByRole('heading', { name: 'Editar medicamentos' });
  expect(
    screen.queryByDisplayValue('Tratamiento ficticio'),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Respuesta 1'), {
    target: { value: 'Medicamento corregido ficticio' },
  });
  mode = 'lost';
  await click('Guardar cambios');
  await screen.findByText('Medicamento corregido ficticio');
  expect(profile.steps.therapies).toEqual(before.steps.therapies);

  mode = 'ok';
  const medications = structuredClone(profile.steps.medications);
  await click('Editar otros tratamientos');
  await screen.findByRole('heading', { name: 'Editar otros tratamientos' });
  expect(
    screen.queryByDisplayValue('Medicamento corregido ficticio'),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Respuesta 1'), {
    target: { value: 'Tratamiento corregido ficticio' },
  });
  await click('Guardar cambios');
  await screen.findByText('Tratamiento corregido ficticio');
  expect(profile.steps.medications).toEqual(medications);
  expect(profile.journey).toEqual(before.journey);
  expect(commands.map((command) => command.path)).toEqual([
    '/api/profile/sections/medications/',
    '/api/profile/sections/therapies/',
  ]);
});

it('muestra la indicación de recargar ante un contrato de perfil anterior', async () => {
  mount('/perfil/editar/medications');
  await screen.findByRole('heading', { name: 'Editar medicamentos' });
  fireEvent.click(await screen.findByLabelText('No que yo sepa'));
  const reads = () =>
    vi
      .mocked(fetch)
      .mock.calls.filter(
        ([path, init]) => path === '/api/profile/' && init?.method === 'GET',
      ).length;
  const before = reads();
  mode = 'refresh';
  await click('Guardar cambios');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Recarga la página',
  );
  expect(reads()).toBe(before);
  expect(profile.steps.medications.data.state).toBe('unanswered');
});

it('foco, títulos y fecha sin hora se conservan; permite retirar fecha y sangre', async () => {
  profile.journey.last_saved_step = 'name';
  profile.steps.birth.data.birth_date = '2000-02-29';
  mount();
  expect(await screen.findByLabelText('Fecha de nacimiento')).toHaveValue(
    '2000-02-29',
  );
  expect(
    screen.getByRole('heading', { name: '¿Cuál es tu fecha de nacimiento?' }),
  ).toHaveFocus();
  expect(document.title).toContain('¿Cuál es tu fecha de nacimiento?');
  await click('Retirar fecha');
  await click('Guardar y continuar');
  await screen.findByText('¿Tienes alguna alergia que conozcas?');
  expect(profile.steps.birth.data.birth_date).toBeNull();
  await skip();
  await skip();
  await skip();
  await skip();
  fireEvent.change(screen.getByLabelText('Grupo sanguíneo'), {
    target: { value: 'O-' },
  });
  await click('Guardar y continuar');
  await screen.findByRole('heading', { name: 'Revisa tu perfil' });
  expect(screen.getByText('O-')).toBeInTheDocument();
  expect(
    screen.queryByText(/Declarado por ti · Última actualización/),
  ).not.toBeInTheDocument();
  expect(profile.steps.birth.updated_at).not.toBeNull();
  expect(profile.steps.blood.updated_at).not.toBeNull();
  await click('Editar grupo sanguíneo');
  await click('Retirar grupo informado');
  await click('Guardar y continuar');
  await waitFor(() =>
    expect(profile.steps.blood.data).toEqual({
      state: 'unanswered',
      value: '',
    }),
  );
});

it('conserva el borrador si la consulta manual no confirma un guardado incierto', async () => {
  mount();
  fireEvent.change(await nameField(), {
    target: { value: 'Borrador que no se pierde' },
  });
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).includes('/steps/')) {
      readsFail = true;
      throw new TypeError('fallo antes de llegar al servidor');
    }
    return original(input, init);
  });
  await click('Guardar y continuar');
  await screen.findByRole('alert');
  readsFail = false;
  await click('Consultar estado guardado');
  await screen.findByRole('button', { name: 'Recuperar la versión vigente' });
  expect(await nameField()).toHaveValue('Borrador que no se pierde');
  expect(
    screen.getByRole('button', { name: 'Guardar y continuar' }),
  ).toBeDisabled();
});

it('cada pregunta empieza sin respuestas preseleccionadas y respeta los límites de listas', async () => {
  profile.journey.last_saved_step = 'birth';
  mount();
  await screen.findByRole('heading', {
    name: '¿Tienes alguna alergia que conozcas?',
  });
  expect(
    screen
      .getAllByRole('radio')
      .every((radio) => !(radio as HTMLInputElement).checked),
  ).toBe(true);
  fireEvent.click(screen.getByLabelText('Sí'));
  for (let index = 1; index < 20; index++) await click('Agregar respuesta');
  expect(
    screen.getByRole('button', { name: 'Agregar respuesta' }),
  ).toBeDisabled();
  expect(screen.getByLabelText('Respuesta 20')).toHaveAttribute(
    'maxLength',
    '200',
  );
  await click('Responder después');
  await click('Descartar cambios y continuar');
  expect(
    screen
      .getAllByRole('radio')
      .every((radio) => !(radio as HTMLInputElement).checked),
  ).toBe(true);
});

it('consultar un ofrecimiento incierto no vuelve a escribir sin acción explícita', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  const original = vi.mocked(fetch).getMockImplementation()!;
  let offers = 0;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/offer/')) {
      offers++;
      readsFail = true;
      throw new TypeError('fallo antes de llegar al servidor');
    }
    return original(input, init);
  });
  mount('/inicio');
  await screen.findByRole('alert');
  readsFail = false;
  await click('Consultar perfil de nuevo');
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Reintentar ofrecimiento' }),
    ).toBeEnabled(),
  );
  expect(offers).toBe(1);
  await click('Reintentar ofrecimiento');
  await waitFor(() => expect(offers).toBe(2));
});

it('un ofrecimiento tardío no redirige después de cambiar la ubicación con historial', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  hold = true;
  mount('/inicio');
  await waitFor(() => expect(release).not.toBeNull());
  await click('Historial atrás');
  await act(async () => release?.());
  await screen.findByRole('heading', { name: /^¡Hola/ });
  expect(
    screen.queryByLabelText('Nombre para mostrar'),
  ).not.toBeInTheDocument();
  expect(commands).toHaveLength(1);
});

it('omitir desde enlace directo sin ofrecimiento previo conserva el inicio', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  mount('/perfil/configuracion');
  await nameField();
  await click('Omitir por ahora');
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByRole('heading', { name: /^¡Hola/ })).toBeInTheDocument();
  expect(
    screen.queryByLabelText('Nombre para mostrar'),
  ).not.toBeInTheDocument();
});

it.each(['focus', 'visibility', 'history'] as const)(
  'un POST de ofrecimiento fallido con GET sano no se repite ante %s',
  async (event) => {
    profile.offered_at = null;
    profile.offer_operation_id = null;
    const original = vi.mocked(fetch).getMockImplementation()!;
    let offers = 0;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (String(input).endsWith('/offer/')) {
        offers++;
        throw new TypeError('falló antes de persistir');
      }
      return original(input, init);
    });
    mount('/inicio');
    await screen.findByRole('button', { name: 'Reintentar ofrecimiento' });
    expect(offers).toBe(1);
    if (event === 'history') await click('Historial atrás');
    else if (event === 'visibility')
      fireEvent(document, new Event('visibilitychange'));
    else fireEvent(window, new Event('focus'));
    await screen.findByRole('heading', { name: /^¡Hola/ });
    await act(async () => {
      await Promise.resolve();
    });
    expect(offers).toBe(1);
    expect(
      screen.getByRole('button', { name: 'Reintentar ofrecimiento' }),
    ).toBeEnabled();
  },
);

it.each(['omitted', 'completed'] as const)(
  'un recorrido %s sin marca de ofrecimiento no se impone al recargar inicio',
  async (status) => {
    profile.offered_at = null;
    profile.offer_operation_id = null;
    profile.journey.status = status;
    mount('/inicio');
    await screen.findByRole('heading', { name: /^¡Hola/ });
    await act(async () => {
      await Promise.resolve();
    });
    expect(commands).toHaveLength(0);
  },
);

it('finalizar desde enlace directo inicial vuelve al inicio sin reabrirse', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  mount('/perfil/configuracion');
  await nameField();
  for (let i = 0; i < STEPS.length; i++) await skip();
  await click('Finalizar');
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByRole('heading', { name: /^¡Hola/ })).toBeInTheDocument();
  expect(
    commands.filter((command) => command.path.endsWith('/offer/')),
  ).toHaveLength(1);
});

it('un reintento de otra cuenta no autoriza repetir un ofrecimiento antiguo al volver', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  const original = vi.mocked(fetch).getMockImplementation()!;
  const offers = new Map<number, number>();
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/offer/')) {
      const owner = account!;
      offers.set(owner, (offers.get(owner) ?? 0) + 1);
      throw new TypeError('falló antes de persistir');
    }
    return original(input, init);
  });
  mount('/inicio');
  await screen.findByRole('button', { name: 'Reintentar ofrecimiento' });
  account = 2;
  fireEvent(window, new Event('focus'));
  await screen.findByText('persona2@example.test');
  await act(async () => {
    await Promise.resolve();
  });
  await click('Reintentar ofrecimiento');
  await act(async () => {
    await Promise.resolve();
  });
  expect(offers.get(2)).toBe(2);
  account = 1;
  fireEvent(window, new Event('focus'));
  await screen.findByText('persona1@example.test');
  await act(async () => {
    await Promise.resolve();
  });
  expect(offers.get(1)).toBe(1);
});

it.each(['pending', 'in_progress', 'omitted', 'completed'] as const)(
  'Mi perfil consulta todo con recorrido %s sin consumir ofrecimiento ni cambiar avance',
  async (status) => {
    profile.journey.status = status;
    profile.journey.last_saved_step = 'conditions';
    profile.offered_at = null;
    profile.offer_operation_id = null;
    profile.steps.allergies.data = {
      state: 'provided',
      entries: Array.from({ length: 20 }, (_, i) => ({
        id: `ficticia-${i}`,
        text: `Alergia ficticia ${i + 1}`,
      })),
    };
    profile.steps.conditions.data.state = 'none';
    profile.steps.blood.data.state = 'unknown';
    const before = structuredClone(profile);
    mount('/perfil');
    expect(
      await screen.findByRole('heading', { name: 'Mi perfil' }),
    ).toHaveFocus();
    await screen.findByText('Alergia ficticia 20');
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByText('Sin informar')).toBeInTheDocument();
    expect(screen.getByText('Declaro no tener')).toBeInTheDocument();
    expect(screen.getByText('No lo sé')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Nombre para mostrar'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Responder después' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name:
          status === 'pending' ? 'Configurar perfil' : 'Retomar configuración',
      }) !== null,
    ).toBe(status !== 'completed');
    fireEvent(window, new Event('focus'));
    await screen.findByText('Alergia ficticia 20');
    expect(profile).toEqual(before);
    expect(commands).toHaveLength(0);
  },
);

it('edita profesión, corrige y retira sin alterar cuestionario ni consumir ofrecimiento', async () => {
  profile.offered_at = null;
  profile.offer_operation_id = null;
  profile.journey.last_saved_step = 'conditions';
  const before = structuredClone(profile);
  mount('/perfil');
  await click('Editar profesión declarada');
  const input = await screen.findByLabelText('Profesión declarada');
  expect(input).toHaveValue('');
  fireEvent.change(input, { target: { value: 'Médica ficticia 🌿' } });
  await click('Guardar cambios');
  await screen.findByText('Médica ficticia 🌿');
  expect(profile.journey).toEqual(before.journey);
  expect(profile.steps).toEqual(before.steps);
  expect(profile.offered_at).toBeNull();
  expect(
    screen.queryByText(/Declarado por ti · Última actualización/),
  ).not.toBeInTheDocument();
  expect(profile.profession.source).toBe('self_declared');
  expect(profile.profession.updated_at).not.toBeNull();
  await click('Editar profesión declarada');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: 'Docente ficticia' },
  });
  await click('Guardar cambios');
  await screen.findByText('Docente ficticia');
  await click('Editar profesión declarada');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: '' },
  });
  await click('Guardar cambios');
  await screen.findByText('Sin informar');
  expect(commands.map((command) => command.path)).toEqual(
    Array(3).fill('/api/profile/profession/'),
  );
  expect(profile.profession.version).toBe(3);
});

it('valida profesión por caracteres Unicode recortados y permite corregir el exceso', async () => {
  mount('/perfil/editar/profession');
  const input = await screen.findByLabelText('Profesión declarada');
  fireEvent.change(input, { target: { value: '🌿'.repeat(101) } });
  await screen.findByRole('alert');
  expect(
    screen.getByRole('button', { name: 'Guardar cambios' }),
  ).toBeDisabled();
  expect(commands).toHaveLength(0);
  fireEvent.change(input, { target: { value: ` ${'🌿'.repeat(100)} ` } });
  expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled();
  await click('Guardar cambios');
  await screen.findByRole('heading', { name: 'Mi perfil' });
  expect(commands).toHaveLength(1);
});

it('cancelar edición exige guardar, descartar o seguir editando y vuelve al perfil', async () => {
  mount('/perfil/editar/profession');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: 'Borrador ficticio' },
  });
  await click('Cancelar');
  await click('Seguir editando');
  expect(await screen.findByLabelText('Profesión declarada')).toHaveValue(
    'Borrador ficticio',
  );
  await click('Mi perfil');
  await click('Descartar cambios y continuar');
  await screen.findByText('Sin informar');
  expect(commands).toHaveLength(0);
  await click('Editar profesión declarada');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: 'Guardado al salir ficticio' },
  });
  await click('Cancelar');
  await click('Guardar cambios y continuar');
  await screen.findByText('Guardado al salir ficticio');
  expect(commands).toHaveLength(1);
});

it('guardar una sección existente vuelve a vista general y conserva avance previo', async () => {
  mount('/perfil/editar/name');
  fireEvent.change(await nameField(), {
    target: { value: 'Nombre editado ficticio' },
  });
  await click('Guardar cambios');
  await screen.findByText('Nombre editado ficticio');
  expect(
    screen.queryByLabelText('Fecha de nacimiento'),
  ).not.toBeInTheDocument();
  expect(profile.journey.last_saved_step).toBe('name');
  expect(profile.journey.status).toBe('in_progress');
  await click('Retomar configuración');
  await screen.findByLabelText('Fecha de nacimiento');
  expect(
    screen.queryByLabelText('Profesión declarada'),
  ).not.toBeInTheDocument();
});

it.each(['lost', 'lost-unreadable', 'conflict', 'validation', 'csrf'] as const)(
  'la edición de profesión trata %s sin duplicar comandos ni perder borradores',
  async (failure) => {
    mount('/perfil/editar/profession');
    fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
      target: { value: 'Profesión local ficticia' },
    });
    mode = failure;
    await click('Guardar cambios');
    if (failure === 'lost') {
      await screen.findByText('Profesión local ficticia');
    } else {
      await screen.findByRole('alert');
      expect(await screen.findByLabelText('Profesión declarada')).toHaveValue(
        'Profesión local ficticia',
      );
      if (failure === 'lost-unreadable') {
        readsFail = false;
        await click('Consultar estado guardado');
        // Consultar recupera, sin ejecutar el destino del intento anterior.
        await screen.findByRole('heading', {
          name: 'Editar profesión declarada',
        });
      } else if (failure === 'conflict') {
        expect(
          screen.getByRole('button', { name: 'Guardar cambios' }),
        ).toBeDisabled();
        await click('Recuperar la versión vigente');
        expect(await screen.findByLabelText('Profesión declarada')).toHaveValue(
          'Otra profesión ficticia',
        );
      }
    }
    expect(commands).toHaveLength(1);
  },
);

it('retira profesión privada al cambiar cuenta y descarta confirmaciones tardías', async () => {
  mount('/perfil/editar/profession');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: 'Profesión privada ficticia' },
  });
  fireEvent(window, new Event('focus'));
  expect(
    screen.queryByDisplayValue('Profesión privada ficticia'),
  ).not.toBeInTheDocument();
  expect(await screen.findByLabelText('Profesión declarada')).toHaveValue(
    'Profesión privada ficticia',
  );
  hold = true;
  await click('Guardar cambios');
  await click('Historial atrás');
  await act(async () => release?.());
  await screen.findByRole('heading', { name: /^¡Hola/ });
  expect(
    screen.queryByRole('heading', { name: 'Mi perfil' }),
  ).not.toBeInTheDocument();
  account = 2;
  profile = profileFixture();
  fireEvent(window, new Event('focus'));
  await screen.findByText('persona2@example.test');
  fireEvent.click(screen.getByRole('link', { name: 'Ver perfil completo' }));
  await screen.findByText('Sin informar');
  expect(
    screen.queryByText('Profesión privada ficticia'),
  ).not.toBeInTheDocument();
});

it('una sección desconocida muestra página no encontrada sin editar ni ofrecer', async () => {
  profile.offered_at = null;
  mount('/perfil/editar/desconocida');
  await screen.findByRole('heading', { name: 'Página no encontrada' });
  expect(
    screen.queryByRole('button', { name: 'Guardar cambios' }),
  ).not.toBeInTheDocument();
  expect(commands).toHaveLength(0);
});

it('rechaza un bloque de profesión inválido como fallo de lectura recuperable', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input) === '/api/profile/')
      return json({ ...profile, profession: { data: { profession: 123 } } });
    return original(input, init);
  });
  mount('/perfil');
  await screen.findByRole('alert');
  expect(screen.queryByText('Sin informar')).not.toBeInTheDocument();
  vi.mocked(fetch).mockImplementation(original);
  await click('Consultar de nuevo');
  await screen.findByText('Sin informar');
});

it.each(['/perfil/', '/perfil/editar/profession/', '/perfil/configuracion/'])(
  'admite entrada directa y recarga por revalidación en %s',
  async (path) => {
    mount(path);
    if (path === '/perfil/') await screen.findByText('Sin informar');
    else if (path.includes('editar'))
      await screen.findByLabelText('Profesión declarada');
    else await nameField();
    fireEvent(window, new Event('focus'));
    if (path === '/perfil/') await screen.findByText('Sin informar');
    else if (path.includes('editar'))
      await screen.findByLabelText('Profesión declarada');
    else await nameField();
    expect(commands).toHaveLength(0);
  },
);

it('un rechazo de sesión al guardar profesión retira los datos y vuelve al ingreso', async () => {
  mount('/perfil/editar/profession');
  fireEvent.change(await screen.findByLabelText('Profesión declarada'), {
    target: { value: 'Borrador privado ficticio' },
  });
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/profession/')) {
      account = null;
      return json({ code: 'session_required', message: 'Inicia sesión.' }, 403);
    }
    return original(input, init);
  });
  await click('Guardar cambios');
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(
    screen.queryByDisplayValue('Borrador privado ficticio'),
  ).not.toBeInTheDocument();
});
