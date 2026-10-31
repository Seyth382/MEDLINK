import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './App';

let authenticated = false;
let failRead = false;
let mutation: 'ok' | 'lost' | 'csrf' | 'quota' | 'bad' = 'ok';
const calls: string[] = [];
let finishMutation: (() => void) | null = null;
let holdMutation = false;

function json(value: unknown, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

beforeEach(() => {
  authenticated = false;
  failRead = false;
  mutation = 'ok';
  holdMutation = false;
  finishMutation = null;
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const route = url.split('/').at(-2) ?? '';
      calls.push(`${init.method} ${route}`);
      if (init.method === 'GET') {
        if (failRead) throw new TypeError('sin conexión');
        if (route === 'csrf') return json({ csrf_token: 'ficticio' });
        if (route === 'session') return json({ authenticated });
        return json({ id: 1, email: 'persona@example.test' });
      }
      if (holdMutation)
        await new Promise<void>((resolve) => {
          finishMutation = resolve;
        });
      if (mutation === 'csrf')
        return json({ code: 'csrf_failed', message: 'Preparar CSRF' }, 403);
      if (mutation === 'quota')
        return json(
          { code: 'rate_limited', message: 'Demasiados intentos.' },
          429,
          { 'Retry-After': '30' },
        );
      if (mutation === 'bad') return json({ unexpected: true });
      if (route === 'login') authenticated = true;
      if (route === 'logout') authenticated = false;
      if (mutation === 'lost') throw new TypeError('respuesta perdida');
      return route === 'register'
        ? json({ message: 'Cuenta creada.' }, 201)
        : new Response(null, { status: 204 });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function open() {
  render(<App />);
  await screen.findByRole('button', { name: 'Iniciar sesión' });
}

function fill(register = false) {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: 'persona@example.test' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña', { exact: true }), {
    target: { value: '  árbol ficticio prueba 47  ' },
  });
  if (register)
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: '  árbol ficticio prueba 47  ' },
    });
}

it('comprueba la sesión y permite registro, ingreso y cierre explícitos', async () => {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
  fill(true);
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  await screen.findByText('Cuenta creada. Ya puedes iniciar sesión.');
  expect(calls.filter((c) => c.startsWith('POST'))).toEqual(['POST register']);
  expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  fill();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await screen.findByText('persona@example.test');
  expect(calls).toContain('GET me');
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await screen.findByText('Sesión cerrada.');
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
});

it('asocia errores de confirmación y limpia contraseñas al cambiar de formulario', async () => {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
  fill(true);
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
    target: { value: 'otra contraseña' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  expect(
    await screen.findByText('Las contraseñas no coinciden.'),
  ).toBeInTheDocument();
  expect(screen.getByLabelText('Confirmar contraseña')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(calls.some((c) => c.startsWith('POST'))).toBe(false);
  fireEvent.click(
    screen.getByRole('button', { name: 'Ya tengo cuenta. Iniciar sesión' }),
  );
  expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toHaveFocus();
});

it('evita envíos duplicados y conserva espacios de contraseña', async () => {
  await open();
  fill();
  holdMutation = true;
  const button = screen.getByRole('button', {
    name: 'Iniciar sesión',
  });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(calls.filter((c) => c === 'POST login')).toHaveLength(1);
  expect(button).toBeDisabled();
  const fetchMock = vi.mocked(fetch);
  const init = fetchMock.mock.calls.find(
    ([, value]) => value?.method === 'POST',
  )?.[1];
  expect(JSON.parse(String(init?.body)).password).toBe(
    '  árbol ficticio prueba 47  ',
  );
  await act(async () => {
    finishMutation?.();
  });
  await screen.findByText('persona@example.test');
});

it('renueva CSRF y espera un envío explícito', async () => {
  await open();
  fill();
  mutation = 'csrf';
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await screen.findByText(
    'Protección renovada. Vuelve a enviar el formulario para continuar.',
  );
  expect(calls.filter((c) => c === 'POST login')).toHaveLength(1);
  mutation = 'ok';
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await screen.findByText('persona@example.test');
});

it('recupera ingreso y cierre con respuesta perdida sin reenviar', async () => {
  await open();
  fill();
  mutation = 'lost';
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await screen.findByText('persona@example.test');
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(calls.filter((c) => c.startsWith('POST'))).toEqual([
    'POST login',
    'POST logout',
  ]);
});

it('retira identidad ante incertidumbre y recupera por consulta', async () => {
  authenticated = true;
  render(<App />);
  await screen.findByText('persona@example.test');
  mutation = 'lost';
  failRead = true;
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await screen.findByRole('button', { name: 'Comprobar de nuevo' });
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  failRead = false;
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar de nuevo' }));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(calls.filter((c) => c === 'POST logout')).toHaveLength(1);
});

it('muestra registro incierto y cuota sin éxito ni reintento automático', async () => {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
  fill(true);
  mutation = 'bad';
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  await screen.findByText(/Intenta iniciar sesión antes de volver a registrar/);
  expect(calls.filter((c) => c === 'POST register')).toHaveLength(1);
  mutation = 'quota';
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  await screen.findByText(/30 segundos/);
  expect(
    screen.queryByText('Cuenta creada. Ya puedes iniciar sesión.'),
  ).not.toBeInTheDocument();
});

it('detecta sesión vencida al recuperar foco y elimina identidad anterior', async () => {
  authenticated = true;
  render(<App />);
  await screen.findByText('persona@example.test');
  authenticated = false;
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  await screen.findByRole('button', { name: 'Iniciar sesión' });
});

it('una caída al arrancar se distingue de una sesión visitante', async () => {
  failRead = true;
  render(<App />);
  await screen.findByRole('button', { name: 'Comprobar de nuevo' });
  expect(
    screen.queryByRole('button', { name: 'Iniciar sesión' }),
  ).not.toBeInTheDocument();
});

it('descarta una respuesta de identidad obsoleta', async () => {
  authenticated = true;
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/me/'))
      return await new Promise<Response>((resolve) => {
        release = resolve;
      });
    return original(input, init);
  });
  render(<App />);
  await waitFor(() => expect(release).toBeDefined());
  authenticated = false;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  await act(async () => {
    release?.(json({ id: 99, email: 'obsoleta@example.test' }));
  });
  expect(screen.queryByText('obsoleta@example.test')).not.toBeInTheDocument();
});
