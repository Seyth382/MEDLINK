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
import {
  historyPageNumber,
  readHistory,
  type LaboratoryHistoryEntry,
  type HistoryEntry,
} from './api';

const dialogMethods = {
  showModal: Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    'showModal',
  ),
  close: Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close'),
};

function entry(
  index: number,
  mode: LaboratoryHistoryEntry['date_mode'] = 'extracted',
): LaboratoryHistoryEntry {
  return {
    entry_type: 'laboratory',
    entry_id: `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`,
    document_id: `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`,
    title: `Laboratorio ficticio ${index}`,
    emission_date: ['extracted', 'corrected'].includes(mode)
      ? '2026-11-01'
      : null,
    date_mode: mode,
    result_count: 2,
    confirmed_at: '2026-11-11T12:00:00Z',
  };
}
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
let entries: HistoryEntry[];
let account: number;
let authenticated: boolean;
let fail: boolean;
let sessionFail: boolean;
let hold: boolean;
let release: (() => void) | undefined;
const calls: { input: string; init: RequestInit }[] = [];
function envelope(page: number) {
  return {
    count: entries.length,
    next: entries.length > page * 20 ? `/api/history/?page=${page + 1}` : null,
    previous: page > 1 ? `/api/history/?page=${page - 1}` : null,
    results: entries.slice((page - 1) * 20, page * 20),
  };
}
function Probe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Ubicación">
        {location.pathname}
        {location.search}
      </output>
      <button onClick={() => void navigate(-1)}>Atrás de prueba</button>
      <button onClick={() => void navigate(1)}>Adelante de prueba</button>
      <button onClick={() => void navigate('/historial?page=2')}>
        Página dos de prueba
      </button>
    </>
  );
}
function mount(path = '/historial/cronologia') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
beforeEach(() => {
  entries = [entry(1)];
  account = 1;
  authenticated = true;
  fail = false;
  sessionFail = false;
  hold = false;
  release = undefined;
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      calls.push({ input, init });
      if (input === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (input === '/api/auth/session/') {
        if (sessionFail) throw new TypeError('sin conexión');
        return json({ authenticated });
      }
      if (input === '/api/auth/me/')
        return json({ id: account, email: `cuenta${account}@example.test` });
      if (input === '/api/profile/') return json(profileFixture());
      if (input.startsWith('/api/history/')) {
        const page = Number(
          new URL(input, 'http://localhost').searchParams.get('page'),
        );
        const response = envelope(page);
        if (hold)
          await new Promise<void>((r) => {
            release = r;
          });
        if (!authenticated)
          return json(
            { code: 'session_required', message: 'Inicia sesión.' },
            403,
          );
        if (fail)
          return json({ code: 'unavailable', message: 'No disponible.' }, 503);
        if (page > Math.max(1, Math.ceil(entries.length / 20)))
          return json(
            { code: 'invalid_page', message: 'Página inválida.' },
            404,
          );
        return json(response);
      }
      if (/^\/api\/documents\/[^/]+\/$/.test(input)) {
        return json({
          id: input.split('/')[3],
          title: 'Documento ficticio',
          category: 'otro',
          document_date: null,
          original_name: 'ficticio.pdf',
          format: 'PDF',
          size: 3,
          uploaded_at: '2026-11-11T12:00:00Z',
        });
      }
      throw new Error(`Solicitud inesperada: ${input}`);
    }),
  );
});
afterEach(() => {
  for (const [name, descriptor] of Object.entries(dialogMethods)) {
    if (descriptor)
      Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('muestra resumen, cuatro modos y fechas calendario sin desplazamiento', async () => {
  entries = [
    entry(1),
    entry(2, 'corrected'),
    entry(3, 'absent'),
    entry(4, 'unresolved'),
  ];
  mount();
  await screen.findByText('Laboratorio ficticio 4');
  expect(screen.getAllByText('Laboratorio', { exact: true })).toHaveLength(4);
  expect(screen.getAllByText('2 resultados incluidos')).toHaveLength(4);
  expect(
    screen.getByText('Fecha corregida por el titular'),
  ).toBeInTheDocument();
  expect(screen.getByText('Fecha de emisión no indicada')).toBeInTheDocument();
  expect(screen.getByText('Fecha de emisión en conflicto')).toBeInTheDocument();
  expect(screen.getAllByText('1 de noviembre de 2026')).toHaveLength(2);
  expect(screen.getAllByText(/Confirmado el/)).toHaveLength(4);
  expect(screen.getByRole('heading', { name: 'Cronología' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Mis documentos' })).toHaveAttribute(
    'href',
    '/documentos',
  );
  expect(
    calls.every((call) => !call.init.method || call.init.method === 'GET'),
  ).toBe(true);
});

it('pagina por URL sin acumular, recarga directa y Atrás/Adelante', async () => {
  entries = Array.from({ length: 41 }, (_, i) =>
    entry(i + 1, i >= 19 ? 'absent' : 'extracted'),
  );
  const view = mount();
  await screen.findByText('Laboratorio ficticio 1');
  fireEvent.click(screen.getByRole('link', { name: 'Página siguiente' }));
  await screen.findByText('Laboratorio ficticio 21');
  expect(screen.queryByText('Laboratorio ficticio 1')).not.toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(20);
  expect(
    screen.getByRole('heading', { name: 'Sin fecha definida' }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText('Ubicación')).toHaveTextContent(
    '/historial/cronologia?page=2',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  await screen.findByText('Laboratorio ficticio 1');
  fireEvent.click(screen.getByRole('button', { name: 'Adelante de prueba' }));
  await screen.findByText('Laboratorio ficticio 21');
  view.unmount();
  mount('/historial?page=3');
  await screen.findByText('Laboratorio ficticio 41');
  expect(screen.getAllByRole('article')).toHaveLength(1);
});

it('enlaza resultados y documento, y Atrás recupera la página del historial', async () => {
  entries = Array.from({ length: 21 }, (_, i) => entry(i + 1));
  mount('/historial?page=2');
  await screen.findByText('Laboratorio ficticio 21');
  expect(screen.getByRole('link', { name: 'Ver resultados' })).toHaveAttribute(
    'href',
    `/documentos/${entry(21).document_id}/revision`,
  );
  fireEvent.click(screen.getByRole('link', { name: 'Documento de origen' }));
  await screen.findByRole('heading', { name: 'Detalle del documento' });
  fireEvent.click(screen.getByRole('button', { name: 'Atrás de prueba' }));
  await screen.findByText('Laboratorio ficticio 21');
  expect(screen.getByLabelText('Ubicación')).toHaveTextContent(
    '/historial/cronologia?page=2',
  );
});

it('diferencia vacío, página inválida y error recuperable sin escrituras', async () => {
  entries = [];
  const view = mount();
  await screen.findByRole('heading', {
    name: 'Todavía no hay antecedentes confirmados',
  });
  expect(screen.getByRole('link', { name: 'Ir a Documentos' })).toHaveAttribute(
    'href',
    '/documentos',
  );
  view.unmount();
  const invalidView = mount('/historial?page=2');
  await screen.findByRole('alert');
  fireEvent.click(
    screen.getByRole('link', { name: 'Volver a la primera página' }),
  );
  await screen.findByRole('heading', {
    name: 'Todavía no hay antecedentes confirmados',
  });
  invalidView.unmount();
  fail = true;
  mount();
  await screen.findByText(
    'No se pudo consultar el historial. Vuelve a intentar.',
  );
  expect(
    screen.queryByRole('heading', {
      name: 'Todavía no hay antecedentes confirmados',
    }),
  ).not.toBeInTheDocument();
  fail = false;
  entries = [entry(2)];
  fireEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
  await screen.findByText('Laboratorio ficticio 2');
  expect(
    calls.every((call) => !call.init.method || call.init.method === 'GET'),
  ).toBe(true);
});

it.each(['0', '-1', 'last', '', '1.5', '1&page=2'])(
  'rechaza page=%s sin consultar un historial ilimitado',
  async (value) => {
    mount(`/historial?page=${value}`);
    await screen.findByRole('link', { name: 'Volver a la primera página' });
    expect(calls.some((call) => call.input.startsWith('/api/history/'))).toBe(
      false,
    );
  },
);

it('descarta respuesta tardía de otra página incluso si fetch ignora el aborto', async () => {
  entries = Array.from({ length: 21 }, (_, i) => entry(i + 1));
  hold = true;
  mount();
  await waitFor(() => expect(release).toBeTypeOf('function'));
  const finish = release;
  hold = false;
  fireEvent.click(screen.getByRole('button', { name: 'Página dos de prueba' }));
  await screen.findByText('Laboratorio ficticio 21');
  await act(async () => {
    finish?.();
  });
  expect(screen.queryByText('Laboratorio ficticio 1')).not.toBeInTheDocument();
  expect(
    calls.find((call) => call.input === '/api/history/?page=1')?.init.signal
      ?.aborted,
  ).toBe(true);
});

it('retira datos con sesión incierta y no repuebla la cuenta nueva', async () => {
  mount();
  await screen.findByText('Laboratorio ficticio 1');
  sessionFail = true;
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText('Laboratorio ficticio 1')).not.toBeInTheDocument();
  await screen.findByRole('button', { name: 'Comprobar de nuevo' });
  sessionFail = false;
  hold = true;
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar de nuevo' }));
  await waitFor(() => expect(release).toBeTypeOf('function'));
  const finish = release;
  hold = false;
  account = 2;
  entries = [entry(2)];
  fireEvent(window, new Event('focus'));
  await screen.findByText('Laboratorio ficticio 2');
  await act(async () => {
    finish?.();
  });
  expect(screen.queryByText('Laboratorio ficticio 1')).not.toBeInTheDocument();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});

it('retira el historial al perder sesión y aplica el acceso vigente', async () => {
  mount();
  await screen.findByText('Laboratorio ficticio 1');
  authenticated = false;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(screen.queryByText('Laboratorio ficticio 1')).not.toBeInTheDocument();
});

it('habilita el acceso Historial médico del dashboard', async () => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    },
  });
  mount('/inicio');
  fireEvent.click(await screen.findByRole('button', { name: 'Menú' }));
  const link = await screen.findByRole('link', { name: 'Historial médico' });
  expect(link).toHaveAttribute('href', '/historial');
  expect(within(link).queryByText('Próximamente')).not.toBeInTheDocument();
  fireEvent.click(link);
  await screen.findByRole('heading', { name: 'Mi historial' });
});

it('valida enlaces y proyección antes de consumirlos', async () => {
  expect(historyPageNumber('')).toBe(1);
  expect(historyPageNumber('?page=9007199254740992')).toBe(null);
  const good = { count: 1, next: null, previous: null, results: [entry(1)] };
  const invalid = [
    { ...good, count: -1 },
    { ...good, count: 2 },
    { ...good, next: 'https://ajeno.example/api/history/?page=2' },
    { ...good, results: [{ ...entry(1), emission_date: '2026-02-30' }] },
    {
      ...good,
      results: [{ ...entry(1, 'absent'), emission_date: '2026-01-01' }],
    },
    { ...good, results: [{ ...entry(1), result_count: 0 }] },
    { ...good, results: [{ ...entry(1), document_id: '../ajeno' }] },
  ];
  for (const value of invalid) {
    vi.mocked(fetch).mockResolvedValueOnce(json(value));
    await expect(readHistory(1)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  }
  entries = Array.from({ length: 21 }, (_, i) => entry(i + 1));
  const validPage = envelope(1);
  for (const next of [
    'https://ajeno.example/api/history/?page=2',
    '/api/documents/?page=2',
    '/api/history/?page=3',
    '/api/history/?page=2&page=2',
    '/api/history/?page=2#datos',
    '/api/history/?page=2&owner=2',
  ]) {
    vi.mocked(fetch).mockResolvedValueOnce(json({ ...validPage, next }));
    await expect(readHistory(1)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  }
  expect((await readHistory(1)).next).toBe(2);
  const request = calls.at(-1)?.init;
  expect(request).toMatchObject({
    credentials: 'same-origin',
    cache: 'no-store',
  });
});

it('distingue informes del mismo documento y colisiones de identidad entre tipos', async () => {
  const lab = entry(1);
  const reference = {
    username: 'autor',
    display_name: 'Persona Ficticia',
    profession: '',
  };
  entries = [
    lab,
    {
      entry_type: 'report',
      entry_id: lab.entry_id,
      document_id: lab.document_id,
      title: 'Informe sin fecha',
      emission_date: null,
      confirmed_at: lab.confirmed_at,
      author_reference: reference,
    },
    {
      entry_type: 'report',
      entry_id: entry(2).entry_id,
      document_id: lab.document_id,
      title: 'Segundo informe',
      emission_date: '2026-11-01',
      confirmed_at: lab.confirmed_at,
      author_reference: reference,
    },
  ];
  mount();
  await screen.findByText('Informe sin fecha');
  expect(screen.getAllByText('Informe aportado', { exact: true })).toHaveLength(
    2,
  );
  expect(screen.getAllByText('2 resultados incluidos')).toHaveLength(1);
  expect(screen.getAllByRole('link', { name: 'Ver informe' })).toHaveLength(2);
  expect(screen.getAllByText(/Autoría: @autor/)).toHaveLength(2);
  expect(screen.getByText('Fecha del informe no indicada')).toBeInTheDocument();
  expect(
    screen.getAllByRole('link', { name: 'Ver informe' })[0],
  ).toHaveAttribute('href', `/informes/recibidos/${entry(2).entry_id}`);
});
