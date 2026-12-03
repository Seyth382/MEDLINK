import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';

const account = {
  id: '10',
  email: 'cuenta-ficticia@example.test',
  role: 'user',
  status: 'active',
};
const other = {
  id: '20',
  email: 'otra-cuenta-ficticia@example.test',
  role: 'user',
  status: 'active',
};
const summary = { page: 1, pages: 1, items: [account, other] };
const detail = {
  ...account,
  revision: '0',
  actions: [
    {
      code: 'suspend',
      reasons: [{ code: 'security_review', label: 'Revisión de seguridad' }],
    },
  ],
};
const event = {
  id: '1',
  origin: 'account',
  actor: '1',
  target: '10',
  action: 'suspend',
  reason: 'security_review',
  occurred_at: '2026-12-03T12:00:00Z',
  result: 'applied',
};

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mount(
  fetchAdmin: (url: string, init: RequestInit) => Response | Promise<Response>,
  capability = () => true,
  logout?: () => Response | Promise<Response>,
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      if (url === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (url === '/api/auth/session/') return json({ authenticated: true });
      if (url === '/api/auth/me/')
        return json({
          id: 1,
          email: 'admin-ficticio@example.test',
          ...(capability() ? { can_administer: true } : {}),
        });
      if (url === '/api/profile/') return json(profileFixture());
      if (url === '/api/auth/logout/' && logout) return logout();
      if (url.startsWith('/api/administration/')) return fetchAdmin(url, init);
      return json({ code: 'not_found', message: 'No disponible' }, 404);
    }),
  );
  return render(
    <MemoryRouter
      initialEntries={['/administracion/cuentas']}
      useTransitions={false}
    >
      <App />
    </MemoryRouter>,
  );
}

afterEach(() => vi.unstubAllGlobals());

it('bloquea la entrada de una sesión sin capacidad y no solicita cuentas', async () => {
  const api = vi.fn(() => json(summary));
  mount(api, () => false);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Tu cuenta no tiene acceso',
  );
  expect(api).not.toHaveBeenCalled();
});

it('vuelve a la primera página de Personal si la página elegida deja de existir', async () => {
  let firstPageReads = 0;
  const api = vi.fn((url: string) => {
    if (url.endsWith('/staff/?page=2'))
      return json({ code: 'not_found', message: 'No disponible' }, 404);
    if (url.endsWith('/staff/?page=1')) {
      firstPageReads += 1;
      return json({
        page: 1,
        pages: firstPageReads === 1 ? 2 : 1,
        items: [{ ...account, role: 'support' }],
      });
    }
    return json(summary);
  });
  mount(api);
  fireEvent.click(await screen.findByRole('link', { name: 'Personal' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Esta página ya no está disponible',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Volver a la primera página' }),
  );
  expect(
    await screen.findByRole('button', {
      name: /^cuenta-ficticia@example.test/,
    }),
  ).toBeVisible();
  expect(firstPageReads).toBe(2);
  expect(
    api.mock.calls.filter(([url]) => url.endsWith('/staff/?page=2')),
  ).toHaveLength(1);
});

it('informa la renovación de CSRF en un cierre rechazado y permite volver a intentarlo', async () => {
  const logout = vi.fn(() =>
    json({ code: 'csrf_failed', message: 'CSRF' }, 403),
  );
  mount(
    () => json(summary),
    () => true,
    logout,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Protección renovada',
  );
  expect(logout).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
});

