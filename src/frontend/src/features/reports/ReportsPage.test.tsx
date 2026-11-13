import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import {
  parseReport,
  parseReportOperation,
  type ReportDetail,
  type ReportOperation,
} from './api';

const reportId = '11111111-1111-4111-8111-111111111111';
const accessId = '22222222-2222-4222-8222-222222222222';
const documentId = '33333333-3333-4333-8333-333333333333';
const owner = {
  username: 'titular',
  display_name: 'Titular Ficticio',
  profession: '',
};
const author = {
  username: 'autor',
  display_name: 'Autor Ficticio',
  profession: 'Profesión declarada',
};
const now = '2026-11-12T12:00:00Z';
let report: ReportDetail;
let operation: ReportOperation | null;
let posts: { url: string; body: Record<string, unknown> }[];
let mode: 'ok' | 'lost' | 'conflict' | 'absent' | 'fail-read';
let account: number | null;
let hold: Promise<void> | null;
let enabled: boolean;
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
function summary() {
  const { content, ...rest } = report;
  void content;
  return rest;
}
function mount(path = '/informes/propios') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
function Probe() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <>
      <output aria-label="Ruta de informes">
        {location.pathname}
        {location.search}
      </output>
      <button onClick={() => void navigate('/informes/recibidos')}>
        Cambiar contexto de prueba
      </button>
      <button onClick={() => void navigate('/informes/propios?page=2')}>
        Cambiar página de prueba
      </button>
    </>
  );
}
beforeEach(() => {
  report = {
    id: reportId,
    document_id: documentId,
    access_id: accessId,
    correction_of_id: null,
    document_title: 'Documento ficticio',
    title: 'Informe ficticio',
    content: 'Texto ficticio.\n\nSegundo párrafo.',
    report_date: null,
    state: 'draft',
    version: 1,
    owner_reference: owner,
    author_reference: author,
    contribution_granted_at: now,
    created_at: now,
    updated_at: now,
    submitted_at: null,
    decided_at: null,
    decision_actor: null,
  };
  posts = [];
  operation = null;
  mode = 'ok';
  account = 1;
  hold = null;
  enabled = true;
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (url === '/api/auth/session/')
        return json({ authenticated: account !== null });
      if (url === '/api/auth/me/')
        return json({ id: account, email: 'ficticio@example.test' });
      if (url === '/api/profile/') return json(profileFixture());
      if (url === `/api/sharing/received/${accessId}/`)
        return json({
          id: accessId,
          contribution_enabled: enabled,
          document: {
            id: documentId,
            title: 'Documento ficticio',
            category: 'otro',
            document_date: null,
            original_name: 'ficticio.pdf',
            format: 'PDF',
            size: 3,
            uploaded_at: now,
          },
          owner_reference: owner,
          granted_at: now,
        });
      if (url.startsWith('/api/reports/operations/'))
        return operation
          ? json(operation)
          : json({ code: 'not_found', message: 'Informe no disponible.' }, 404);
      if (url.startsWith('/api/reports/')) {
        if (init.method === 'POST') {
          const body = JSON.parse(String(init.body)) as Record<string, unknown>;
          posts.push({ url, body });
          if (mode === 'conflict')
            return json(
              { code: 'report_conflict', message: 'El informe cambió.' },
              409,
            );
          if (mode === 'absent')
            throw new TypeError('respuesta perdida sin persistir');
          const creating = url === '/api/reports/own/';
          const action = creating
            ? String(body.action)
            : url.split('/').at(-2)!;
          report = { ...report, version: Number(body.version) + 1 };
          if (action === 'save' || action === 'submit')
            report = {
              ...report,
              title: String(body.title).trim(),
              content: String(body.content).trim(),
              report_date: body.report_date as string | null,
            };
          if (creating)
            report = {
              ...report,
              id: crypto.randomUUID(),
              state: 'draft',
              submitted_at: null,
              decided_at: null,
              decision_actor: null,
              correction_of_id: body.correction_of as string | null,
            };
          if (action === 'submit')
            report = { ...report, state: 'pending', submitted_at: now };
          if (['accept', 'reject', 'withdraw'].includes(action))
            report = {
              ...report,
              state:
                action === 'accept'
                  ? 'accepted'
                  : action === 'reject'
                    ? 'rejected'
                    : 'withdrawn',
              decided_at: now,
              decision_actor: action === 'withdraw' ? 'author' : 'owner',
            };
          operation = {
            operation_id: String(body.operation_id),
            action: (creating
              ? `create_${action}`
              : action) as ReportOperation['action'],
            expected_version: Number(body.version),
            resulting_version: report.version,
            resulting_state: report.state,
            created_at: now,
            report: { ...report },
          };
          if (hold) await hold;
          if (mode === 'lost')
            throw new TypeError('respuesta perdida tras guardar');
          return json(operation);
        }
        const snapshot = structuredClone(report);
        if (hold) await hold;
        if (mode === 'fail-read')
          return json({ code: 'unavailable', message: 'No disponible.' }, 503);
        if (/\/(own|received)\/[\da-f-]+\/$/.test(url)) return json(snapshot);
        if (url.includes('page=2'))
          return json(
            {
              code: 'invalid_page',
              message: 'Esta página de informes no existe.',
            },
            404,
          );
        return json({
          count: url.includes('received') && report.state === 'draft' ? 0 : 1,
          next: null,
          previous: null,
          results:
            url.includes('received') && report.state === 'draft'
              ? []
              : [summary()],
        });
      }
      throw new Error(`Solicitud inesperada ${url}`);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function click(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
}

it('consulta lista sin texto completo ni escrituras y recupera página desaparecida', async () => {
  mount();
  await screen.findByRole('link', { name: 'Informe ficticio' });
  expect(
    screen.queryByText('Segundo párrafo.', { exact: false }),
  ).not.toBeInTheDocument();
  expect(posts).toHaveLength(0);
  await click('Cambiar página de prueba');
  await screen.findByRole('link', { name: 'Volver a la primera página' });
  expect(posts).toHaveLength(0);
});
it('GET de redacción no crea y guardar explícitamente conserva borrador incompleto', async () => {
  mount(`/informes/nuevo?acceso=${accessId}`);
  const title = await screen.findByLabelText('Título');
  expect(posts).toHaveLength(0);
  fireEvent.change(title, { target: { value: 'Borrador nuevo' } });
  await click('Guardar borrador');
  await screen.findByText('Borrador guardado.');
  expect(posts).toHaveLength(1);
  expect(posts[0].body.action).toBe('save');
  expect(posts[0].body.version).toBe(0);
  expect(posts[0].body.content).toBe('');
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});
it('revisa contenido y envía una vez sin permitir edición del pendiente', async () => {
  mount(`/informes/propios/${reportId}`);
  await click('Revisar envío');
  expect(posts).toHaveLength(0);
  expect(
    screen.getByRole('heading', { name: 'Confirmar envío' }).parentElement,
  ).toHaveFocus();
  await click('Confirmar envío');
  await screen.findByText(
    'Informe enviado. Pendiente de decisión del titular.',
  );
  expect(posts).toHaveLength(1);
  expect(posts[0].body.version).toBe(1);
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
  expect(
    await screen.findByRole('button', { name: 'Retirar informe' }),
  ).toBeInTheDocument();
});
it('recupera creación con respuesta perdida sin volver a enviar', async () => {
  mode = 'lost';
  mount(`/informes/nuevo?acceso=${accessId}`);
  fireEvent.change(await screen.findByLabelText('Título'), {
    target: { value: 'Informe nuevo' },
  });
  await click('Guardar borrador');
  await screen.findByRole('button', { name: 'Recuperar estado guardado' });
  expect(
    screen.getByRole('button', { name: 'Guardar borrador' }),
  ).toBeDisabled();
  mode = 'ok';
  await click('Recuperar estado guardado');
  await screen.findByText(
    'Operación registrada. Estado actual recuperado; revisa antes de otro cambio.',
  );
  expect(posts).toHaveLength(1);
  expect(await screen.findByLabelText('Título')).toHaveValue('Informe nuevo');
});
it('un recibo ausente exige consulta antes de una nueva confirmación', async () => {
  mode = 'absent';
  mount(`/informes/propios/${reportId}`);
  await click('Guardar borrador');
  await screen.findByRole('button', { name: 'Recuperar estado guardado' });
  mode = 'ok';
  await click('Recuperar estado guardado');
  await screen.findByText(
    'No se encontró confirmación. Se consultó el estado actual; revisa antes de confirmar una operación nueva.',
  );
  expect(posts).toHaveLength(1);
});
it('el titular acepta el contenido revisado con versión y conserva consulta inmutable', async () => {
  report = { ...report, state: 'pending', submitted_at: now };
  mount(`/informes/recibidos/${reportId}`);
  await click('Aceptar informe');
  expect(posts).toHaveLength(0);
  await click('Confirmar aceptación');
  await screen.findByText('Informe aceptado e incorporado al historial.');
  expect(posts[0].body.version).toBe(1);
  expect(posts[0].url).toContain('/received/');
  expect(
    screen.queryByRole('button', { name: 'Aceptar informe' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
});
it('el titular rechaza explícitamente y el autor retira sin controles de aceptación', async () => {
  report = { ...report, state: 'pending', submitted_at: now };
  mount(`/informes/recibidos/${reportId}`);
  await click('Rechazar informe');
  await click('Confirmar rechazo');
  await screen.findByText('Informe rechazado.');
  expect(posts).toHaveLength(1);
});
it('retira pendiente propio con confirmación y mantiene vínculo de corrección', async () => {
  report = { ...report, state: 'pending', submitted_at: now };
  mount(`/informes/propios/${reportId}`);
  await click('Retirar informe');
  await click('Confirmar retirada');
  await screen.findByText('Informe retirado.');
  expect(
    screen.getByRole('link', { name: 'Preparar corrección vinculada' }),
  ).toHaveAttribute('href', `/informes/nuevo?correccion=${reportId}`);
  expect(
    screen.queryByRole('button', { name: 'Aceptar informe' }),
  ).not.toBeInTheDocument();
});
it('corrección usa otro informe y conserva enlace sin crear al consultar', async () => {
  report = {
    ...report,
    state: 'accepted',
    submitted_at: now,
    decided_at: now,
    decision_actor: 'owner',
  };
  mount(`/informes/nuevo?correccion=${reportId}`);
  await screen.findByLabelText('Título');
  expect(screen.getByRole('textbox', { name: 'Contenido' })).toHaveValue(
    report.content,
  );
  expect(posts).toHaveLength(0);
  await click('Guardar borrador');
  await screen.findByText('Borrador guardado.');
  expect(posts[0].body.correction_of).toBe(reportId);
});
it('no permite redacción nueva sin aporte efectivo', async () => {
  enabled = false;
  mount(`/informes/nuevo?acceso=${accessId}`);
  await screen.findByText('El aporte no está disponible para este documento.');
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
  expect(posts).toHaveLength(0);
});
it('un conflicto bloquea hasta recuperar el texto vigente sin sobrescribirlo', async () => {
  mode = 'conflict';
  mount(`/informes/propios/${reportId}`);
  fireEvent.change(await screen.findByLabelText('Contenido'), {
    target: { value: 'Edición local' },
  });
  await click('Guardar borrador');
  await screen.findByRole('button', { name: 'Recuperar estado guardado' });
  report = { ...report, version: 2, content: 'Edición de otra pestaña' };
  mode = 'ok';
  await click('Recuperar estado guardado');
  await waitFor(() =>
    expect(screen.getByLabelText('Contenido')).toHaveValue(
      'Edición de otra pestaña',
    ),
  );
  expect(posts).toHaveLength(1);
});
it('advierte cambios sin guardar antes de salir mediante enlaces', async () => {
  mount(`/informes/propios/${reportId}`);
  fireEvent.change(await screen.findByLabelText('Contenido'), {
    target: { value: 'Cambios locales' },
  });
  vi.mocked(window.confirm).mockReturnValue(false);
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  expect(window.confirm).toHaveBeenCalled();
  expect(screen.getByLabelText('Contenido')).toHaveValue('Cambios locales');
});
it('descarta una lectura tardía después de cambiar de contexto', async () => {
  let release!: () => void;
  hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  mount(`/informes/propios/${reportId}`);
  await screen.findByText('Consultando informes…');
  await click('Cambiar contexto de prueba');
  await act(async () => {
    hold = null;
    release();
  });
  await screen.findByRole('heading', { name: 'Informes recibidos' });
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
  expect(
    screen.queryByText('Segundo párrafo.', { exact: false }),
  ).not.toBeInTheDocument();
});
it('retira datos al volverse incierta la identidad', async () => {
  mount(`/informes/propios/${reportId}`);
  await screen.findByLabelText('Contenido');
  account = null;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', { name: 'Iniciar sesión' });
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
});
it('rechaza proyecciones inválidas y respuestas de operación ajenas', () => {
  expect(() =>
    parseReport({ ...summary(), content: 'no permitido' }),
  ).toThrow();
  expect(() => parseReport({ ...report, state: 'pending' }, true)).toThrow();
  expect(() =>
    parseReport({ ...report, report_date: '2026-02-30' }, true),
  ).toThrow();
  expect(() =>
    parseReportOperation(
      { operation_id: crypto.randomUUID() },
      crypto.randomUUID(),
    ),
  ).toThrow();
});

it('mantiene el bloqueo si falla recuperar y solo lo levanta tras consultar el resultado', async () => {
  mode = 'lost';
  mount(`/informes/propios/${reportId}`);
  await click('Guardar borrador');
  await screen.findByRole('button', { name: 'Recuperar estado guardado' });
  const original = vi.mocked(fetch).getMockImplementation()!;
  let recoveryFails = true;
  vi.mocked(fetch).mockImplementation(async (url, init) => {
    if (String(url).includes('/reports/operations/') && recoveryFails)
      return json(
        { code: 'unavailable', message: 'Recuperación no disponible.' },
        503,
      );
    return original(url, init);
  });
  await click('Recuperar estado guardado');
  await screen.findByText('Recuperación no disponible.');
  expect(
    screen.getByRole('button', { name: 'Guardar borrador' }),
  ).toBeDisabled();
  recoveryFails = false;
  mode = 'ok';
  await click('Recuperar estado guardado');
  await screen.findByText(
    'Operación registrada. Estado actual recuperado; revisa antes de otro cambio.',
  );
  expect(
    screen.getByRole('button', { name: 'Guardar borrador' }),
  ).toBeEnabled();
  expect(posts).toHaveLength(1);
});

it('bloquea doble envío y descarta una respuesta de escritura tras abandonar el contexto', async () => {
  let release!: () => void;
  mount(`/informes/propios/${reportId}`);
  await screen.findByLabelText('Contenido');
  hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await click('Guardar borrador');
  await waitFor(() => expect(posts).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }));
  expect(posts).toHaveLength(1);
  await click('Cambiar contexto de prueba');
  await act(async () => {
    hold = null;
    release();
  });
  await screen.findByRole('heading', { name: 'Informes recibidos' });
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
  expect(screen.queryByText('Borrador guardado.')).not.toBeInTheDocument();
});

it('pagehide retira la edición y descarta respuestas tardías sin restaurar texto local', async () => {
  mount(`/informes/propios/${reportId}`);
  fireEvent.change(await screen.findByLabelText('Contenido'), {
    target: { value: 'Edición local ficticia' },
  });
  fireEvent(window, new Event('pagehide'));
  expect(screen.queryByLabelText('Contenido')).not.toBeInTheDocument();
  fireEvent(window, new Event('pageshow'));
  await screen.findByLabelText('Contenido');
  expect(screen.getByLabelText('Contenido')).toHaveValue(report.content);
  expect(posts).toHaveLength(0);
});

it.each(['ok', 'lost'] as const)(
  'conserva UUID en la URL tras primera creación o recuperación (%s) y no duplica al recargar',
  async (resultMode) => {
    mode = resultMode;
    const view = mount(`/informes/nuevo?acceso=${accessId}`);
    fireEvent.change(await screen.findByLabelText('Título'), {
      target: { value: 'Borrador conservado' },
    });
    await click('Guardar borrador');
    if (resultMode === 'lost') {
      await screen.findByRole('button', { name: 'Recuperar estado guardado' });
      mode = 'ok';
      await click('Recuperar estado guardado');
    }
    await waitFor(() =>
      expect(screen.getByLabelText('Ruta de informes')).toHaveTextContent(
        `/informes/propios/${report.id}`,
      ),
    );
    const path = screen.getByLabelText('Ruta de informes').textContent!;
    view.unmount();
    mount(path);
    expect(await screen.findByLabelText('Título')).toHaveValue(
      'Borrador conservado',
    );
    expect(posts).toHaveLength(1);
    await click('Guardar borrador');
    await screen.findByText('Borrador guardado.');
    expect(posts).toHaveLength(2);
    expect(posts[1].url).toBe(`/api/reports/own/${report.id}/save/`);
    expect(posts[1].body.version).toBe(1);
  },
);
