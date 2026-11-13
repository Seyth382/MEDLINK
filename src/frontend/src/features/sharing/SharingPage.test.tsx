import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import {
  parseAccess,
  parseOperation,
  parseReceived,
  parseSelection,
  readAccesses,
  readReceivedDetail,
  downloadReceived,
  type DocumentAccess,
  type Operation,
  type Received,
} from './api';

const documentId = '01234567-89ab-4cde-8fab-0123456789ab';
const accessId = '12345678-9abc-4def-8abc-123456789abc';
const owner = {
  username: 'titular',
  display_name: 'Titular Ficticio',
  profession: '',
};
const recipient = {
  username: 'destino',
  display_name: 'Destino Ficticio',
  profession: 'Profesión ficticia',
};
const doc = {
  id: documentId,
  title: 'Documento ficticio compartido',
  category: 'examen',
  document_date: null,
  original_name: 'ficticio.png',
  format: 'PNG',
  size: 3,
  uploaded_at: '2026-11-12T12:00:00Z',
};
let permission: DocumentAccess;
let received: Received;
let operation: Operation | null;
let commands: { path: string; body: Record<string, unknown> }[];
let reads: string[];
let account: number | null;
let username: string | null;
let mode:
  | 'ok'
  | 'lost'
  | 'lost-absent'
  | 'conflict'
  | 'selection-missing'
  | 'reads-fail'
  | 'missing'
  | 'bad-download';
