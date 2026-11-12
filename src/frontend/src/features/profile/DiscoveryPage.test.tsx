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
import {
  parseCandidate,
  parseSearchResult,
  parseUsername,
  parseVisibleProfile,
  type Username,
  type VisibleProfile,
} from './discoveryApi';

let account: number | null;
let saved: Username;
let detail: VisibleProfile;
let commands: Array<{
  path: string;
  body: Record<string, unknown>;
  csrf: string;
}>;
let reads: string[];
let failure:
  | 'ok'
  | 'lost'
  | 'lost-unreadable'
  | 'conflict'
  | 'csrf'
  | 'unavailable'
  | 'validation';
let readsFail: boolean;
let searchFail: boolean;
let missing: boolean;
let detailGate: Promise<void> | null;
let searchGate: Promise<void> | null;
let writeGate: Promise<void> | null;
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}
function Probe() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => void navigate('/perfiles/segundo_01')}>
        Otro candidato
      </button>
      <button onClick={() => void navigate('/perfil/usuario')}>
        Ruta usuario
      </button>
      <button onClick={() => void navigate(-1)}>Atrás externo</button>
    </>
  );
}
function mount(path = '/perfiles') {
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
async function editUsername(value = 'Ficticio_01') {
  fireEvent.change(await screen.findByLabelText('Nombre de usuario'), {
    target: { value },
  });
}
async function search(criterion = 'persona', mode = 'name') {
  fireEvent.change(await screen.findByLabelText('Buscar por'), {
    target: { value: mode },
  });
  fireEvent.change(
    screen.getByLabelText(
      mode === 'name' ? 'Parte del nombre' : 'Usuario, con o sin @',
    ),
    { target: { value: criterion } },
  );
  await click('Buscar');
}
beforeEach(() => {
  account = 1;
  saved = { username: null, version: 0, operation_id: null, updated_at: null };
  detail = {
    username: 'persona_00',
    display_name: 'Persona Ficticia',
    profession: 'Profesión ficticia',
    sections: {
      allergies: {
        state: 'provided',
        entries: Array.from(
          { length: 20 },
          (_, i) => `Entrada visible ficticia ${i + 1}`,
        ),
        source: 'self_declared',
        updated_at: '2026-11-12T14:00:00Z',
      },
      blood: { state: 'unknown', value: '', source: null, updated_at: null },
    },
  };
  commands = [];
  reads = [];
  failure = 'ok';
  readsFail = false;
  searchFail = false;
  missing = false;
  detailGate = null;
  searchGate = null;
  writeGate = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => {
      if (path.startsWith('/api/auth/')) {
        if (path.endsWith('/csrf/')) return json({ csrf_token: 'ficticio' });
        if (path.endsWith('/session/'))
          return json({ authenticated: account !== null });
        if (path.endsWith('/me/'))
          return json({ id: account, email: `cuenta${account}@example.test` });
        if (path.endsWith('/logout/')) {
          account = null;
          return new Response(null, { status: 204 });
        }
      }
      if (init.method === 'GET') {
        reads.push(path);
        if (path === '/api/profile/') return json(profileFixture());
        if (path === '/api/profile/username/') {
          if (readsFail) throw new TypeError('fallo de lectura simulado');
          return json(structuredClone(saved));
        }
        if (path.startsWith('/api/profiles/by-username/')) {
          const result = structuredClone(detail);
          const name = path.split('/').at(-2)!;
          result.username = name;
          if (name === 'segundo_01') result.display_name = 'Segunda Persona';
          if (detailGate && name !== 'segundo_01') await detailGate;
          if (missing)
            return json({ code: 'not_found', message: 'No disponible' }, 404);
          return json(result);
        }
        throw new Error(`Lectura inesperada: ${path}`);
      }
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      commands.push({
        path,
        body,
        csrf: (init.headers as Record<string, string>)['X-CSRFToken'],
      });
      if (path === '/api/profiles/search/') {
        if (searchGate) await searchGate;
        if (searchFail) throw new TypeError('fallo de consulta simulado');
        if (body.criterion === 'invalid')
          return json(
            {
              code: 'validation_error',
              message: 'Criterio inválido',
              errors: { criterion: ['Revisa el criterio.'] },
            },
            400,
          );
        if (body.criterion === 'mixtos')
          return json({
            count: 6,
            page: 1,
            previous_page: null,
            next_page: null,
            results: ['0ana', '_ana', 'an_a', 'ana01', 'ana_1', 'ana1'].map(
              (username) => ({
                username,
                display_name: 'Orden mixto ficticio',
                profession: '',
              }),
            ),
          });
        const count =
          body.criterion === 'ninguno' ? 0 : body.mode === 'username' ? 1 : 23;
        const page = Number(body.page);
        return json({
          count,
          page,
          previous_page: page > 1 ? page - 1 : null,
          next_page: page * 20 < count ? page + 1 : null,
          results: Array.from(
            { length: Math.min(20, Math.max(0, count - (page - 1) * 20)) },
            (_, i) => ({
              username: `persona_${String((page - 1) * 20 + i).padStart(2, '0')}`,
              display_name: 'Persona Ficticia',
              profession: 'Profesión ficticia',
            }),
          ),
        });
      }
      if (path === '/api/profile/username/') {
        if (writeGate) await writeGate;
        if (failure === 'csrf')
          return json(
            { code: 'csrf_failed', message: 'Protección vencida' },
            403,
          );
        if (failure === 'unavailable')
          return json(
            {
              code: 'username_unavailable',
              message: 'Ese usuario no está disponible.',
            },
            409,
          );
        if (failure === 'validation')
          return json(
            {
              code: 'validation_error',
              message: 'Revisa los campos.',
              errors: { username: ['Formato inválido.'] },
            },
            400,
          );
        if (failure === 'conflict') {
          saved = {
            username: 'otra_vista',
            version: saved.version + 1,
            operation_id: crypto.randomUUID(),
            updated_at: '2026-11-12T14:00:00Z',
          };
          return json({ code: 'version_conflict', message: 'Conflicto' }, 409);
        }
        saved = {
          username: body.username as string | null,
          version: Number(body.version) + 1,
          operation_id: String(body.operation_id),
          updated_at: '2026-11-12T14:00:00Z',
        };
        if (failure === 'lost-unreadable') readsFail = true;
        if (failure === 'lost' || failure === 'lost-unreadable')
          throw new TypeError('respuesta perdida');
        return json(structuredClone(saved));
      }
      throw new Error(`Escritura inesperada: ${path}`);
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

it('starts without directory, searches via CSRF JSON and returns from detail with a fresh query', async () => {
  mount();
  await screen.findByText('Introduce un criterio para buscar.');
  expect(commands).toEqual([]);
  await search();
  await screen.findByText('23 perfiles encontrados · Página 1');
  expect(commands[0]).toMatchObject({
    path: '/api/profiles/search/',
    body: { mode: 'name', criterion: 'persona', page: 1 },
    csrf: 'ficticio',
  });
  expect(window.sessionStorage.length).toBe(0);
  expect(window.localStorage.length).toBe(0);
  await click('@persona_00');
  expect(await screen.findByText('Entrada visible ficticia 20')).toBeVisible();
  expect(reads).toEqual(['/api/profiles/by-username/persona_00/']);
  expect(
    within(screen.getByRole('region', { name: 'Alergias' })).getAllByRole(
      'listitem',
    ),
  ).toHaveLength(20);
  expect(screen.queryByText(/cuenta1@example/)).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: /Editar/ }),
  ).not.toBeInTheDocument();
  await click('Volver a búsqueda');
  await screen.findByText('23 perfiles encontrados · Página 1');
  expect(commands).toHaveLength(2);
  expect(screen.getByLabelText('Parte del nombre')).toHaveValue('persona');
});

it('paginates using submitted criterion including the return to page one', async () => {
  mount();
  await search();
  await screen.findByText('23 perfiles encontrados · Página 1');
  fireEvent.change(screen.getByLabelText('Parte del nombre'), {
    target: { value: 'nuevo borrador' },
  });
  await click('Página siguiente');
  await screen.findByText('23 perfiles encontrados · Página 2');
  expect(screen.getAllByRole('button', { name: /^@persona/ })).toHaveLength(3);
  await click('Página anterior');
  await screen.findByText('23 perfiles encontrados · Página 1');
  expect(commands.map(({ body }) => body.criterion)).toEqual([
    'persona',
    'persona',
    'persona',
  ]);
});

it('distinguishes no matches, validation and recoverable query failures without writes', async () => {
  mount();
  await search('ninguno');
  expect(await screen.findByText('Sin coincidencias.')).toBeVisible();
  await search('invalid');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Revisa el criterio.',
  );
  expect(screen.queryByText('Sin coincidencias.')).not.toBeInTheDocument();
  searchFail = true;
  await search();
  await screen.findByRole('alert');
  const count = commands.length;
  searchFail = false;
  await click('Consultar de nuevo');
  await screen.findByText('23 perfiles encontrados · Página 1');
  expect(commands).toHaveLength(count + 1);
  expect(commands.every(({ path }) => path === '/api/profiles/search/')).toBe(
    true,
  );
});

