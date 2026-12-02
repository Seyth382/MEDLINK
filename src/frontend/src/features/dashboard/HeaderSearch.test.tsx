import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import type { SearchResult } from '@/features/profile/discoveryApi';

type Query = { mode: string; criterion: string; page: number };
let account: number | null;
let queries: Query[];
let signals: AbortSignal[];
let respond: (query: Query) => Promise<Response>;
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}
function result(query: Query): SearchResult {
  return {
    count: 23,
    page: query.page,
    previous_page: query.page === 1 ? null : 1,
    next_page: query.page === 1 ? 2 : null,
    results: [
      {
        username:
          query.criterion.toLowerCase().replace('@', '') +
          (query.page === 1 ? '_00' : '_20'),
        display_name: 'Persona ficticia',
        profession: '',
      },
    ],
  };
}
function Probe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Ruta de prueba">{location.pathname}</output>
      <button onClick={() => void navigate(-1)}>Atrás prueba</button>
      <button onClick={() => void navigate(1)}>Adelante prueba</button>
      <button onClick={() => void navigate('/perfiles')}>
        Otra búsqueda prueba
      </button>
    </>
  );
}
function mount(path = '/inicio') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
async function input() {
  return screen.findByRole('textbox', { name: 'Buscar perfiles por usuario' });
}
async function search(value = 'nico') {
  const field = await input();
  act(() => field.focus());
  fireEvent.change(field, { target: { value } });
  fireEvent.submit(field.closest('form')!);
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
beforeEach(() => {
  account = 1;
  queries = [];
  signals = [];
  respond = async (q) => json(result(q));
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => {
      if (path.endsWith('/csrf/')) return json({ csrf_token: 'ficticio' });
      if (path.endsWith('/session/'))
        return json({ authenticated: account !== null });
      if (path.endsWith('/me/'))
        return json({ id: account, email: `cuenta${account}@example.test` });
      if (path.endsWith('/logout/')) {
        account = null;
        return new Response(null, { status: 204 });
      }
      if (path === '/api/profile/') return json(profileFixture());
      if (path === '/api/history/medications/summary/')
        return json({ count: 0, names: [], state: 'unanswered' });
      if (path === '/api/appointments/summary/') return json({ results: [] });
      if (
        path === '/api/history/exams/summary/' ||
        path === '/api/history/activity/summary/'
      )
        return json({ results: [] });
      if (path === '/api/profiles/search/') {
        const q = JSON.parse(init.body as string) as Query;
        queries.push(q);
        signals.push(init.signal as AbortSignal);
        expect((init.headers as Record<string, string>)['X-CSRFToken']).toBe(
          'ficticio',
        );
        expect(init.cache).toBe('no-store');
        return respond(q);
      }
      if (path.startsWith('/api/profiles/by-username/'))
        return json({
          username: path.split('/').at(-2),
          display_name: 'Persona ficticia',
          profession: '',
          sections: {},
        });
      throw new Error(`Ruta inesperada: ${path}`);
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
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('consulta en el header con CSRF sin directorio y valida antes de buscar', async () => {
  mount();
  const field = await input();
  act(() => field.focus());
  expect(queries).toHaveLength(0);
  for (const value of ['n', '@n', 'ni%', '@@nico', 'ni co']) {
    fireEvent.change(field, { target: { value } });
    fireEvent.submit(field.closest('form')!);
    expect(queries).toHaveLength(0);
  }
  await search('@NICO');
  await screen.findByRole('link', { name: /@nico_00/ });
  expect(queries).toEqual([
    { mode: 'username_partial', criterion: '@NICO', page: 1 },
  ]);
  expect(screen.getByLabelText('Ruta de prueba')).toHaveTextContent('/inicio');
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
  expect(localStorage.length + sessionStorage.length).toBe(0);
});

it('espera 300 ms y al terminar composición inicia una sola consulta', async () => {
  mount();
  const field = await input();
  act(() => field.focus());
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  fireEvent.compositionStart(field);
  fireEvent.change(field, { target: { value: 'nico' } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(600);
  });
  expect(queries).toHaveLength(0);
  fireEvent.compositionEnd(field);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(299);
  });
  expect(queries).toHaveLength(0);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(queries).toHaveLength(1);
  expect(screen.getByRole('link', { name: /@nico_00/ })).toBeInTheDocument();
});

it('el envío explícito cancela la espera y no duplica la consulta', async () => {
  mount();
  const field = await input();
  act(() => field.focus());
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  fireEvent.change(field, { target: { value: 'nico' } });
  fireEvent.submit(field.closest('form')!);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(queries).toHaveLength(1);
  expect(field).toHaveFocus();
});

it('descarta respuesta anterior aunque el transporte ignore el aborto', async () => {
  const gate = deferred<Response>();
  respond = (q) =>
    q.criterion === 'nico' ? gate.promise : Promise.resolve(json(result(q)));
  mount();
  await search();
  await waitFor(() => expect(queries).toHaveLength(1));
  await search('ana');
  await screen.findByRole('link', { name: /@ana_00/ });
  expect(signals[0].aborted).toBe(true);
  await act(async () => {
    gate.resolve(json(result(queries[0])));
  });
  expect(
    screen.queryByRole('link', { name: /@nico_00/ }),
  ).not.toBeInTheDocument();
});

it.each([
  'escape',
  'fuera',
  'foco',
  'limpiar',
  'pagehide',
  'cuenta',
  'ruta',
  'logout',
])(
  'retira búsqueda y descarta resultados tardíos al abandonar por %s',
  async (reason) => {
    const gate = deferred<Response>();
    respond = () => gate.promise;
    mount();
    await search();
    await waitFor(() => expect(queries).toHaveLength(1));
    const field = await input();
    if (reason === 'escape') fireEvent.keyDown(field, { key: 'Escape' });
    if (reason === 'fuera') fireEvent.pointerDown(document.body);
    if (reason === 'foco')
      fireEvent.blur(field, {
        relatedTarget: screen.getByRole('button', { name: 'Cerrar sesión' }),
      });
    if (reason === 'limpiar')
      fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    if (reason === 'pagehide')
      act(() => {
        window.dispatchEvent(new Event('pagehide'));
      });
    if (reason === 'cuenta') {
      account = 2;
      act(() => {
        window.dispatchEvent(new Event('focus'));
      });
      await input();
    }
    if (reason === 'ruta')
      fireEvent.click(
        screen.getByRole('button', { name: 'Otra búsqueda prueba' }),
      );
    if (reason === 'logout')
      fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await act(async () => {
      gate.resolve(json(result(queries[0])));
    });
    expect(
      screen.queryByRole('link', { name: /@nico_00/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', {
        name: 'Resultados de búsqueda de perfiles',
      }),
    ).not.toBeInTheDocument();
    if (reason === 'escape') expect(field).toHaveFocus();
    if (reason === 'cuenta') expect(await input()).toHaveValue('');
  },
);

it('distingue vacío y fallo y reintenta solo a petición del usuario', async () => {
  respond = async () => {
    throw new TypeError('fallo simulado');
  };
  mount();
  await search();
  await screen.findByRole('alert');
  expect(queries).toHaveLength(1);
  expect(screen.queryByText('Sin coincidencias.')).not.toBeInTheDocument();
  respond = async (q) =>
    json({ ...result(q), count: 0, results: [], next_page: null });
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar búsqueda' }));
  await screen.findByText('Sin coincidencias.');
  expect(queries).toHaveLength(2);
});

it('pagina en el panel y editar vuelve a la primera página', async () => {
  mount();
  await search();
  await screen.findByRole('link', { name: /@nico_00/ });
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  await screen.findByRole('link', { name: /@nico_20/ });
  await search('ana');
  await screen.findByRole('link', { name: /@ana_00/ });
  expect(queries.map((q) => q.page)).toEqual([1, 2, 1]);
});

it('retorna del detalle por control y Atrás/Adelante reconsultando el criterio y página', async () => {
  mount();
  await search();
  await screen.findByRole('link', { name: /@nico_00/ });
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  const link = await screen.findByRole('link', { name: /@nico_20/ });
  fireEvent.click(link);
  await screen.findByRole('heading', { name: 'Perfil visible' });
  fireEvent.click(screen.getByRole('button', { name: 'Volver a búsqueda' }));
  await screen.findByRole('link', { name: /@nico_20/ });
  expect(await input()).toHaveValue('nico');
  expect(queries.at(-1)?.page).toBe(2);
  fireEvent.click(screen.getByRole('link', { name: /@nico_20/ }));
  await screen.findByRole('heading', { name: 'Perfil visible' });
  fireEvent.click(screen.getByRole('button', { name: 'Atrás prueba' }));
  await screen.findByRole('link', { name: /@nico_20/ });
  fireEvent.click(screen.getByRole('button', { name: 'Adelante prueba' }));
  await screen.findByRole('heading', { name: 'Perfil visible' });
  expect(queries.filter((q) => q.page === 2)).toHaveLength(3);
});

it('el enlace directo conserva regreso a la búsqueda separada y remonte no conserva criterio', async () => {
  const instance = mount('/perfiles/nico_00');
  await screen.findByRole('heading', { name: 'Perfil visible' });
  fireEvent.click(screen.getByRole('button', { name: 'Volver a búsqueda' }));
  await screen.findByLabelText('Buscar por');
  expect(screen.getByLabelText('Ruta de prueba')).toHaveTextContent(
    '/perfiles',
  );
  instance.unmount();
  const next = mount();
  await search();
  await screen.findByRole('link', { name: /@nico_00/ });
  next.unmount();
  mount();
  expect(await input()).toHaveValue('');
});

it.each(['limpieza', 'cambio de cuenta'])(
  'descarta la referencia de regreso tras %s antes de usar Adelante',
  async (reason) => {
    mount();
    await search();
    fireEvent.click(await screen.findByRole('link', { name: /@nico_00/ }));
    await screen.findByRole('heading', { name: 'Perfil visible' });
    fireEvent.click(screen.getByRole('button', { name: 'Atrás prueba' }));
    await screen.findByRole('link', { name: /@nico_00/ });
    if (reason === 'limpieza') {
      fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    } else {
      for (const id of [2, 1]) {
        account = id;
        act(() => {
          window.dispatchEvent(new Event('focus'));
        });
        await screen.findByText(`cuenta${id}@example.test`);
        await waitFor(async () => expect(await input()).toHaveValue(''));
      }
    }
    expect(await input()).toHaveValue('');
    const count = queries.length;
    fireEvent.click(screen.getByRole('button', { name: 'Adelante prueba' }));
    await screen.findByRole('heading', { name: 'Perfil visible' });
    fireEvent.click(screen.getByRole('button', { name: 'Volver a búsqueda' }));
    await screen.findByLabelText('Buscar por');
    expect(screen.getByLabelText('Ruta de prueba')).toHaveTextContent(
      /^\/perfiles$/,
    );
    expect(queries).toHaveLength(count);
  },
);

it('los resultados no roban foco y Escape desde un candidato cierra sin reabrir', async () => {
  mount();
  await search();
  const link = await screen.findByRole('link', { name: /@nico_00/ });
  const field = await input();
  expect(field).toHaveFocus();
  const panel = screen.getByRole('region', {
    name: 'Resultados de búsqueda de perfiles',
  });
  expect(within(panel).getByRole('status')).toHaveTextContent('23 perfiles');
  act(() => link.focus());
  fireEvent.keyDown(link, { key: 'Escape' });
  expect(field).toHaveFocus();
  expect(
    screen.queryByRole('region', {
      name: 'Resultados de búsqueda de perfiles',
    }),
  ).not.toBeInTheDocument();
});