let gate: Promise<void> | null;
let searchGate: Promise<void> | null;
let downloadGate: Promise<void> | null;
const createUrl = vi.fn(() => 'blob:ficticio');
const revokeUrl = vi.fn();
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
function Probe() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => void navigate('/documentos/recibidos')}>
        Salir de gestión
      </button>
      <button
        onClick={() => void navigate(`/documentos/recibidos/${accessId}`)}
      >
        Abrir recibido
      </button>
    </>
  );
}
function mount(path = `/documentos/${documentId}/compartir`) {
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
async function choose() {
  fireEvent.change(await screen.findByLabelText('Usuario o nombre'), {
    target: { value: '@destino' },
  });
  await click('Buscar destinatario');
  await click('Seleccionar @destino');
  await screen.findByRole('button', { name: 'Conceder acceso' });
}
beforeEach(() => {
  permission = {
    contribution_enabled: false,
    contribution_granted_at: null,
    contribution_revoked_at: null,
    contribution_owner_reference: null,
    contribution_recipient_reference: null,
    id: accessId,
    document_id: documentId,
    state: 'granted',
    version: 1,
    granted_at: '2026-11-12T12:00:00Z',
    revoked_at: null,
    updated_at: '2026-11-12T12:00:00Z',
    owner_reference: owner,
    recipient_reference: recipient,
  };
  received = {
    contribution_enabled: false,
    id: accessId,
    document: doc,
    owner_reference: owner,
    granted_at: permission.granted_at,
  } as Received;
  operation = null;
  commands = [];
  reads = [];
  account = 1;
  username = 'titular';
  mode = 'ok';
  gate = null;
  searchGate = null;
  downloadGate = null;
  createUrl.mockClear();
  revokeUrl.mockClear();
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: createUrl,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeUrl,
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => {
      if (path.includes('/auth/csrf/')) return json({ csrf_token: 'ficticio' });
      if (path.includes('/auth/session/'))
        return json({ authenticated: account !== null });
      if (path.includes('/auth/me/'))
        return account
          ? json({ id: account, email: `cuenta${account}@example.test` })
          : json({ code: 'session_required', message: 'Inicia sesión.' }, 403);
      if (path === '/api/profile/') return json(profileFixture());
      if (path === '/api/profile/username/')
        return json({
          username,
          version: 1,
          operation_id: accessId,
          updated_at: permission.updated_at,
        });
      if (path === `/api/documents/${documentId}/`) return json(doc);
      if (init.method === 'POST') {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>;
        commands.push({ path, body });
        if (path.includes('/profiles/search/')) {
          if (searchGate) await searchGate;
          return json({
            count: 1,
            page: body.page,
            previous_page: null,
            next_page: null,
            results: [recipient],
          });
        }
        if (path.includes('/selection/')) {
          if (mode === 'selection-missing')
            return json(
              { code: 'not_found', message: 'Destinatario no disponible.' },
              404,
            );
          return json({
            document_id: documentId,
            owner_username: 'titular',
            recipient,
            version: permission.version,
            access: permission,
          });
        }
        if (path.includes('/grant/') || path.includes('/revoke/')) {
          if (gate) await gate;
          if (mode === 'conflict') {
            permission.version += 1;
            return json(
              { code: 'sharing_conflict', message: 'El acceso cambió.' },
              409,
            );
          }
          const action = path.includes('/contribution/')
            ? path.includes('/grant/')
              ? 'contribution_grant'
              : 'contribution_revoke'
            : path.includes('/grant/')
              ? 'grant'
              : 'revoke';
          const expected_version = Number(body.version);
          if (mode !== 'lost-absent') {
            permission = {
              ...permission,
              state: action.startsWith('contribution_')
                ? permission.state
                : action === 'grant'
                  ? 'granted'
                  : 'revoked',
              contribution_enabled: action === 'contribution_grant',
              contribution_granted_at:
                action === 'contribution_grant'
                  ? permission.updated_at
                  : permission.contribution_granted_at,
              contribution_owner_reference:
                action === 'contribution_grant'
                  ? owner
                  : permission.contribution_owner_reference,
              contribution_recipient_reference:
                action === 'contribution_grant'
                  ? recipient
                  : permission.contribution_recipient_reference,
              version: expected_version + 1,
              revoked_at: action === 'revoke' ? permission.updated_at : null,
            };
            operation = {
              operation_id: String(body.operation_id),
              action,
              changed: true,
              expected_version,
              resulting_version: expected_version + 1,
              created_at: permission.updated_at,
              access: permission,
            };
          }
          if (mode.startsWith('lost'))
            throw new TypeError('respuesta perdida simulada');
          return json(operation);
        }
      }
      reads.push(path);
      if (mode === 'reads-fail')
        throw new TypeError('lectura fallida simulada');
      if (path.includes('/operations/'))
        return operation
          ? json({ ...operation, access: permission })
          : json(
              { code: 'not_found', message: 'Sin resultado registrado.' },
              404,
            );
      if (path.includes('/accesses/'))
        return json({
          count: 1,
          next: null,
          previous: null,
          results: [permission],
        });
      if (path.endsWith('/download/')) {
        if (downloadGate) await downloadGate;
        return new Response(mode === 'bad-download' ? 'x' : 'abc', {
          headers: { 'Content-Type': 'image/png', 'Content-Length': '3' },
        });
      }
      if (path === `/api/sharing/received/${accessId}/`)
        return mode === 'missing'
          ? json(
              { code: 'not_found', message: 'Documento no disponible.' },
              404,
            )
          : json(received);
      if (path.startsWith('/api/sharing/received/?'))
        return json({
          count: 1,
          next: null,
          previous: null,
          results: [received],
        });
      throw new Error(`Solicitud inesperada ${path}`);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('confirma alcance y destinatario antes de conceder y no escribe al buscar/cancelar', async () => {
  mount();
  await choose();
  expect(
    screen.getAllByText(/no incluye resultados estructurados/i).length,
  ).toBeGreaterThan(0);
  expect(screen.getAllByText(/copias ya descargadas/i).length).toBeGreaterThan(
    0,
  );
  expect(commands.filter((c) => c.path.includes('/grant/'))).toHaveLength(0);
  await click('Cancelar selección');
  expect(
    screen.queryByRole('button', { name: 'Conceder acceso' }),
  ).not.toBeInTheDocument();
  await click('Seleccionar @destino');
  await click('Conceder acceso');
  await screen.findByText('Acceso vigente comprobado.');
  const writes = commands.filter((c) => c.path.includes('/grant/'));
  expect(writes).toHaveLength(1);
  expect(writes[0].body).toMatchObject({
    version: 1,
    owner_username: 'titular',
    recipient_username: 'destino',
  });
  expect(String(writes[0].body.operation_id)).toMatch(/^[\da-f-]{36}$/);
});
it('revoca con confirmación por permiso estable aun sin usuario propio', async () => {
  username = null;
  mount();
  await screen.findByText(/Para conceder un acceso necesitas/);
  expect(
    screen.getByRole('link', { name: 'Elegir mi usuario' }),
  ).toHaveAttribute('href', '/perfil/usuario');
  await click('Revocar acceso a @destino');
  expect(commands).toHaveLength(0);
  await click('Confirmar revocación');
  await screen.findByText('Acceso revocado comprobado.');
  expect(commands[0].path).toBe(`/api/sharing/accesses/${accessId}/revoke/`);
});
it('rechaza selección obsoleta y permite buscar otra sin conceder', async () => {
  mode = 'selection-missing';
  mount();
  fireEvent.change(await screen.findByLabelText('Usuario o nombre'), {
    target: { value: 'destino' },
  });
  await click('Buscar destinatario');
  await click('Seleccionar @destino');
  await screen.findByRole('alert');
  expect(
    screen.queryByRole('button', { name: 'Conceder acceso' }),
  ).not.toBeInTheDocument();
  expect(commands.some((c) => c.path.includes('/grant/'))).toBe(false);
});
it.each(['lost', 'lost-absent', 'conflict'] as const)(
  'recupera %s sin reenviar ni sobrescribir',
  async (failure) => {
    mode = failure;
    mount();
    await choose();
    await click('Conceder acceso');
    await screen.findByRole('button', { name: 'Recuperar estado guardado' });
    const writes = () => commands.filter((c) => c.path.includes('/grant/'));
    expect(writes()).toHaveLength(1);
    mode = 'ok';
    await click('Recuperar estado guardado');
    await screen.findByText(
      failure === 'lost'
        ? /Operación registrada/
        : /No se encontró confirmación/,
    );
    expect(writes()).toHaveLength(1);
    expect(
      screen.queryByRole('button', { name: 'Conceder acceso' }),
    ).not.toBeInTheDocument();
  },
);
it('mantiene bloqueo si recuperar falla y muestra el estado posterior al recuperarlo', async () => {
  mode = 'lost';
  mount();
  await choose();
  await click('Conceder acceso');
  await screen.findByRole('button', { name: 'Recuperar estado guardado' });
  mode = 'reads-fail';
  await click('Recuperar estado guardado');
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Recuperar estado guardado' }),
    ).toBeEnabled(),
  );
  expect(screen.queryByLabelText('Usuario o nombre')).not.toBeInTheDocument();
  mode = 'ok';
  permission = {
    ...permission,
    state: 'revoked',
    version: 3,
    revoked_at: permission.updated_at,
  };
  await click('Recuperar estado guardado');
  await screen.findByText('Estado: Revocado');
});
it('evita doble envío durante un comando pendiente', async () => {
  let release!: () => void;
  gate = new Promise((resolve) => {
    release = resolve;
  });
  mount();
  await choose();
  await click('Conceder acceso');
  fireEvent.click(screen.getByRole('button', { name: 'Conceder acceso' }));
  expect(commands.filter((c) => c.path.includes('/grant/'))).toHaveLength(1);
  await act(async () => release());
  await screen.findByText('Acceso vigente comprobado.');
});
it('recibidos tiene rutas y proyección separadas sin controles del titular', async () => {
  mount('/documentos/recibidos');
  await screen.findByText('1 documentos disponibles');
  expect(reads.some((p) => p.includes('/processing/'))).toBe(false);
  fireEvent.click(
    screen.getByRole('link', { name: 'Abrir documento recibido' }),
  );
  await screen.findByRole('button', { name: 'Descargar original' });
  expect(
    screen.getByText('Identificación usada al conceder el', { exact: false }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('button', {
      name: /Extraer|Confirmar|Conceder|Revocar/,
    }),
  ).not.toBeInTheDocument();
  await click('Descargar original');
  await screen.findByText('Descarga entregada al navegador.');
  expect(createUrl).toHaveBeenCalledOnce();
  expect(revokeUrl).toHaveBeenCalledOnce();
});
it('distingue indisponibilidad de una lista vacía', async () => {
  mode = 'missing';
  mount(`/documentos/recibidos/${accessId}`);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Documento no disponible.',
  );
  expect(screen.queryByText(/Aún no tienes/)).not.toBeInTheDocument();
  mode = 'ok';
  await click('Consultar de nuevo');
  await screen.findByRole('button', { name: 'Descargar original' });
});
it('rechaza descarga truncada sin crear Blob descargable', async () => {
  mode = 'bad-download';
  mount(`/documentos/recibidos/${accessId}`);
  await click('Descargar original');
  await screen.findByRole('alert');
  expect(createUrl).not.toHaveBeenCalled();
});
it('descarta búsquedas tardías al cambiar de ruta', async () => {
  let release!: () => void;
  searchGate = new Promise((resolve) => {
    release = resolve;
  });
  mount();
  fireEvent.change(await screen.findByLabelText('Usuario o nombre'), {
    target: { value: 'destino' },
  });
  await click('Buscar destinatario');
  await click('Salir de gestión');
  await act(async () => release());
  await screen.findByText('1 documentos disponibles');
  expect(
    screen.queryByRole('button', { name: 'Seleccionar @destino' }),
  ).not.toBeInTheDocument();
});
it.each(['route', 'pagehide', 'account'] as const)(
  'descarta descarga tardía al cambiar %s',
  async (change) => {
    let release!: () => void;
    downloadGate = new Promise((resolve) => {
      release = resolve;
    });
    mount(`/documentos/recibidos/${accessId}`);
    await click('Descargar original');
    if (change === 'route') await click('Salir de gestión');
    else if (change === 'pagehide') fireEvent(window, new Event('pagehide'));
    else {
      account = 2;
      fireEvent.focus(window);
    }
    await act(async () => release());
    expect(createUrl).not.toHaveBeenCalled();
  },
);
it('retira identidad y título ante sesión incierta', async () => {
  mount(`/documentos/recibidos/${accessId}`);
  await screen.findByRole('button', { name: 'Descargar original' });
  vi.mocked(fetch).mockRejectedValue(new TypeError('fallo simulado'));
  fireEvent.focus(window);
  await screen.findByRole('button', { name: 'Comprobar de nuevo' });
  expect(screen.queryByText(doc.title)).not.toBeInTheDocument();
});
it.each([
  { version: 0 },
  { state: 'other' },
  { revoked_at: '2026-11-12T12:00:00Z' },
  { document_id: 'no-uuid' },
  { owner_reference: { ...owner, email: 'prohibido@example.test' } },
])('valida el permiso y rechaza respuesta inválida %j', (change) => {
  expect(() => parseAccess({ ...permission, ...change })).toThrow();
});
it('valida contexto de selección, operación y proyección recibida', () => {
  expect(() =>
    parseSelection(
      {
        document_id: documentId,
        owner_username: 'titular',
        recipient,
        version: 0,
        access: permission,
      },
      documentId,
      'destino',
    ),
  ).toThrow();
  expect(() =>
    parseSelection(
      {
        document_id: documentId,
        owner_username: 'titular',
        recipient,
        version: 1,
        access: permission,
      },
      documentId,
      'otra',
    ),
  ).toThrow();
  expect(() => parseReceived({ ...received, recipients: [] })).toThrow();
  expect(() =>
    parseOperation(
      {
        operation_id: accessId,
        action: 'grant',
        changed: true,
        expected_version: 0,
        resulting_version: 8,
        created_at: permission.granted_at,
        access: permission,
      },
      accessId,
    ),
  ).toThrow();
});
it('clientes rechazan recursos de otra respuesta y mantienen entrega privada', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(json({ ...received, id: documentId }));
  await expect(readReceivedDetail(accessId)).rejects.toMatchObject({
    code: 'invalid_response',
  });
  vi.mocked(fetch).mockResolvedValueOnce(
    json({
      count: 1,
      next: null,
      previous: null,
      results: [{ ...permission, document_id: accessId }],
    }),
  );
  await expect(readAccesses(documentId)).rejects.toMatchObject({
    code: 'invalid_response',
  });
  await downloadReceived(received);
  expect(fetch).toHaveBeenLastCalledWith(
    `/api/sharing/received/${accessId}/download/`,
    expect.objectContaining({ cache: 'no-store', credentials: 'same-origin' }),
  );
});

it('recupera la primera página si la última desaparece por revocación', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let withdrawn = false;
  const pages: string[] = [];
  const results = Array.from({ length: 20 }, (_, index) => ({
    ...received,
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  }));
  vi.mocked(fetch).mockImplementation(async (...args) => {
    const [path] = args;
    if (
      typeof path === 'string' &&
      path.startsWith('/api/sharing/received/?')
    ) {
      pages.push(path);
      if (path.endsWith('page=2')) {
        withdrawn = true;
        return json(
          { code: 'not_found', message: 'Documento no disponible.' },
          404,
        );
      }
      return json({
        count: withdrawn ? 20 : 21,
        next: withdrawn ? null : '/api/sharing/received/?page=2',
        previous: null,
        results,
      });
    }
    return original(...args);
  });
  mount('/documentos/recibidos');
  await screen.findByText('21 documentos disponibles');
  await click('Página siguiente');
  await screen.findByRole('alert');
  await click('Consultar de nuevo');
  await screen.findByText('20 documentos disponibles');
  expect(pages.at(-1)).toBe('/api/sharing/received/?page=1');
  expect(
    screen.getByRole('button', { name: 'Página anterior' }),
  ).toBeDisabled();
});