it('informa el estado comprobado si se pierde la respuesta de cierre y la sesión sigue activa', async () => {
  const logout = vi.fn(() =>
    Promise.reject(new TypeError('Respuesta ficticia perdida')),
  );
  mount(
    () => json(summary),
    () => true,
    logout,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
  expect(
    await screen.findByText(/Se perdió la confirmación de la operación/),
  ).toBeVisible();
  expect(logout).toHaveBeenCalledOnce();
  expect(screen.getByRole('heading', { name: 'Cuentas' })).toBeVisible();
});

it('busca con CSRF, permite cancelar y recupera el evento tras perder la respuesta', async () => {
  let applied = false;
  let requests = 0;
  let operation = '';
  const api = vi.fn((url: string, init: RequestInit) => {
    if (url.endsWith('/accounts/?page=1')) return json(summary);
    if (url.endsWith('/accounts/search/')) {
      const body: unknown = JSON.parse(String(init.body));
      expect(body).toEqual({ query: 'ficticia', page: 1 });
      expect(init.headers).toEqual(
        expect.objectContaining({
          'X-CSRFToken': 'ficticio',
          'X-Administration-Account': '1',
        }),
      );
      return json(summary);
    }
    if (url.endsWith('/accounts/10/'))
      return json(
        applied
          ? { ...detail, status: 'suspended', revision: '1', actions: [] }
          : detail,
      );
    if (url.endsWith('/accounts/10/actions/')) {
      requests += 1;
      operation = (JSON.parse(String(init.body)) as { request_id: string })
        .request_id;
      applied = true;
      return Promise.reject(new TypeError('Se perdió la respuesta ficticia'));
    }
    if (url.includes('/audit/?request_id=')) return json({ event });
    if (url.endsWith('/audit/?page=1'))
      return json({ page: 1, pages: 1, items: applied ? [event] : [] });
    return json({ code: 'not_found', message: 'No disponible' }, 404);
  });
  mount(api);
  await screen.findByRole('button', { name: /^cuenta-ficticia@example.test/ });
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'ficticia' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  const row = await screen.findByRole('button', {
    name: /^cuenta-ficticia@example.test/,
  });
  fireEvent.click(row);
  const suspend = await screen.findByRole('button', {
    name: 'Suspender cuenta',
  });
  fireEvent.click(suspend);
  expect(
    screen.getByRole('combobox', { name: 'Motivo administrativo' }),
  ).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(suspend).toHaveFocus();
  expect(requests).toBe(0);
  fireEvent.click(suspend);
  fireEvent.change(
    screen.getByRole('combobox', { name: 'Motivo administrativo' }),
    {
      target: { value: 'security_review' },
    },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(
    await screen.findByText(
      'Cambio aplicado. Puedes consultarlo en Auditoría.',
    ),
  ).toBeVisible();
  expect(requests).toBe(1);
  expect(operation).toMatch(/^[a-f0-9-]{36}$/);
  expect(
    api.mock.calls.some(([url]) =>
      url.endsWith('/audit/?request_id=' + operation),
    ),
  ).toBe(true);
  expect(
    await within(
      screen.getByRole('region', { name: 'Detalle de cuenta' }),
    ).findByText('Suspendida'),
  ).toBeVisible();
  expect(
    screen.queryByRole('link', { name: 'Incidencias' }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Auditoría' }));
  expect(
    await screen.findByText('Suspensión de cuenta · Cuenta 10'),
  ).toBeVisible();
});

it.each([
  ['administration_required', 403],
  ['account_changed', 409],
] as const)(
  'retira el directorio ante %s y descarta un detalle tardío',
  async (code, status) => {
    let allowed = true;
    let completeOld: ((value: Response) => void) | undefined;
    const api = vi.fn((url: string) => {
      if (url.endsWith('/accounts/?page=1')) return json(summary);
      if (url.endsWith('/accounts/10/'))
        return new Promise<Response>((resolve) => {
          completeOld = resolve;
        });
      if (url.endsWith('/accounts/20/')) {
        allowed = false;
        return json({ code, message: 'Acceso cambió' }, status);
      }
      return json({ code: 'not_found', message: 'No disponible' }, 404);
    });
    mount(api, () => allowed);
    fireEvent.click(
      await screen.findByRole('button', {
        name: /^cuenta-ficticia@example.test/,
      }),
    );
    await waitFor(() => expect(completeOld).toBeTypeOf('function'));
    fireEvent.click(
      screen.getByRole('button', {
        name: /^otra-cuenta-ficticia@example.test/,
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tu cuenta no tiene acceso',
    );
    await act(async () => completeOld?.(json(detail)));
    expect(screen.queryByText(account.email)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Suspender cuenta' }),
    ).not.toBeInTheDocument();
  },
);