it('reads a direct visible profile, distinguishes all-hidden from unavailable and errors', async () => {
  detail.sections = {};
  const mounted = mount('/perfiles/persona_00');
  expect(
    await screen.findByText('No hay información de salud visible.'),
  ).toBeVisible();
  expect(screen.getByRole('heading', { name: '@persona_00' })).toBeVisible();
  mounted.unmount();
  missing = true;
  mount('/perfiles/persona_00');
  expect(await screen.findByText('Perfil no disponible.')).toBeVisible();
  expect(
    screen.queryByText('No hay información de salud visible.'),
  ).not.toBeInTheDocument();
  expect(screen.queryByText('Persona Ficticia')).not.toBeInTheDocument();
});

it('discards late details after changing candidate', async () => {
  let release!: () => void;
  detailGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  mount('/perfiles/persona_00');
  await waitFor(() =>
    expect(reads).toContain('/api/profiles/by-username/persona_00/'),
  );
  await click('Otro candidato');
  expect(await screen.findByText('Segunda Persona')).toBeVisible();
  await act(async () => release());
  expect(screen.queryByText('Persona Ficticia')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '@segundo_01' })).toBeVisible();
});

it('withdraws visible content synchronously on session uncertainty and clears search on account change', async () => {
  mount();
  await search();
  await screen.findByText('23 perfiles encontrados · Página 1');
  await click('@persona_00');
  await screen.findByText('Entrada visible ficticia 20');
  let release!: () => void;
  detailGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  act(() => window.dispatchEvent(new Event('focus')));
  expect(
    screen.queryByText('Entrada visible ficticia 20'),
  ).not.toBeInTheDocument();
  account = 2;
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('pageshow'));
  });
  await act(async () => release());
  await screen.findByText('Entrada visible ficticia 20');
  await click('Volver a búsqueda');
  expect(
    await screen.findByText('Introduce un criterio para buscar.'),
  ).toBeVisible();
  expect(screen.getByLabelText('Usuario, con o sin @')).toHaveValue('');
});

