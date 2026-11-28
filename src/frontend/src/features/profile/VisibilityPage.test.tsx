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
import type { Profile } from './api';
import {
  parsePreview,
  parseVisibility,
  VISIBILITY_KEYS,
  type Preview,
  type Visibility,
} from './visibilityApi';

const NOW = '2026-11-11T20:00:00Z';
let saved: Visibility;
let preview: Preview;
let profile: Profile;
let account: number | null;
let failure:
  'ok' | 'lost' | 'lost-unreadable' | 'conflict' | 'csrf' | 'validation';
let readsFail: boolean;
let holdWrite: boolean;
let releaseWrite: (() => void) | null;
let previewGate: Promise<void> | null;
let commands: Array<{ path: string; body: Record<string, unknown> }>;
let reads: string[];
function defaults(): Visibility {
  return {
    initialized: false,
    data: {
      allergies: true,
      conditions: true,
      medications: true,
      therapies: true,
      blood: true,
    },
    version: 0,
    operation_id: null,
    updated_at: null,
  };
}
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
      <button onClick={() => void navigate('/inicio')}>Historial inicio</button>
      <button onClick={() => void navigate('/perfil/visibilidad')}>
        Historial visibilidad
      </button>
    </>
  );
}
function mount(path = '/perfil/visibilidad') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
async function click(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
}
async function toggle(name = 'Alergias') {
  fireEvent.click(await screen.findByRole('checkbox', { name }));
}
async function settings() {
  await screen.findByRole('checkbox', { name: 'Alergias' });
}
async function save() {
  await click('Guardar visibilidad');
}
beforeEach(() => {
  saved = defaults();
  preview = {
    sections: {
      allergies: {
        state: 'provided',
        entries: Array.from(
          { length: 20 },
          (_, i) => `Entrada ficticia ${i + 1}`,
        ),
        source: 'self_declared',
        updated_at: NOW,
      },
      blood: { state: 'unknown', value: '', source: null, updated_at: null },
    },
  };
  profile = profileFixture();
  account = 1;
  failure = 'ok';
  readsFail = false;
  holdWrite = false;
  releaseWrite = null;
  previewGate = null;
  commands = [];
  reads = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      if (input.startsWith('/api/auth/')) {
        if (input.endsWith('/csrf/')) return json({ csrf_token: 'ficticio' });
        if (input.endsWith('/session/'))
          return json({ authenticated: account !== null });
        if (input.endsWith('/me/'))
          return json({ id: account, email: `cuenta${account}@example.test` });
        if (input.endsWith('/logout/')) {
          account = null;
          return new Response(null, { status: 204 });
        }
      }
      if (init.method === 'GET') {
        reads.push(input);
        if (input === '/api/profile/') return json(structuredClone(profile));
        if (readsFail) throw new TypeError('fallo de lectura simulado');
        if (input.endsWith('/preview/')) {
          const result = structuredClone(preview);
          if (previewGate) await previewGate;
          return json(result);
        }
        return json(structuredClone(saved));
      }
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      commands.push({ path: input, body });
      if (holdWrite)
        await new Promise<void>((resolve) => {
          releaseWrite = resolve;
        });
      if (failure === 'csrf')
        return json(
          { code: 'csrf_failed', message: 'Protección vencida' },
          403,
        );
      if (failure === 'validation')
        return json(
          { code: 'validation_error', message: 'Revisa la selección.' },
          400,
        );
      if (failure === 'conflict') {
        saved = {
          ...saved,
          version: saved.version + 1,
          initialized: true,
          operation_id: crypto.randomUUID(),
          updated_at: NOW,
        };
        return json({ code: 'version_conflict', message: 'Conflicto' }, 409);
      }
      saved = {
        initialized: true,
        version: Number(body.version) + 1,
        operation_id: String(body.operation_id),
        data: body.data as Visibility['data'],
        updated_at: NOW,
      };
      if (failure === 'lost-unreadable') readsFail = true;
      if (failure === 'lost' || failure === 'lost-unreadable')
        throw new TypeError('respuesta perdida');
      return json(structuredClone(saved));
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('loads exactly five initial controls without reading profile or writing', async () => {
  mount();
  await settings();
  expect(screen.getAllByRole('checkbox')).toHaveLength(5);
  for (const control of screen.getAllByRole('checkbox'))
    expect(control).toBeChecked();
  expect(screen.getByText(/cinco secciones comienzan visibles/)).toBeVisible();
  expect(reads).toEqual(['/api/profile/visibility/']);
  expect(commands).toEqual([]);
});

it.each(['pending', 'in_progress', 'omitted', 'completed'] as const)(
  'accesses settings from profile with journey %s without consuming offer',
  async (status) => {
    profile.journey.status = status;
    profile.offered_at = null;
    mount('/perfil');
    await click('Configurar visibilidad');
    await settings();
    expect(commands).toEqual([]);
    await click('Volver a Mi perfil');
    expect(
      await screen.findByRole('heading', { name: 'Mi perfil', level: 1 }),
    ).toBeVisible();
  },
);

it('keeps medications and therapies independent and cancels without writing', async () => {
  mount();
  await settings();
  await toggle('Medicamentos');
  expect(
    screen.getByRole('checkbox', { name: 'Otros tratamientos' }),
  ).toBeChecked();
  expect(screen.getByText('Cambios sin guardar.')).toBeVisible();
  await click('Cancelar cambios');
  expect(screen.getByRole('checkbox', { name: 'Medicamentos' })).toBeChecked();
  expect(commands).toEqual([]);
});

it('saves atomically then reloads persisted preference on reentry', async () => {
  mount();
  await settings();
  await toggle();
  await save();
  expect(await screen.findByText('Visibilidad guardada.')).toBeVisible();
  expect(commands).toHaveLength(1);
  expect(commands[0].body.version).toBe(0);
  expect(saved.data.allergies).toBe(false);
  expect(saved.data.therapies).toBe(true);
  await click('Volver a Mi perfil');
  await click('Configurar visibilidad');
  expect(
    await screen.findByRole('checkbox', { name: 'Alergias' }),
  ).not.toBeChecked();
  expect(commands).toHaveLength(1);
});

it('offers stay, discard and save before leaving, and preview reads saved projection', async () => {
  mount();
  await settings();
  await toggle();
  await click('Ver vista previa guardada');
  expect(
    await screen.findByRole('heading', { name: 'Tienes cambios sin guardar' }),
  ).toHaveFocus();
  await click('Seguir editando');
  expect(screen.getByRole('checkbox', { name: 'Alergias' })).not.toBeChecked();
  await click('Ver vista previa guardada');
  await click('Descartar cambios y continuar');
  expect(await screen.findByText('Entrada ficticia 20')).toBeVisible();
  expect(commands).toEqual([]);
  await click('Configurar visibilidad');
  await settings();
  await toggle();
  await click('Ver vista previa guardada');
  await click('Guardar cambios y continuar');
  expect(await screen.findByText('Entrada ficticia 20')).toBeVisible();
  expect(commands).toHaveLength(1);
  expect(reads.filter((path) => path === '/api/profile/')).toHaveLength(0);
});

it('renders full preview, states, source and technical timestamp without own snapshot', async () => {
  preview.sections.conditions = {
    state: 'none',
    entries: [],
    source: 'self_declared',
    updated_at: NOW,
  };
  preview.sections.therapies = {
    state: 'unanswered',
    entries: [],
    source: null,
    updated_at: null,
  };
  mount('/perfil/visibilidad/vista-previa');
  expect(await screen.findByText('Entrada ficticia 20')).toBeVisible();
  expect(screen.getByText('Declaro no tener')).toBeVisible();
  expect(screen.getByText('Desconocido')).toBeVisible();
  expect(screen.getByText('Sin responder')).toBeVisible();
  expect(screen.getAllByText(/Última actualización:/)).toHaveLength(2);
  expect(screen.queryByText(/cuenta1@example/)).not.toBeInTheDocument();
  expect(reads).toEqual(['/api/profile/visibility/preview/']);
  expect(commands).toEqual([]);
});

it('distinguishes all-hidden empty state from an error', async () => {
  preview = { sections: {} };
  mount('/perfil/visibilidad/vista-previa');
  expect(
    await screen.findByText('No hay información de salud visible.'),
  ).toBeVisible();
  expect(screen.queryByText('Declaro no tener')).not.toBeInTheDocument();
});

it('recovers a preview read failure without inventing an empty state', async () => {
  readsFail = true;
  mount('/perfil/visibilidad/vista-previa');
  await screen.findByRole('alert');
  expect(
    screen.queryByText('No hay información de salud visible.'),
  ).not.toBeInTheDocument();
  readsFail = false;
  await click('Consultar de nuevo');
  expect(await screen.findByText('Entrada ficticia 20')).toBeVisible();
  expect(commands).toEqual([]);
});

it('reconciles lost response with one POST and confirms persisted result', async () => {
  mount();
  await settings();
  await toggle();
  failure = 'lost';
  await save();
  expect(await screen.findByText('Visibilidad guardada.')).toBeVisible();
  expect(commands).toHaveLength(1);
  expect(reads).toEqual([
    '/api/profile/visibility/',
    '/api/profile/visibility/',
  ]);
});

it('keeps navigation blocked until failed reconciliation is explicitly recovered', async () => {
  mount();
  await settings();
  await toggle();
  failure = 'lost-unreadable';
  await save();
  await screen.findByRole('alert');
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Ver vista previa guardada' }),
  ).toBeDisabled();
  expect(commands).toHaveLength(1);
  readsFail = false;
  await click('Consultar estado guardado');
  expect(
    await screen.findByText(
      'Guardado confirmado al consultar el estado persistido.',
    ),
  ).toBeVisible();
  expect(screen.getByRole('checkbox', { name: 'Alergias' })).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
  expect(commands).toHaveLength(1);
});

it('requires explicit recovery on conflict and cancels former destination', async () => {
  mount();
  await settings();
  await toggle();
  await click('Ver vista previa guardada');
  failure = 'conflict';
  await click('Guardar cambios y continuar');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Recupera la versión vigente',
  );
  expect(
    screen.getByRole('button', { name: 'Guardar visibilidad' }),
  ).toBeDisabled();
  failure = 'ok';
  await click('Recuperar la versión vigente');
  await settings();
  expect(screen.queryByText('Entrada ficticia 20')).not.toBeInTheDocument();
  expect(commands).toHaveLength(1);
});

