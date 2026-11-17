import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router';
import type { ReactNode } from 'react';
import { useAccess } from './useAccess';
import { AccessError } from './api';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
let csrfCalls: number;
let sessionCalls: number;
let authenticated: boolean;
let csrfGate: ReturnType<typeof deferred<Response>> | null;
function Probe() {
  const navigate = useNavigate();
  return <button onClick={() => void navigate('/otra')}>Navegar prueba</button>;
}
function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/inicio']} useTransitions={false}>
      {children}
      <Probe />
    </MemoryRouter>
  );
}
const json = (value: unknown) => new Response(JSON.stringify(value));
beforeEach(() => {
  csrfCalls = 0;
  sessionCalls = 0;
  authenticated = true;
  csrfGate = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path.endsWith('/csrf/')) {
        csrfCalls++;
        if (csrfGate) {
          const gate = csrfGate;
          csrfGate = null;
          return gate.promise;
        }
        return json({ csrf_token: `token-${csrfCalls}` });
      }
      if (path.endsWith('/session/')) {
        sessionCalls++;
        return json({ authenticated });
      }
      if (path.endsWith('/me/'))
        return json({ id: 1, email: 'ficticia@example.test' });
      throw new Error(`Ruta inesperada ${path}`);
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function mount() {
  const hook = renderHook(() => useAccess(), { wrapper });
  await waitFor(() => expect(hook.result.current.session.kind).toBe('account'));
  return hook;
}

it('consulta con CSRF sin ocupar busy ni impedir una escritura', async () => {
  const { result } = await mount();
  const gate = deferred<number>();
  const query = result.current.privateQuery((csrf) => {
    expect(csrf).toBe('token-1');
    return gate.promise;
  });
  expect(result.current.busy).toBe(false);
  await act(async () => {
    await result.current.privateWrite(async () => 42);
  });
  await act(async () => gate.resolve(7));
  expect((await query).current).toBe(false);
  expect(result.current.busy).toBe(false);
});

it('rechaza consultas sin sesión comprobada o durante escritura', async () => {
  const hook = renderHook(() => useAccess(), { wrapper });
  const work = vi.fn(async () => 1);
  await expect(hook.result.current.privateQuery(work)).rejects.toMatchObject({
    code: 'busy',
  });
  await waitFor(() => expect(hook.result.current.session.kind).toBe('account'));
  const gate = deferred<number>();
  let write!: Promise<unknown>;
  act(() => {
    write = hook.result.current.privateWrite(() => gate.promise);
  });
  await expect(hook.result.current.privateQuery(work)).rejects.toMatchObject({
    code: 'busy',
  });
  expect(work).not.toHaveBeenCalled();
  await act(async () => {
    gate.resolve(1);
    await write;
  });
});

it.each(['csrf_failed', 'session_required'])(
  'ignora error %s tardío después de navegar',
  async (code) => {
    const { result } = await mount();
    const gate = deferred<number>();
    const query = result.current.privateQuery(() => gate.promise);
    fireEvent.click(screen.getByRole('button', { name: 'Navegar prueba' }));
    await waitFor(() => expect(csrfCalls).toBe(2));
    await waitFor(() => expect(result.current.session.kind).toBe('account'));
    const before = [csrfCalls, sessionCalls];
    await act(async () =>
      gate.reject(new AccessError('Rechazo ficticio', code)),
    );
    expect(await query).toEqual({ current: false });
    expect([csrfCalls, sessionCalls]).toEqual(before);
  },
);

it('un criterio abandonado no renueva CSRF ni altera la sesión', async () => {
  const { result } = await mount();
  const gate = deferred<number>();
  let current = true;
  const query = result.current.privateQuery(
    () => gate.promise,
    () => current,
  );
  current = false;
  gate.reject(new AccessError('CSRF ficticio', 'csrf_failed'));
  expect(await query).toEqual({ current: false });
  expect(csrfCalls).toBe(1);
});

it('renueva CSRF vigente sin reenviar y exige reintento explícito', async () => {
  const { result } = await mount();
  const work = vi.fn(async () => {
    throw new AccessError('CSRF ficticio', 'csrf_failed');
  });
  await expect(result.current.privateQuery(work)).rejects.toMatchObject({
    code: 'csrf_failed',
  });
  expect(work).toHaveBeenCalledTimes(1);
  expect(csrfCalls).toBe(2);
  expect(await result.current.privateQuery(async (token) => token)).toEqual({
    value: 'token-2',
    current: true,
  });
});

it.each(['navegación', 'escritura'])(
  'una renovación CSRF no cambia el token tras %s posterior',
  async (kind) => {
    const { result } = await mount();
    const renewal = deferred<Response>();
    csrfGate = renewal;
    const query = result.current.privateQuery(async () => {
      throw new AccessError('CSRF ficticio', 'csrf_failed');
    });
    await waitFor(() => expect(csrfCalls).toBe(2));
    if (kind === 'navegación') {
      fireEvent.click(screen.getByRole('button', { name: 'Navegar prueba' }));
      await waitFor(() => expect(csrfCalls).toBe(3));
      await waitFor(() => expect(result.current.session.kind).toBe('account'));
    } else {
      await act(async () => {
        await result.current.privateWrite(async () => 1);
      });
    }
    await act(async () =>
      renewal.resolve(json({ csrf_token: 'token-antiguo' })),
    );
    expect(await query).toEqual({ current: false });
    expect(
      await result.current.privateQuery(async (token) => token),
    ).toMatchObject({ value: kind === 'navegación' ? 'token-3' : 'token-1' });
  },
);

it('recomprueba sesión solo ante rechazo vigente y retira cuenta cerrada', async () => {
  const { result } = await mount();
  authenticated = false;
  await act(async () => {
    await expect(
      result.current.privateQuery(async () => {
        throw new AccessError('Sesión cerrada', 'session_required');
      }),
    ).rejects.toMatchObject({ code: 'session_required' });
  });
  expect(result.current.session.kind).toBe('guest');
});

it('una función capturada antes de revalidar no inicia consultas con la sesión anterior', async () => {
  const { result } = await mount();
  const stale = result.current.privateQuery;
  act(() => {
    result.current.retry();
  });
  await waitFor(() => expect(csrfCalls).toBe(2));
  await waitFor(() => expect(result.current.session.kind).toBe('account'));
  const work = vi.fn(async () => 1);
  await expect(stale(work)).rejects.toMatchObject({ code: 'busy' });
  expect(work).not.toHaveBeenCalled();
});

it('ocultar la página invalida una lectura aunque termine después de recuperar sesión', async () => {
  const { result } = await mount();
  const gate = deferred<number>();
  const query = result.current.privateQuery(() => gate.promise);
  act(() => {
    window.dispatchEvent(new Event('pagehide'));
  });
  act(() => {
    window.dispatchEvent(new Event('pageshow'));
  });
  await waitFor(() => expect(result.current.session.kind).toBe('account'));
  gate.resolve(1);
  expect((await query).current).toBe(false);
});
