import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router';
import { App } from '@/app/App';
import { parseProcessing, type Processing } from './api';

const id = '01234567-89ab-4cde-8fab-0123456789ab';
const doc = {
  id,
  title: 'Laboratorio ficticio',
  category: 'otro',
  document_date: null,
  original_name: 'ficticio.pdf',
  format: 'PDF',
  size: 3,
  uploaded_at: '2026-11-09T12:00:00Z',
};
const field = (text: string | null) => ({
  state: text ? ('present' as const) : ('absent' as const),
  text,
  normalized: null,
  locations: text ? [{ page: 1, box: [0, 0, 10, 10] }] : [],
  candidates: [],
});
function fixture(): Processing {
  return {
    document_id: id,
    version: 2,
    source_status: 'available',
    attempt: {
      id: 'attempt-1',
      state: 'completed',
      content_state: 'readable',
      error_code: '',
      started_at: '2026-11-09T12:00:00Z',
      expires_at: '2026-11-09T12:02:00Z',
      duration_seconds: 1,
    },
    draft: {
      id: 'draft-1',
      attempt_id: 'attempt-1',
      version: 0,
      state: 'pending',
      current: true,
      data: {
        schema_version: 1,
        rows: [
          {
            id: 'p1-r1',
            source_id: 'p1-r1',
            included: true,
            page: 1,
            location: 'Tabla, fila 1',
            analyte: 'Analito ficticio',
            result: '-0,80',
            unit: null,
            reference: '0,5–1,5',
          },
        ],
        emission_date: {
          mode: 'absent',
          value: null,
          page: null,
          location: '',
        },
      },
      proposal: {
        state: 'readable',
        page_count: 1,
        rows: [
          {
            id: 'p1-r1',
            page: 1,
            fields: {
              analyte: field('Analito ficticio'),
              result: field('-0,80'),
              unit: field(null),
              reference: field('0,5–1,5'),
            },
          },
        ],
        emission_date: field(null),
      },
    },
    confirmed: null,
    history: [{ id: 'draft-1', attempt_id: 'attempt-1', state: 'pending' }],
  };
}
let stored: Processing;
let lost = false;
let authenticated = true;
let hold = false;
let expireAfterWrite = false;
let finishOnPoll = false;
let runningReads = 0;
let release: (() => void) | undefined;
let commands: { path: string; body: Record<string, unknown> }[];
function json(v: unknown, status = 200) {
  return new Response(JSON.stringify(v), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
function Probe() {
  const navigate = useNavigate();
  return (
    <button onClick={() => void navigate('/documentos')}>Navegar fuera</button>
  );
}
function mount(path = `/documentos/${id}/revision`) {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
beforeEach(() => {
  stored = fixture();
  lost = false;
  authenticated = true;
  hold = false;
  expireAfterWrite = false;
  finishOnPoll = false;
  runningReads = 0;
  commands = [];
  release = undefined;
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      if (input === '/api/auth/csrf/')
        return json({ csrf_token: 'csrf-ficticio' });
      if (input === '/api/auth/session/') return json({ authenticated });
      if (input === '/api/auth/me/')
        return json({ id: 1, email: 'persona@example.test' });
      if (input === '/api/documents/?page=1')
        return json({ results: [], count: 0, next: null });
      if (input === `/api/documents/${id}/`) return json(doc);
      if (
        input === `/api/documents/${id}/processing/` &&
        init.method !== 'POST'
      ) {
        if (hold)
          await new Promise<void>((r) => {
            release = r;
          });
        if (!authenticated)
          return json(
            {
              code: 'session_required',
              message: 'Inicia sesión para continuar.',
            },
            403,
          );
        if (
          stored.attempt?.state === 'running' &&
          finishOnPoll &&
          ++runningReads >= 2
        )
          stored = fixture();
        return json(stored);
      }
      if (
        input.startsWith(`/api/documents/${id}/processing/`) &&
        init.method === 'POST'
      ) {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>;
        commands.push({ path: input, body });
        if (body.version !== stored.version)
          return json(
            {
              code: 'version_conflict',
              message: 'Recupera la versión vigente.',
            },
            409,
          );
        stored = structuredClone(stored);
        stored.version++;
        if (input.endsWith('/start/')) {
          stored.attempt = {
            ...fixture().attempt!,
            state: 'running',
            content_state: null,
          };
        }
        if (input.endsWith('/save/')) {
          stored.draft!.data = body.data as NonNullable<
            Processing['draft']
          >['data'];
          stored.draft!.version++;
        }
        if (input.endsWith('/discard/')) stored.draft!.state = 'discarded';
        if (input.endsWith('/confirm/')) {
          stored.draft!.data = body.data as NonNullable<
            Processing['draft']
          >['data'];
          stored.draft!.state = 'confirmed';
          stored.confirmed = {
            content: stored.draft!.data,
            document_id: id,
            attempt_id: 'attempt-1',
            draft_id: 'draft-1',
            confirmed_by: 1,
            confirmed_at: '2026-11-09T13:00:00Z',
          };
        }
        if (expireAfterWrite) authenticated = false;
        if (lost) throw new TypeError('controlled');
        return json(stored);
      }
      throw new Error('Solicitud inesperada ' + input);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('edita textos, ausencias y filas, y reanuda solo el guardado explícito', async () => {
  const view = mount();
  await screen.findByLabelText('Resultado · fila 1');
  fireEvent.change(screen.getByLabelText('Resultado · fila 1'), {
    target: { value: '0.00' },
  });
  fireEvent.click(screen.getByLabelText('Ausente · unidad · fila 1'));
  fireEvent.change(screen.getByLabelText('Unidad · fila 1'), {
    target: { value: 'mg/L' },
  });
  expect(
    screen.getByText('Tienes cambios locales sin guardar.'),
  ).toBeInTheDocument();
  expect(commands).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Guardar correcciones' }));
  await screen.findByText('Correcciones guardadas.');
  expect(commands).toHaveLength(1);
  expect(stored.draft!.data.rows[0].result).toBe('0.00');
  view.unmount();
  mount();
  expect(await screen.findByLabelText('Resultado · fila 1')).toHaveValue(
    '0.00',
  );
});
it('añade procedencia y permite excluir filas sin borrar la propuesta', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  fireEvent.click(screen.getByRole('button', { name: 'Añadir fila omitida' }));
  fireEvent.change(screen.getByLabelText('Ubicación de la fila 2'), {
    target: { value: 'Tabla inferior' },
  });
  fireEvent.change(screen.getByLabelText('Determinación · fila 2'), {
    target: { value: 'Fila manual' },
  });
  fireEvent.change(screen.getByLabelText('Resultado · fila 2'), {
    target: { value: 'No detectado' },
  });
  fireEvent.click(screen.getByLabelText('Incluir fila 1'));
  fireEvent.click(screen.getByRole('button', { name: 'Guardar correcciones' }));
  await screen.findByText('Correcciones guardadas.');
  expect(stored.draft!.data.rows[1].source_id).toBeNull();
  expect(stored.draft!.data.rows[0].included).toBe(false);
  expect(stored.draft!.proposal.rows).toHaveLength(1);
});
it('confirmar exige revisar el conjunto y deja consulta sin operaciones de edición', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  expect(
    screen.getByRole('button', { name: 'Confirmar datos' }),
  ).toBeDisabled();
  fireEvent.click(
    screen.getByLabelText(
      'He contrastado los datos con el original y revisado el conjunto a guardar.',
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar datos' }));
  await screen.findByText('Datos confirmados.');
  expect(
    screen.queryByRole('button', { name: 'Confirmar datos' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Reemplazar borrador' }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText('Resultado · fila 1')).toHaveTextContent(
    '-0,80',
  );
  expect(
    screen.queryByRole('textbox', { name: 'Resultado · fila 1' }),
  ).not.toBeInTheDocument();
});
it('recupera una escritura perdida con lectura y sin reenviarla', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  lost = true;
  fireEvent.change(screen.getByLabelText('Resultado · fila 1'), {
    target: { value: 'Persistido' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar correcciones' }));
  await screen.findByText(
    'Estado persistido recuperado. Revisa los datos antes de continuar.',
  );
  expect(screen.getByLabelText('Resultado · fila 1')).toHaveValue('Persistido');
  expect(commands).toHaveLength(1);
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});
it('un conflicto recupera el borrador vigente sin sobrescribirlo', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  stored = structuredClone(stored);
  stored.version++;
  stored.draft!.data.rows[0].result = 'Otra pestaña';
  fireEvent.change(screen.getByLabelText('Resultado · fila 1'), {
    target: { value: 'Antiguo' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar correcciones' }));
  await screen.findByText(
    'Estado persistido recuperado. Revisa los datos antes de continuar.',
  );
  expect(screen.getByLabelText('Resultado · fila 1')).toHaveValue(
    'Otra pestaña',
  );
  expect(commands).toHaveLength(1);
});
it('descarte requiere acción explícita y conserva la consulta', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  fireEvent.click(screen.getByRole('button', { name: 'Descartar borrador' }));
  await screen.findByText('Borrador descartado.');
  expect(window.confirm).toHaveBeenCalled();
  expect(screen.getByLabelText('Resultado · fila 1')).toHaveTextContent(
    '-0,80',
  );
  expect(
    screen.queryByRole('textbox', { name: 'Resultado · fila 1' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Reintentar extracción' }),
  ).toBeEnabled();
});
it('avisa antes de abandonar cambios y permite cancelar el enlace', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  fireEvent.change(screen.getByLabelText('Resultado · fila 1'), {
    target: { value: 'Local' },
  });
  vi.mocked(window.confirm).mockReturnValue(false);
  fireEvent.click(screen.getByRole('link', { name: 'Mis documentos' }));
  expect(window.confirm).toHaveBeenCalled();
  expect(screen.getByLabelText('Resultado · fila 1')).toHaveValue('Local');
});
it('respuestas tardías no restauran una revisión abandonada', async () => {
  hold = true;
  mount();
  await waitFor(() => expect(release).toBeDefined());
  fireEvent.click(screen.getByRole('button', { name: 'Navegar fuera' }));
  await screen.findByRole('heading', { name: 'Mis documentos' });
  await act(async () => {
    release?.();
  });
  expect(screen.queryByLabelText('Resultado · fila 1')).not.toBeInTheDocument();
});
it('retira textos y formularios al invalidarse la sesión', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  authenticated = false;
  act(() => window.dispatchEvent(new Event('pagehide')));
  expect(screen.queryByLabelText('Resultado · fila 1')).not.toBeInTheDocument();
  act(() => window.dispatchEvent(new Event('pageshow')));
  await screen.findByRole('heading', { name: 'Iniciar sesión' });
});
it('negativos no habilitan crear un informe desde cero', async () => {
  stored.draft = null;
  stored.history = [];
  stored.attempt!.content_state = 'out_of_scope';
  mount();
  await screen.findByText(
    'El contenido está fuera del alcance de laboratorio.',
  );
  expect(
    screen.queryByRole('button', { name: 'Añadir fila omitida' }),
  ).not.toBeInTheDocument();
  expect(commands).toHaveLength(0);
});
it('rechaza respuestas de otro documento y estructuras inválidas', () => {
  expect(() =>
    parseProcessing({ ...fixture(), document_id: 'otro' }, id),
  ).toThrow();
  expect(() =>
    parseProcessing({ ...fixture(), draft: { id: 'invalid' } }, id),
  ).toThrow();
});

it.each([false, true])(
  'retira la revisión si la lectura posterior a escritura devuelve sesión denegada (respuesta perdida: %s)',
  async (responseLost) => {
    mount();
    await screen.findByLabelText('Resultado · fila 1');
    lost = responseLost;
    expireAfterWrite = true;
    fireEvent.change(screen.getByLabelText('Resultado · fila 1'), {
      target: { value: 'Corrección privada' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Guardar correcciones' }),
    );
    await screen.findByRole('heading', { name: 'Iniciar sesión' });
    expect(
      screen.queryByDisplayValue('Corrección privada'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText('Resultado · fila 1'),
    ).not.toBeInTheDocument();
    expect(commands).toHaveLength(1);
  },
);

it('continúa consultando un inicio perdido recuperado como en curso hasta obtener el resultado, sin otro POST', async () => {
  stored.draft = null;
  stored.history = [];
  stored.attempt = null;
  mount(`/documentos/${id}`);
  await screen.findByRole('button', { name: 'Extraer datos' });
  expect(commands).toHaveLength(0);
  lost = true;
  finishOnPoll = true;
  fireEvent.click(screen.getByRole('button', { name: 'Extraer datos' }));
  await screen.findByText(
    'Estado persistido recuperado. Revisa los datos antes de continuar.',
  );
  await screen.findByRole(
    'link',
    { name: 'Abrir revisión de datos' },
    { timeout: 5000 },
  );
  expect(runningReads).toBe(2);
  expect(commands).toHaveLength(1);
});

it('permite consultar la procedencia desplegable sin modificar el borrador', async () => {
  mount();
  await screen.findByLabelText('Resultado · fila 1');
  const summary = screen.getByText('Ver datos del original');
  fireEvent.click(summary);
  expect(
    screen.getByText('Ubicación de la fila: Tabla, fila 1'),
  ).toBeInTheDocument();
  expect(commands).toHaveLength(0);
});

it('presenta los confirmados largos completos como texto de consulta', async () => {
  const text =
    'Resultado cualitativo ficticio de texto largo que debe leerse íntegro al consultar el confirmado.';
  stored.draft!.data.rows[0].result = text;
  stored.draft!.data.emission_date = {
    mode: 'corrected',
    value: '2026-10-15',
    page: 1,
    location: 'Encabezado superior',
  };
  stored.draft!.state = 'confirmed';
  stored.confirmed = {
    content: stored.draft!.data,
    document_id: id,
    attempt_id: 'attempt-1',
    draft_id: 'draft-1',
    confirmed_by: 1,
    confirmed_at: '2026-11-09T13:00:00Z',
  };
  mount();
  expect(await screen.findByLabelText('Resultado · fila 1')).toHaveTextContent(
    text,
  );
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.getByText(/Fecha indicada por ti/)).toHaveTextContent(
    'Página 1 · Encabezado superior',
  );
  expect(
    screen.queryByText('Datos extraídos pendientes de revisión.'),
  ).not.toBeInTheDocument();
});

it.each(['negative', 'discarded', 'historical'])(
  'muestra instrucciones de consulta cuando no existe un borrador editable: %s',
  async (state) => {
    if (state === 'negative') {
      stored.draft = null;
      stored.history = [];
      stored.attempt!.content_state = 'out_of_scope';
    }
    if (state === 'discarded') stored.draft!.state = 'discarded';
    if (state === 'historical') stored.draft!.current = false;
    mount();
    if (state === 'negative')
      await screen.findByText(
        'Consulta el estado de la extracción. Los resultados revisables aparecerán aquí cuando estén disponibles.',
      );
    else
      await screen.findByText(
        'Consulta el borrador conservado y sus datos de origen. Esta vista es de solo consulta.',
      );
    expect(
      screen.queryByText(
        'Contrasta los datos con el original. Puedes corregirlos, guardar el borrador y confirmar cuando termines.',
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Confirmar datos' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Guardar correcciones' }),
    ).not.toBeInTheDocument();
    expect(commands).toHaveLength(0);
  },
);