it.each(['csrf', 'validation'] as const)(
  'allows manual correction after %s without resending',
  async (mode) => {
    mount();
    await settings();
    await toggle();
    failure = mode;
    await save();
    await screen.findByRole('alert');
    expect(commands).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
    failure = 'ok';
    await save();
    expect(await screen.findByText('Visibilidad guardada.')).toBeVisible();
    expect(commands).toHaveLength(2);
  },
);

it('blocks double submit and offered navigation during a write', async () => {
  mount();
  await settings();
  await toggle();
  holdWrite = true;
  await save();
  await waitFor(() => expect(releaseWrite).not.toBeNull());
  fireEvent.submit(
    screen
      .getByRole('button', { name: 'Guardar visibilidad' })
      .closest('form')!,
  );
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeDisabled();
  await act(async () => {
    releaseWrite!();
  });
  expect(await screen.findByText('Visibilidad guardada.')).toBeVisible();
  expect(commands).toHaveLength(1);
});

it('rejects a late preview after navigation and another account', async () => {
  let release!: () => void;
  previewGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  mount('/perfil/visibilidad/vista-previa');
  await waitFor(() =>
    expect(reads).toContain('/api/profile/visibility/preview/'),
  );
  account = 2;
  await click('Historial visibilidad');
  await settings();
  await act(async () => release());
  expect(screen.queryByText('Entrada ficticia 20')).not.toBeInTheDocument();
});