it('habilita aporte por selección vigente y retira solo aporte con confirmación separada', async () => {
  mount();
  await choose();
  await click('Revisar habilitación de aporte');
  expect(
    commands.filter((c) => c.path.includes('/contribution/')),
  ).toHaveLength(0);
  await click('Confirmar habilitación de aporte');
  await screen.findByText('Aporte habilitado comprobado.');
  expect(
    commands.find((c) => c.path.includes('/contribution/grant/'))?.body,
  ).toMatchObject({
    owner_username: 'titular',
    recipient_username: 'destino',
    version: 1,
  });
  await click('Retirar aporte de @destino');
  await click('Confirmar retirada de aporte');
  await screen.findByText('Aporte retirado comprobado.');
  expect(permission.state).toBe('granted');
  expect(permission.contribution_enabled).toBe(false);
});
it('ofrece redactar únicamente cuando el recibido incluye aporte habilitado', async () => {
  received.contribution_enabled = true;
  mount(`/documentos/recibidos/${accessId}`);
  expect(
    await screen.findByRole('link', {
      name: 'Redactar informe sobre este documento',
    }),
  ).toHaveAttribute('href', `/informes/nuevo?acceso=${accessId}`);
});

it.each(['cancelar', 'criterio', 'modo', 'buscar', 'revocar', 'paginar'])(
  'descarta confirmación de aporte al invalidar selección mediante %s',
  async (action) => {
    if (action === 'paginar') {
      const original = vi.mocked(fetch).getMockImplementation()!;
      vi.mocked(fetch).mockImplementation(async (url, init) => {
        if (String(url).includes(`/documents/${documentId}/accesses/`))
          return json({
            count: 21,
            next: String(url).endsWith('page=1')
              ? `/api/sharing/documents/${documentId}/accesses/?page=2`
              : null,
            previous: null,
            results: [permission],
          });
        return original(url, init);
      });
    }
    mount();
    await choose();
    await click('Revisar habilitación de aporte');
    await screen.findByRole('button', {
      name: 'Confirmar habilitación de aporte',
    });
    if (action === 'cancelar') await click('Cancelar selección');
    if (action === 'criterio')
      fireEvent.change(screen.getByLabelText('Usuario o nombre'), {
        target: { value: 'otra' },
      });
    if (action === 'modo')
      fireEvent.change(screen.getByLabelText('Buscar por'), {
        target: { value: 'name' },
      });
    if (action === 'buscar') await click('Buscar destinatario');
    if (action === 'revocar') await click('Revocar acceso a @destino');
    if (action === 'paginar')
      fireEvent.click(
        screen.getAllByRole('button', { name: 'Página siguiente' }).at(-1)!,
      );
    expect(
      screen.queryByRole('button', {
        name: 'Confirmar habilitación de aporte',
      }),
    ).not.toBeInTheDocument();
    expect(
      commands.filter((c) => c.path.includes('/contribution/')),
    ).toHaveLength(0);
  },
);
