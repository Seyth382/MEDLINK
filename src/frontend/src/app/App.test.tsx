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
import { App } from './App';
import { profileFixture } from '@/test/profileFixture';

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Ubicación de prueba">
        {location.pathname}
        {location.search}
        {location.hash}
      </output>
      <button onClick={() => void navigate(-1)}>Atrás de prueba</button>
      <button onClick={() => void navigate(1)}>Adelante de prueba</button>
      <button onClick={() => void navigate('/desconocida')}>
        Salir de prueba
      </button>
    </>
  );
}
function mount(path = '/ingresar', entries = [path]) {
  return render(
    <MemoryRouter
      initialEntries={entries}
      initialIndex={entries.length - 1}
      useTransitions={false}
    >
      <App />
      <LocationProbe />
    </MemoryRouter>,
  );
}
async function follow(name: string) {
  fireEvent.click(screen.getByRole('link', { name }));
  await screen.findByRole('button', {
    name: name === 'Crear una cuenta' ? 'Crear tu cuenta' : 'Iniciar sesión',
  });
}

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
      if (url === '/api/profile/') return json(profileFixture());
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
  mount();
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
  await follow('Crear una cuenta');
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
  await follow('Crear una cuenta');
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
  await follow('Ya tengo cuenta. Iniciar sesión');
  expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toHaveFocus();
  await follow('Crear una cuenta');
  expect(screen.getByLabelText('Contraseña', { exact: true })).toHaveValue('');
  expect(screen.getByLabelText('Confirmar contraseña')).toHaveValue('');
  expect(
    screen.queryByText('Las contraseñas no coinciden.'),
  ).not.toBeInTheDocument();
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
  mount();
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
  await follow('Crear una cuenta');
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
  mount();
  await screen.findByText('persona@example.test');
  authenticated = false;
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  await screen.findByRole('button', { name: 'Iniciar sesión' });
});

it('una caída al arrancar se distingue de una sesión visitante', async () => {
  failRead = true;
  mount();
  await screen.findByRole('button', { name: 'Comprobar de nuevo' });
  expect(
    screen.queryByRole('button', { name: 'Iniciar sesión' }),
  ).not.toBeInTheDocument();
});

it.each([
  '/ingresar',
  '/ingresar/',
  '/INGRESAR',
  '/registro',
  '/registro/',
  '/REGISTRO',
])(
  'conserva la presentación pública entre comprobación, error y recuperación en %s',
  async (path) => {
    const register = path.toLowerCase().startsWith('/registro');
    const title = register ? 'Crear tu cuenta' : 'Iniciar sesión';
    failRead = true;
    mount(path);
    const introduction = screen.getByRole('heading', {
      name: 'Tu historia de salud, contigo',
      level: 1,
    });
    expect(screen.getByText('Comprobando sesión…')).toHaveAttribute(
      'role',
      'status',
    );
    expect(screen.getByRole('img', { name: 'MEDLINK' })).toBeInTheDocument();
    await screen.findByRole('button', { name: 'Comprobar de nuevo' });
    expect(screen.getByRole('alert')).toHaveFocus();
    expect(document.title).toBe('Comprobar sesión | MEDLINK');
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
    failRead = false;
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar de nuevo' }));
    await screen.findByRole('button', { name: title });
    expect(screen.getByRole('heading', { level: 1 })).toBe(introduction);
    expect(screen.getByRole('heading', { name: title })).toHaveFocus();
    expect(document.title).toBe(`${title} | MEDLINK`);
    expect(calls).toEqual(['GET csrf', 'GET csrf', 'GET session']);
    await follow(
      register ? 'Ya tengo cuenta. Iniciar sesión' : 'Crear una cuenta',
    );
    expect(screen.getByRole('heading', { level: 1 })).toBe(introduction);
  },
);