it('clears criteria on reload and does not revive a late search after navigation', async () => {
  let release!: () => void;
  searchGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const mounted = mount();
  await search();
  await waitFor(() => expect(commands).toHaveLength(1));
  await click('Otro candidato');
  await act(async () => release());
  await screen.findByText('Segunda Persona');
  expect(
    screen.queryByRole('region', { name: 'Resultados de búsqueda' }),
  ).not.toBeInTheDocument();
  mounted.unmount();
  mount();
  await screen.findByText('Introduce un criterio para buscar.');
  expect(screen.getByLabelText('Usuario, con o sin @')).toHaveValue('');
});

it.each(['/perfiles', '/perfiles/persona_00', '/perfil/usuario'])(
  'protects direct route %s',
  async (path) => {
    account = null;
    mount(path);
    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeVisible();
    expect(reads).toEqual([]);
    expect(commands).toEqual([]);
  },
);

it('manages username independently, explains exposure, cancels and reserves before restoring', async () => {
  mount('/perfil/usuario');
  await editUsername();
  expect(
    screen.getByText(/cinco secciones de salud empiezan visibles/),
  ).toBeVisible();
  await click('Cancelar cambios');
  expect(screen.getByLabelText('Nombre de usuario')).toHaveValue('');
  expect(commands).toEqual([]);
  await editUsername();
  await click('Guardar usuario');
  await screen.findByText('Nombre de usuario guardado.');
  expect(saved.username).toBe('ficticio_01');
  expect(commands).toHaveLength(1);
  expect(commands[0].csrf).toBe('ficticio');
  await click('Retirar usuario');
  expect(saved.username).toBe('ficticio_01');
  await click('Guardar usuario');
  await screen.findByText('Nombre de usuario guardado.');
  expect(saved.username).toBeNull();
  await editUsername();
  await click('Guardar usuario');
  await screen.findByText('Nombre de usuario guardado.');
  expect(saved.version).toBe(3);
  expect(reads.every((path) => path === '/api/profile/username/')).toBe(true);
});

it('requires a decision before leaving a changed username', async () => {
  mount('/perfil/usuario');
  await editUsername();
  await click('Configurar visibilidad');
  expect(
    await screen.findByRole('heading', { name: 'Tienes cambios sin guardar' }),
  ).toHaveFocus();
  await click('Seguir editando');
  expect(screen.getByLabelText('Nombre de usuario')).toHaveValue('Ficticio_01');
  await click('Volver a Mi perfil');
  await click('Descartar cambios y continuar');
  expect(
    await screen.findByRole('heading', { name: 'Mi perfil', level: 1 }),
  ).toBeVisible();
  expect(commands).toEqual([]);
});

it.each(['csrf', 'unavailable', 'validation'] as const)(
  'allows correction after %s without automatic retry',
  async (mode) => {
    mount('/perfil/usuario');
    await editUsername();
    failure = mode;
    await click('Guardar usuario');
    await screen.findByRole('alert');
    expect(commands).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
    failure = 'ok';
    await click('Guardar usuario');
    await screen.findByText('Nombre de usuario guardado.');
    expect(commands).toHaveLength(2);
  },
);