it('withdraws health on session uncertainty and drops pagehide drafts', async () => {
  mount();
  await settings();
  await toggle();
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'));
  });
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  await act(async () => {
    window.dispatchEvent(new Event('pageshow'));
  });
  await settings();
  expect(screen.getByRole('checkbox', { name: 'Alergias' })).toBeChecked();
  expect(commands).toEqual([]);
});

it('does not execute old destinations after a write completes in another location', async () => {
  mount();
  await settings();
  await toggle();
  await click('Ver vista previa guardada');
  holdWrite = true;
  await click('Guardar cambios y continuar');
  await waitFor(() => expect(releaseWrite).not.toBeNull());
  await click('Historial visibilidad');
  await act(async () => releaseWrite!());
  await screen.findByRole('checkbox', { name: 'Alergias' });
  expect(screen.queryByText('Entrada ficticia 20')).not.toBeInTheDocument();
  expect(commands).toHaveLength(1);
});

it('protects direct routes without a session', async () => {
  account = null;
  mount('/perfil/visibilidad/vista-previa');
  expect(
    await screen.findByRole('heading', { name: 'Iniciar sesión' }),
  ).toBeVisible();
  expect(reads).toEqual([]);
});

it('provides named controls and a separate direct preview access on Mi perfil', async () => {
  mount('/perfil');
  await click('Ver vista previa');
  const section = await screen.findByRole('region', { name: 'Alergias' });
  expect(within(section).getAllByRole('listitem')).toHaveLength(20);
});

it('validates exact projection and strict preference contracts at HTTP boundary', () => {
  expect(parseVisibility(defaults())).toEqual(defaults());
  expect(parsePreview(preview)).toEqual(preview);
  for (const key of VISIBILITY_KEYS) {
    expect(() =>
      parseVisibility({
        ...defaults(),
        data: { ...defaults().data, [key]: 'true' },
      }),
    ).toThrow();
  }
  for (const invalid of [
    null,
    {},
    { sections: { owner: 1 } },
    { ...preview, name: 'Privado' },
    {
      sections: {
        allergies: {
          ...preview.sections.allergies,
          entries: [{ id: 'privado', text: 'privado' }],
        },
      },
    },
    {
      sections: {
        blood: { state: 'none', value: '', source: null, updated_at: null },
      },
    },
    {
      sections: {
        allergies: {
          state: 'unknown',
          entries: ['incoherente'],
          source: null,
          updated_at: null,
        },
      },
    },
  ])
    expect(() => parsePreview(invalid)).toThrow();
  expect(() => parseVisibility({ ...defaults(), initialized: true })).toThrow();
});