it.each(['login', 'register'] as const)(
  'mantiene campos, errores asociados y reenvío explícito en %s',
  async (mode) => {
    const register = mode === 'register';
    const title = register ? 'Crear tu cuenta' : 'Iniciar sesión';
    const original = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (String(input).endsWith(`/${mode}/`) && init?.method === 'POST')
        return json(
          {
            code: 'validation_error',
            message: 'Revisa los campos indicados.',
            errors: { email: ['Introduce un correo válido.'] },
          },
          400,
        );
      return original(input, init);
    });
    mount(register ? '/registro' : '/ingresar');
    await screen.findByRole('button', { name: title });
    const email = screen.getByLabelText('Correo electrónico');
    const password = screen.getByLabelText('Contraseña', { exact: true });
    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(password).toHaveAttribute(
      'autocomplete',
      register ? 'new-password' : 'current-password',
    );
    expect(password).toHaveAttribute('type', 'password');
    if (register) {
      const confirmation = screen.getByLabelText('Confirmar contraseña');
      expect(confirmation).toHaveAttribute('autocomplete', 'new-password');
      expect(password).toHaveAccessibleDescription(/Entre 12 y 128 caracteres/);
    }
    fill(register);
    fireEvent.click(screen.getByRole('button', { name: title }));
    const error = await screen.findByRole('alert');
    expect(error).toHaveFocus();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Introduce un correo válido.');
    expect(screen.getByRole('button', { name: title })).toBeEnabled();
    expect(
      screen.getByRole('link', {
        name: register ? 'Ya tengo cuenta. Iniciar sesión' : 'Crear una cuenta',
      }),
    ).toBeInTheDocument();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(
          ([url, init]) =>
            String(url).endsWith(`/${mode}/`) && init?.method === 'POST',
        ),
    ).toHaveLength(1);
  },
);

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
  mount();
  await waitFor(() => expect(release).toBeDefined());
  authenticated = false;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  await act(async () => {
    release?.(json({ id: 99, email: 'obsoleta@example.test' }));
  });
  expect(screen.queryByText('obsoleta@example.test')).not.toBeInTheDocument();
});

it.each(['/ingresar', '/inicio'])(
  'resuelve entrada directa visitante %s al ingreso',
  async (path) => {
    mount(path);
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
      /^\/ingresar$/,
    );
    expect(document.title).toBe('Iniciar sesión | MEDLINK');
  },
);

it.each(['/ingresar', '/registro', '/inicio'])(
  'resuelve entrada directa autenticada %s al inicio',
  async (path) => {
    authenticated = true;
    mount(path);
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
    await screen.findByText('persona@example.test');
    expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
      /^\/inicio$/,
    );
    expect(document.title).toBe('Inicio | MEDLINK');
    expect(screen.getByRole('heading', { name: /^¡Hola/ })).toHaveFocus();
  },
);

it('muestra página desconocida sin identidad y vuelve por la entrada general', async () => {
  authenticated = true;
  mount('/desconocida');
  const title = await screen.findByRole('heading', {
    name: 'Página no encontrada',
  });
  expect(title).toHaveFocus();
  expect(document.title).toBe('Página no encontrada | MEDLINK');
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const heading = screen.getByRole('heading', { name: 'MEDLINK', level: 1 });
  expect(heading).toHaveFocus();
  expect(document.title).toBe('Historial médico personal | MEDLINK');
  await waitFor(() => expect(calls).toContain('GET me'));
  expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe('/');
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
});

it('Atrás y Adelante limpian contraseñas y errores sin reenviar ni guardar datos en URL', async () => {
  mount('/ingresar?next=https://example.test');
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  fill();
  await follow('Crear una cuenta');
  fill(true);
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
    target: { value: 'distinta' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: 'Adelante de prueba' }));
  await screen.findByRole('button', { name: 'Crear tu cuenta' });
  expect(screen.getByLabelText('Contraseña', { exact: true })).toHaveValue('');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
  await follow('Ya tengo cuenta. Iniciar sesión');
  fill();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await screen.findByText('persona@example.test');
  expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
    /^\/inicio$/,
  );
});