it('reconciles lost username response without resending', async () => {
  mount('/perfil/usuario');
  await editUsername();
  failure = 'lost';
  await click('Guardar usuario');
  expect(await screen.findByText('Nombre de usuario guardado.')).toBeVisible();
  expect(commands).toHaveLength(1);
  expect(reads).toEqual(['/api/profile/username/', '/api/profile/username/']);
});

it('blocks an uncertain username until recovery read succeeds', async () => {
  mount('/perfil/usuario');
  await editUsername();
  failure = 'lost-unreadable';
  await click('Guardar usuario');
  await screen.findByRole('alert');
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeDisabled();
  expect(commands).toHaveLength(1);
  readsFail = false;
  await click('Consultar estado guardado');
  expect(
    await screen.findByText(
      'Guardado confirmado al consultar el estado persistido.',
    ),
  ).toBeVisible();
  expect(screen.getByLabelText('Nombre de usuario')).toHaveValue('ficticio_01');
  expect(commands).toHaveLength(1);
});

it('recovers conflicts explicitly and discards obsolete save destinations', async () => {
  mount('/perfil/usuario');
  await editUsername();
  await click('Volver a Mi perfil');
  failure = 'conflict';
  await click('Guardar cambios y continuar');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Recupera la versión vigente',
  );
  expect(
    screen.getByRole('button', { name: 'Guardar usuario' }),
  ).toBeDisabled();
  failure = 'ok';
  await click('Recuperar la versión vigente');
  expect(await screen.findByLabelText('Nombre de usuario')).toHaveValue(
    'otra_vista',
  );
  expect(commands).toHaveLength(1);
});

it('drops pagehide drafts and ignores destinations from a write completed in another location', async () => {
  mount('/perfil/usuario');
  await editUsername();
  await act(async () => window.dispatchEvent(new Event('pagehide')));
  expect(screen.queryByLabelText('Nombre de usuario')).not.toBeInTheDocument();
  await act(async () => window.dispatchEvent(new Event('pageshow')));
  expect(await screen.findByLabelText('Nombre de usuario')).toHaveValue('');
  await editUsername();
  await click('Volver a Mi perfil');
  let release!: () => void;
  writeGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await click('Guardar cambios y continuar');
  await waitFor(() => expect(commands).toHaveLength(1));
  await click('Otro candidato');
  await act(async () => release());
  await screen.findByText('Segunda Persona');
  expect(
    screen.queryByRole('heading', { name: 'Mi perfil', level: 1 }),
  ).not.toBeInTheDocument();
  expect(commands).toHaveLength(1);
});

it('validates exact transport contracts and rejects private fields or incoherent projections', () => {
  expect(parseUsername(saved)).toEqual(saved);
  expect(parseVisibleProfile(detail)).toEqual(detail);
  for (const invalid of [
    null,
    {},
    { ...saved, username: 'alias' },
    { ...saved, version: -1 },
    { ...saved, owner: 1 },
  ])
    expect(() => parseUsername(invalid)).toThrow();
  for (const invalid of [
    { username: 'alias', display_name: '', profession: '', email: 'privado' },
    { username: 'ALIAS', display_name: '', profession: '' },
  ])
    expect(() => parseCandidate(invalid)).toThrow();
  for (const invalid of [
    { ...detail, birth_date: '2000-01-01' },
    {
      ...detail,
      sections: {
        allergies: {
          state: 'provided',
          entries: [{ id: 'privado', text: 'dato' }],
          source: null,
          updated_at: null,
        },
      },
    },
  ])
    expect(() => parseVisibleProfile(invalid)).toThrow();
  expect(() =>
    parseSearchResult({
      count: 1,
      page: 1,
      previous_page: null,
      next_page: null,
      results: null,
    }),
  ).toThrow();
});

it('accepts a page shortened by a change between count and candidate reads', () => {
  expect(
    parseSearchResult({
      count: 1,
      page: 1,
      previous_page: null,
      next_page: null,
      results: [],
    }).results,
  ).toEqual([]);
});

it('renders the PostgreSQL collation order for usernames with digits and underscores', async () => {
  mount();
  await search('mixtos');
  await screen.findByText('6 perfiles encontrados · Página 1');
  expect(
    screen
      .getAllByRole('button', { name: /^@/ })
      .map((button) => button.textContent),
  ).toEqual(['@0ana', '@_ana', '@an_a', '@ana01', '@ana_1', '@ana1']);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(() =>
    parseSearchResult({
      count: 2,
      page: 1,
      previous_page: null,
      next_page: null,
      results: Array.from({ length: 2 }, () => ({
        username: 'repetido',
        display_name: '',
        profession: '',
      })),
    }),
  ).toThrow();
});