it('el registro abandonado mantiene el bloqueo y descarta avisos tardíos al volver con Atrás', async () => {
  mount('/registro', ['/ingresar', '/registro']);
  await screen.findByRole('button', { name: 'Crear tu cuenta' });
  fill(true);
  holdMutation = true;
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  const reads = calls.filter((call) => call.startsWith('GET')).length;
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
    /^\/ingresar$/,
  );
  await screen.findByText('Comprobando sesión…');
  expect(
    screen.queryByRole('button', { name: 'Iniciar sesión' }),
  ).not.toBeInTheDocument();
  expect(calls.filter((call) => call.startsWith('GET'))).toHaveLength(reads);
  await act(async () => {
    finishMutation?.();
  });
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(
    screen.queryByText('Cuenta creada. Ya puedes iniciar sesión.'),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([
    'POST register',
  ]);
});

it.each(['ok', 'lost', 'csrf', 'quota'] as const)(
  'no redirige el ingreso abandonado ante respuesta %s',
  async (outcome) => {
    mount('/ingresar', ['/desconocida', '/ingresar']);
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    fill();
    holdMutation = true;
    mutation = outcome;
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
    await screen.findByRole('heading', { name: 'Página no encontrada' });
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent(window, new Event('focus'));
    await act(async () => {
      finishMutation?.();
    });
    await screen.findByRole('link', { name: 'Volver al inicio' });
    expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
      /^\/desconocida$/,
    );
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(calls.filter((call) => call.startsWith('POST'))).toEqual([
      'POST login',
    ]);
  },
);

it('el cierre abandonado no muestra datos ni su aviso sobre la nueva pantalla', async () => {
  authenticated = true;
  mount('/inicio', ['/desconocida', '/inicio']);
  await screen.findByText('persona@example.test');
  holdMutation = true;
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  await act(async () => {
    finishMutation?.();
  });
  await screen.findByRole('link', { name: 'Volver al inicio' });
  expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
    /^\/desconocida$/,
  );
  expect(screen.queryByText('Sesión cerrada.')).not.toBeInTheDocument();
  expect(calls.filter((call) => call === 'POST logout')).toHaveLength(1);
});

it('no habilita otro envío mientras reconcilia una escritura abandonada', async () => {
  mount('/registro', ['/ingresar', '/registro']);
  await screen.findByRole('button', { name: 'Crear tu cuenta' });
  fill(true);
  holdMutation = true;
  fireEvent.click(screen.getByRole('button', { name: 'Crear tu cuenta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/session/'))
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    return original(input, init);
  });
  await act(async () => {
    finishMutation?.();
  });
  await waitFor(() => expect(release).toBeDefined());
  expect(
    screen.queryByRole('button', { name: 'Iniciar sesión' }),
  ).not.toBeInTheDocument();
  await act(async () => {
    release?.(json({ authenticated: false }));
  });
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([
    'POST register',
  ]);
});

it('retira identidad síncronamente en pagehide y revalida sesión al regresar', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  act(() => {
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', { persisted: true }),
    );
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
    expect(screen.getByText('Comprobando sesión…')).toBeInTheDocument();
  });
  authenticated = false;
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
    /^\/ingresar$/,
  );
});

it('pagehide descarta los campos sensibles y los errores del formulario', async () => {
  mount('/registro');
  await screen.findByRole('button', { name: 'Crear tu cuenta' });
  fill(true);
  act(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    expect(
      screen.queryByLabelText('Contraseña', { exact: true }),
    ).not.toBeInTheDocument();
  });
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  await screen.findByRole('button', { name: 'Crear tu cuenta' });
  expect(screen.getByLabelText('Contraseña', { exact: true })).toHaveValue('');
  expect(screen.getByLabelText('Confirmar contraseña')).toHaveValue('');
});

it('ocultar retira identidad antes de pintar y recuperar deduplica foco/visibilidad/pageshow', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('hidden');
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  });
  authenticated = false;
  const reads = calls.filter((call) => call === 'GET csrf').length;
  visibility.mockReturnValue('visible');
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true }),
    );
  });
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  // Una comprobación al recuperar y otra al resolver la redirección a ingreso.
  expect(calls.filter((call) => call === 'GET csrf')).toHaveLength(reads + 2);
  visibility.mockRestore();
});

it('un cambio de cuenta al recuperar nunca muestra la identidad anterior durante la consulta', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/me/'))
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    return original(input, init);
  });
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  await waitFor(() => expect(release).toBeDefined());
  await act(async () => {
    release?.(json({ id: 2, email: 'otra@example.test' }));
  });
  await screen.findByText('otra@example.test');
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
});

it('una consulta de ruta anterior no puede habilitar identidad tras navegar', async () => {
  authenticated = true;
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/me/'))
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    return original(input, init);
  });
  mount('/inicio');
  await waitFor(() => expect(release).toBeDefined());
  const obsolete = release;
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  await screen.findByRole('heading', { name: 'Página no encontrada' });
  await act(async () => {
    obsolete?.(json({ id: 3, email: 'anterior@example.test' }));
  });
  expect(screen.queryByText('anterior@example.test')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Ubicación de prueba')).toHaveTextContent(
    /^\/desconocida$/,
  );
});

it('una recuperación obsoleta pendiente no bloquea el foco de la ruta nueva', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  let held = false;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (!held && String(input).endsWith('/me/')) {
      held = true;
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    }
    return original(input, init);
  });
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(release).toBeDefined());
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  await screen.findByRole('heading', { name: 'Página no encontrada' });
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  fireEvent.click(screen.getByRole('link', { name: 'Ya tengo cuenta' }));
  await screen.findByText('persona@example.test');
  authenticated = false;
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  await act(async () => {
    release?.(json({ id: 1, email: 'persona@example.test' }));
  });
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
});

it('terminar una recuperación antigua no desbloquea ni reemplaza la recuperación vigente', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  const original = vi.mocked(fetch).getMockImplementation()!;
  let holdNext = true;
  const releases: Array<(response: Response) => void> = [];
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (holdNext && String(input).endsWith('/me/')) {
      holdNext = false;
      return new Promise<Response>((resolve) => {
        releases.push(resolve);
      });
    }
    return original(input, init);
  });
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(releases).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  await screen.findByRole('heading', { name: 'Página no encontrada' });
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  fireEvent.click(screen.getByRole('link', { name: 'Ya tengo cuenta' }));
  await screen.findByText('persona@example.test');
  holdNext = true;
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(releases).toHaveLength(2));
  const reads = calls.filter((call) => call === 'GET csrf').length;
  await act(async () => {
    releases[0](json({ id: 1, email: 'obsoleta@example.test' }));
  });
  act(() => {
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true }),
    );
  });
  expect(calls.filter((call) => call === 'GET csrf')).toHaveLength(reads);
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  expect(screen.queryByText('obsoleta@example.test')).not.toBeInTheDocument();
  authenticated = false;
  await act(async () => {
    releases[1](
      json({ code: 'session_required', message: 'Sesión vencida.' }, 401),
    );
  });
  await screen.findByRole('button', { name: 'Iniciar sesión' });
});

it('una recuperación obsoleta no consulta sesión ni interfiere durante una escritura nueva', async () => {
  authenticated = true;
  mount('/inicio');
  await screen.findByText('persona@example.test');
  const original = vi.mocked(fetch).getMockImplementation()!;
  let release: ((response: Response) => void) | undefined;
  let held = false;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (!held && String(input).endsWith('/me/')) {
      held = true;
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    }
    return original(input, init);
  });
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(release).toBeDefined());
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  await screen.findByRole('heading', { name: 'Página no encontrada' });
  authenticated = false;
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  fireEvent.click(screen.getByRole('link', { name: 'Ya tengo cuenta' }));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  fill();
  holdMutation = true;
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  const reads = calls.filter((call) => call.startsWith('GET')).length;
  await act(async () => {
    release?.(json({ id: 1, email: 'obsoleta@example.test' }));
  });
  expect(calls.filter((call) => call.startsWith('GET'))).toHaveLength(reads);
  expect(screen.getByRole('button', { name: 'Procesando…' })).toBeDisabled();
  expect(screen.queryByText('obsoleta@example.test')).not.toBeInTheDocument();
  await act(async () => {
    finishMutation?.();
  });
  await screen.findByText('persona@example.test');
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([
    'POST login',
  ]);
});

it.each(['visitante', 'error', 'cuenta'] as const)(
  'mantiene la landing durante y después de comprobar %s',
  async (session) => {
    authenticated = session === 'cuenta';
    failRead = session === 'error';
    const original = vi.mocked(fetch).getMockImplementation()!;
    let resumeRead: (() => void) | undefined;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (String(input).endsWith('/csrf/') && !resumeRead)
        await new Promise<void>((resolve) => {
          resumeRead = resolve;
        });
      return original(input, init);
    });

    mount('/');
    const heading = screen.getByRole('heading', { name: 'MEDLINK', level: 1 });
    const carousel = screen.getByRole('region', {
      name: '¿Qué puedes hacer con MEDLINK?',
    });
    const next = within(carousel).getByRole('button', { name: 'Siguiente' });
    act(() => next.focus());
    fireEvent.click(next);
    fireEvent.click(next);
    await waitFor(() => expect(resumeRead).toBeDefined());
    await act(async () => resumeRead?.());

    const expected = ['/api/auth/csrf/'];
    if (session !== 'error') expected.push('/api/auth/session/');
    if (session === 'cuenta') expected.push('/api/auth/me/');
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual(expected);
    expect(screen.getByRole('heading', { name: 'MEDLINK', level: 1 })).toBe(
      heading,
    );
    expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe('/');
    expect(next).toHaveFocus();
    expect(within(carousel).getByRole('status')).toHaveTextContent(
      '3 de 4. Resumen de salud',
    );
    expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  },
);

it.each([
  ['Registrarse', 0, '/registro', 'Crear tu cuenta'],
  ['Crear mi cuenta y comenzar', 0, '/registro', 'Crear tu cuenta'],
  ['Registrarse', 1, '/registro', 'Crear tu cuenta'],
  ['Ya tengo cuenta', 0, '/ingresar', 'Iniciar sesión'],
  ['Iniciar sesión', 0, '/ingresar', 'Iniciar sesión'],
] as const)(
  'abre el formulario desde %s (%i)',
  async (name, index, path, title) => {
    mount('/');
    const link = screen.getAllByRole('link', { name })[index];
    expect(link).toHaveAttribute('href', path);
    fireEvent.click(link);
    await screen.findByRole('button', { name: title });
    expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe(path);
  },
);

it.each(['Ya tengo cuenta', 'Registrarse'])(
  'abre Inicio con sesión activa al elegir %s en la landing',
  async (name) => {
    authenticated = true;
    mount('/');
    await waitFor(() => expect(calls).toContain('GET me'));
    expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe('/');
    fireEvent.click(screen.getAllByRole('link', { name })[0]);
    await screen.findByText('persona@example.test');
    expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe(
      '/inicio',
    );
  },
);

it('enfoca el encabezado del fragmento al abrirlo o seguir un enlace de sección', async () => {
  mount('/#funcionalidades');
  const features = screen.getByRole('heading', {
    name: '¿Qué puedes hacer con MEDLINK?',
  });
  expect(features).toHaveFocus();
  fireEvent.click(screen.getByRole('link', { name: '¿Cómo funciona?' }));
  expect(
    screen.getByRole('heading', {
      name: 'Empieza con tu primer documento',
    }),
  ).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  expect(features).toHaveFocus();
  await act(async () => {});
});

it('mantiene la portada al volver durante un ingreso con respuesta pendiente', async () => {
  mount('/');
  fireEvent.click(screen.getByRole('link', { name: 'Ya tengo cuenta' }));
  const submit = await screen.findByRole('button', { name: 'Iniciar sesión' });
  fill();
  holdMutation = true;
  fireEvent.click(submit);
  await waitFor(() => expect(finishMutation).not.toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  const heading = screen.getByRole('heading', { name: 'MEDLINK', level: 1 });
  await act(async () => finishMutation?.());
  await waitFor(() => expect(calls).toContain('GET me'));

  expect(screen.getByLabelText('Ubicación de prueba').textContent).toBe('/');
  expect(heading).toHaveFocus();
  expect(screen.queryByText('persona@example.test')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(calls.filter((call) => call.startsWith('POST'))).toEqual([
    'POST login',
  ]);
});
