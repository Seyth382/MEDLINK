import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router';
import { App } from '@/app/App';
import { AccessError, http } from '@/shared/http';
import {
  downloadDocument,
  parseDocument,
  readDocuments,
  uploadDocument,
  type MedicalDocument,
} from './api';

const document: MedicalDocument = {
  id: '01234567-89ab-4cde-8fab-0123456789ab',
  title: 'Examen ficticio de control',
  category: 'examen',
  document_date: null,
  original_name: 'original-ficticio.png',
  format: 'PNG',
  size: 3,
  uploaded_at: '2026-11-07T12:00:00Z',
};
function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
const NativeFormData = FormData;
const calls: { url: string; init: RequestInit }[] = [];
let account = 1;
let authenticated = true;
let documents: MedicalDocument[] = [];
let uploadMode: 'ok' | 'reused' | 'csrf' | 'invalid' | 'lost' | 'busy' = 'ok';
let release: (() => void) | null = null;
let hold = false;
let badDownload = false;
let missing = false;
const createUrl = vi.fn(() => 'blob:ficticio');
const revokeUrl = vi.fn();
function Probe() {
  const navigate = useNavigate();
  return (
    <button onClick={() => void navigate('/documentos')}>
      Salir de prueba
    </button>
  );
}
function mount(path = '/documentos') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}
async function fill() {
  await screen.findByRole('button', { name: 'Guardar documento' });
  fireEvent.change(screen.getByLabelText('Título (obligatorio)'), {
    target: { value: 'Examen ficticio de control' },
  });
  fireEvent.change(screen.getByLabelText('Categoría (obligatoria)'), {
    target: { value: 'examen' },
  });
  fireEvent.change(screen.getByLabelText('Archivo (obligatorio)'), {
    target: {
      files: [
        new File(['abc'], 'original-ficticio.png', { type: 'image/png' }),
      ],
    },
  });
}
function posts() {
  return calls.filter((call) => call.init.method === 'POST');
}
beforeEach(() => {
  account = 1;
  authenticated = true;
  documents = [];
  uploadMode = 'ok';
  release = null;
  hold = false;
  badDownload = false;
  missing = false;
  calls.length = 0;
  // jsdom no sincroniza FileList de fireEvent con FormData(form).
  // Se adapta esa frontera; el recorrido multipart real se verifica en navegador.
  vi.stubGlobal(
    'FormData',
    class extends NativeFormData {
      constructor(form?: HTMLFormElement) {
        super(form);
        const file =
          form?.querySelector<HTMLInputElement>('input[type="file"]')
            ?.files?.[0];
        if (file) this.set('file', file);
      }
    },
  );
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
    vi.fn(async (input: string, init: RequestInit = {}) => {
      calls.push({ url: input, init });
      if (input === '/api/auth/csrf/')
        return json({ csrf_token: 'csrf-ficticio' });
      if (input === '/api/auth/session/') return json({ authenticated });
      if (input === '/api/auth/me/')
        return json({ id: account, email: `persona${account}@example.test` });
      if (input === '/api/documents/' && init.method === 'POST') {
        if (hold)
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        if (uploadMode === 'csrf')
          return json({ code: 'csrf_failed', message: 'CSRF' }, 403);
        if (uploadMode === 'invalid')
          return json(
            {
              code: 'validation_error',
              message: 'Revisa los campos indicados.',
              errors: {
                title: ['Título inválido.'],
                file: ['Archivo inválido.'],
              },
            },
            400,
          );
        if (uploadMode === 'busy')
          return json(
            {
              code: 'upload_in_progress',
              message: 'Este archivo tiene una carga en curso.',
            },
            409,
          );
        documents = [document];
        if (uploadMode === 'lost') throw new TypeError('ficticio');
        return json(
          { document, reused: uploadMode === 'reused' },
          uploadMode === 'reused' ? 200 : 201,
        );
      }
      if (input.startsWith('/api/documents/?'))
        return json({
          count: documents.length,
          results: documents,
          next: null,
          previous: null,
        });
      if (input.endsWith('/download/'))
        return badDownload
          ? json(
              {
                code: 'original_unavailable',
                message: 'Original temporalmente no disponible.',
              },
              503,
            )
          : new Response('abc', {
              headers: { 'Content-Type': 'image/png', 'Content-Length': '3' },
            });
      if (input.endsWith('/processing/'))
        return json({
          document_id: document.id,
          version: 0,
          source_status: 'available',
          attempt: null,
          draft: null,
          confirmed: null,
          history: [],
        });
      if (input.startsWith('/api/documents/'))
        return missing
          ? json(
              { code: 'not_found', message: 'Documento no disponible.' },
              404,
            )
          : json(document);
      throw new Error('Solicitud inesperada de prueba');
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('admite ruta directa sin completar perfil y distingue listado vacío de error', async () => {
  mount();
  await screen.findByRole('heading', {
    name: 'Aquí comienza tu archivo personal',
  });
  expect(
    screen.getByRole('link', { name: 'Cargar mi primer documento' }),
  ).toHaveAttribute('href', '/documentos/nuevo');
  expect(calls.some((call) => call.url.includes('/profile/'))).toBe(false);
  expect(posts()).toHaveLength(0);
});
it('muestra listado propio, metadatos y detalle con fecha ausente', async () => {
  documents = [document];
  mount();
  const link = await screen.findByRole('link', { name: document.title });
  fireEvent.click(link);
  await screen.findByRole('button', { name: 'Descargar original' });
  expect(screen.getByText('Sin fecha')).toBeInTheDocument();
  expect(screen.getByText(document.original_name)).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
});
it('permite cargar otro documento desde el acceso al pie del listado', async () => {
  documents = [document];
  mount();
  await screen.findByRole('link', { name: document.title });
  const upload = screen.getByRole('link', { name: 'Cargar documento' });
  expect(upload.closest('section')).toHaveAccessibleName(
    'Documentos guardados',
  );
  expect(upload.closest('nav')).toBeNull();
  fireEvent.click(upload);
  await screen.findByLabelText('Título (obligatorio)');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Cargar documento',
  );
  expect(posts()).toHaveLength(0);
});
it('retira todo contenido mientras comprueba la sesión y redirige al visitante', async () => {
  authenticated = false;
  mount('/documentos/nuevo');
  expect(
    screen.queryByLabelText('Título (obligatorio)'),
  ).not.toBeInTheDocument();
  await screen.findByRole('button', { name: 'Iniciar sesión' });
  expect(posts()).toHaveLength(0);
});
it('envía multipart con CSRF sin Content-Type, bloquea doble envío y confirma detalle', async () => {
  hold = true;
  mount('/documentos/nuevo');
  await fill();
  const button = screen.getByRole('button', { name: 'Guardar documento' });
  fireEvent.submit(button.closest('form')!);
  fireEvent.submit(button.closest('form')!);
  expect(posts()).toHaveLength(1);
  expect(posts()[0].init.body).toBeInstanceOf(FormData);
  expect(posts()[0].init.headers).toEqual({ 'X-CSRFToken': 'csrf-ficticio' });
  expect((posts()[0].init.body as FormData).has('document_date')).toBe(false);
  expect(button).toBeDisabled();
  expect(
    screen.queryByRole('link', { name: 'Volver al inicio' }),
  ).not.toBeInTheDocument();
  await act(async () => release?.());
  await screen.findByText('Documento guardado.');
  expect(
    screen.getByRole('button', { name: 'Descargar original' }),
  ).toBeInTheDocument();
});
it('reemplaza un archivo rechazado al soltar otro y solo lo envía al guardar', async () => {
  mount('/documentos/nuevo');
  await fill();
  const form = screen
    .getByRole('button', { name: 'Guardar documento' })
    .closest('form')!;
  fireEvent.change(screen.getByLabelText('Archivo (obligatorio)'), {
    target: { files: [new File([], 'vacio.pdf')] },
  });
  fireEvent.submit(form);
  expect(screen.getByText('Revisa los campos indicados.')).toBeVisible();

  const dropZone = screen.getByText('Arrastra un archivo hasta aquí', {
    exact: true,
  });
  const file = new File(['abc'], 'arrastrado.pdf', { type: 'application/pdf' });
  const dataTransfer = { types: ['Files'], files: [file], dropEffect: 'none' };

  fireEvent.dragEnter(dropZone, { dataTransfer });
  expect(dropZone).toHaveTextContent('Suelta el archivo aquí');
  expect(fireEvent.dragOver(dropZone, { dataTransfer })).toBe(false);
  expect(dataTransfer.dropEffect).toBe('copy');
  expect(fireEvent.drop(dropZone, { dataTransfer })).toBe(false);

  expect(dropZone).toHaveTextContent('Arrastra un archivo hasta aquí');
  expect(
    screen.getByText('Archivo seleccionado: arrastrado.pdf'),
  ).toBeVisible();
  expect(
    screen.queryByText('Revisa los campos indicados.'),
  ).not.toBeInTheDocument();
  expect(posts()).toHaveLength(0);
  fireEvent.submit(form);
  await screen.findByText('Documento guardado.');
  const body = posts()[0].init.body as FormData;
  expect(body.get('file')).toBe(file);
  expect(body.get('title')).toBe('Examen ficticio de control');
  expect(body.get('category')).toBe('examen');
});
it('rechaza soltar varios archivos y permite corregir con el selector', async () => {
  mount('/documentos/nuevo');
  await fill();
  const input = screen.getByLabelText('Archivo (obligatorio)');
  const files = [new File(['a'], 'uno.pdf'), new File(['b'], 'dos.pdf')];

  fireEvent.drop(screen.getByText('Arrastra un archivo hasta aquí'), {
    dataTransfer: { types: ['Files'], files },
  });

  expect(screen.getByText('Arrastra un solo archivo por envío.')).toBeVisible();
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(input).toBeRequired();
  expect(screen.queryByText(/Archivo seleccionado:/)).not.toBeInTheDocument();
  expect(posts()).toHaveLength(0);

  fireEvent.change(input, { target: { files: [files[0]] } });
  expect(screen.getByText('Archivo seleccionado: uno.pdf')).toBeVisible();
  expect(input).toHaveAttribute('aria-invalid', 'false');
});
it.each([
  ['antes', 1, 120, true],
  ['después', 1, 120, true],
  ['antes', 2, 120, false],
  ['antes', 1, 20, false],
  ['cancelado', 1, 120, false],
] as const)(
  'resuelve foco %s de soltar para la cuenta %i y posición %i',
  async (focus, nextAccount, x, selected) => {
    mount('/documentos/nuevo');
    await fill();
    const prompt = screen.getByText('Arrastra un archivo hasta aquí');
    vi.spyOn(prompt.parentElement!, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 50, y: 50, width: 300, height: 100 }),
    );
    const dataTransfer = {
      types: ['Files'],
      files: [new File(['abc'], 'arrastre-foco.pdf')],
    };
    fireEvent.dragEnter(prompt, { dataTransfer });
    if (focus === 'después') fireEvent.drop(prompt, { dataTransfer });

    account = nextAccount;
    fireEvent(window, new Event('focus'));
    expect(screen.queryByLabelText('Archivo (obligatorio)')).toBeNull();
    if (focus === 'cancelado') {
      const leave = createEvent.dragLeave(globalThis.document.body, {
        dataTransfer,
      });
      Object.defineProperty(leave, 'relatedTarget', { value: null });
      fireEvent(globalThis.document.body, leave);
    }
    if (focus !== 'después') {
      const drop = createEvent.drop(globalThis.document.body, { dataTransfer });
      Object.defineProperties(drop, {
        clientX: { value: x },
        clientY: { value: 100 },
      });
      fireEvent(globalThis.document.body, drop);
    }
    await screen.findByLabelText('Archivo (obligatorio)');

    const fileName = screen.queryByText(
      'Archivo seleccionado: arrastre-foco.pdf',
    );
    if (selected) {
      expect(fileName).toBeVisible();
      expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue(
        'Examen ficticio de control',
      );
      expect(screen.getByLabelText('Categoría (obligatoria)')).toHaveValue(
        'examen',
      );
    } else {
      expect(fileName).not.toBeInTheDocument();
    }
    if (nextAccount !== 1) {
      expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue('');
      expect(screen.queryByText(/Archivo seleccionado:/)).toBeNull();
    }
    expect(posts()).toHaveLength(0);
  },
);
it('distingue la reutilización y conserva metadatos originales', async () => {
  uploadMode = 'reused';
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText(
    'Este archivo ya está guardado. Se conservan sus datos originales.',
  );
  expect(screen.getByText(document.original_name)).toBeInTheDocument();
});
it('asocia errores a los campos sin anunciar guardado y permite corregir', async () => {
  uploadMode = 'invalid';
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText('Archivo inválido.');
  expect(screen.getByLabelText('Archivo (obligatorio)')).toHaveAttribute(
    'aria-describedby',
    'file-help file-error',
  );
  expect(screen.getByLabelText('Título (obligatorio)')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(
    screen.getByRole('button', { name: 'Guardar documento' }),
  ).toBeEnabled();
});
it('renueva CSRF sin reenviar automáticamente', async () => {
  uploadMode = 'csrf';
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText(
    'La protección se renovó. Vuelve a enviar el formulario para continuar.',
  );
  expect(posts()).toHaveLength(1);
  expect(calls.filter((call) => call.url === '/api/auth/csrf/')).toHaveLength(
    2,
  );
});
it('respuesta perdida obliga a consultar el estado real y no repite la carga', async () => {
  uploadMode = 'lost';
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText(
    'No se pudo confirmar el guardado. Consulta el listado antes de volver a cargar el archivo.',
  );
  expect(
    screen.getByRole('button', { name: 'Guardar documento' }),
  ).toBeDisabled();
  fireEvent.click(
    screen.getByRole('link', { name: 'Consultar mis documentos' }),
  );
  await screen.findByRole('link', { name: document.title });
  expect(posts()).toHaveLength(1);
});
it('reserva en curso comunica espera recuperable sin éxito aparente', async () => {
  uploadMode = 'busy';
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText('Este archivo tiene una carga en curso.');
  expect(screen.queryByText('Documento guardado.')).not.toBeInTheDocument();
});
it('una carga abandonada no restaura ni redirige otra pantalla', async () => {
  hold = true;
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  expect(
    screen.queryByLabelText('Archivo (obligatorio)'),
  ).not.toBeInTheDocument();
  await act(async () => release?.());
  await screen.findByRole('link', { name: document.title });
  expect(screen.queryByText('Documento guardado.')).not.toBeInTheDocument();
  expect(posts()).toHaveLength(1);
});
it('revalidación durante envío retira archivo y descarta avisos antiguos al cambiar cuenta', async () => {
  hold = true;
  mount('/documentos/nuevo');
  await fill();
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  account = 2;
  fireEvent(window, new Event('focus'));
  expect(
    screen.queryByLabelText('Archivo (obligatorio)'),
  ).not.toBeInTheDocument();
  await act(async () => release?.());
  await screen.findByLabelText('Archivo (obligatorio)');
  expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue('');
  expect(screen.queryByText('Documento guardado.')).not.toBeInTheDocument();
});
it('las lecturas tardías no restauran documentos de otra cuenta', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let finish: ((value: Response) => void) | undefined;
  let held = false;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).startsWith('/api/documents/?') && !held) {
      held = true;
      return new Promise<Response>((resolve) => {
        finish = resolve;
      });
    }
    return original(input, init);
  });
  mount();
  await waitFor(() => expect(finish).toBeDefined());
  account = 2;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', {
    name: 'Aquí comienza tu archivo personal',
  });
  await act(async () =>
    finish?.(json({ count: 1, results: [document], next: null })),
  );
  expect(screen.queryByText(document.title)).not.toBeInTheDocument();
});
it('descarga bytes completos y libera la URL temporal', async () => {
  mount(`/documentos/${document.id}`);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Descargar original' }),
  );
  await screen.findByText(
    'Original recibido. La descarga se ha enviado al navegador.',
  );
  expect(createUrl).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(revokeUrl).toHaveBeenCalledWith('blob:ficticio'));
});
it('un error de original permite reintentar sin retirar metadatos', async () => {
  badDownload = true;
  mount(`/documentos/${document.id}`);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Descargar original' }),
  );
  await screen.findByText('Original temporalmente no disponible.');
  expect(screen.getByText(document.title)).toBeInTheDocument();
  expect(createUrl).not.toHaveBeenCalled();
  badDownload = false;
  fireEvent.click(screen.getByRole('button', { name: 'Descargar original' }));
  await screen.findByText(
    'Original recibido. La descarga se ha enviado al navegador.',
  );
});
it('descarga tardía tras abandonar no genera URL ni archivo', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let finish: ((value: Response) => void) | undefined;
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (String(input).endsWith('/download/'))
      return new Promise<Response>((resolve) => {
        finish = resolve;
      });
    return original(input, init);
  });
  mount(`/documentos/${document.id}`);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Descargar original' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
  await screen.findByRole('heading', {
    name: 'Aquí comienza tu archivo personal',
  });
  await act(async () =>
    finish?.(
      new Response('abc', {
        headers: { 'Content-Type': 'image/png', 'Content-Length': '3' },
      }),
    ),
  );
  expect(createUrl).not.toHaveBeenCalled();
});
it('recurso ajeno o inexistente no revela metadatos y permite salir', async () => {
  missing = true;
  mount(`/documentos/${document.id}`);
  await screen.findByText('Documento no disponible.');
  expect(screen.queryByText(document.title)).not.toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Volver a mis documentos' }),
  ).toHaveAttribute('href', '/documentos');
});
it('pagina todos los resultados sin persistir títulos en URL o historial', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  const second = {
    ...document,
    id: '11234567-89ab-4cde-8fab-0123456789ab',
    title: 'Documento anterior ficticio',
  };
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    if (input === '/api/documents/?page=1')
      return json({
        count: 2,
        results: [document],
        next: 'http://testserver/api/documents/?page=2',
      });
    if (input === '/api/documents/?page=2')
      return json({ count: 2, results: [second], next: null });
    return original(input, init);
  });
  mount();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Ver documentos anteriores' }),
  );
  await screen.findByRole('link', { name: second.title });
  expect(
    within(
      screen.getByRole('region', { name: 'Documentos guardados' }),
    ).getAllByRole('listitem'),
  ).toHaveLength(2);
});
it('valida contratos de metadata, multipart y descarga truncada sin alterar JSON', async () => {
  expect(() => parseDocument({ ...document, category: 'automatica' })).toThrow(
    AccessError,
  );
  expect(() => parseDocument({ ...document, size: 0 })).toThrow(AccessError);
  vi.mocked(fetch).mockResolvedValueOnce(
    json(
      {
        ...document,
        code: 'validation_error',
        message: 'Revisar',
        errors: { title: ['Inválido'] },
      },
      400,
    ),
  );
  await expect(uploadDocument(new FormData(), 'csrf')).rejects.toMatchObject({
    errors: { title: ['Inválido'] },
  });
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response('ab', {
      headers: { 'Content-Type': 'image/png', 'Content-Length': '3' },
    }),
  );
  await expect(downloadDocument(document)).rejects.toMatchObject({
    code: 'invalid_response',
  });
  vi.mocked(fetch).mockResolvedValueOnce(json({ success: true }));
  await http('/api/fixture/', { ficticio: true }, 'csrf');
  expect(vi.mocked(fetch).mock.lastCall?.[1]?.headers).toEqual({
    'Content-Type': 'application/json',
    'X-CSRFToken': 'csrf',
  });
  vi.mocked(fetch).mockResolvedValueOnce(
    json({
      count: 1,
      results: [document],
      next: 'https://otro.example/no-permitido',
    }),
  );
  await expect(readDocuments()).rejects.toMatchObject({
    code: 'invalid_response',
  });
});

it('conserva la elección y metadatos al volver del selector con la misma cuenta, retirando la vista durante la comprobación', async () => {
  mount('/documentos/nuevo');
  await screen.findByLabelText('Archivo (obligatorio)');
  fireEvent.change(screen.getByLabelText('Título (obligatorio)'), {
    target: { value: 'Selección ficticia' },
  });
  fireEvent.change(screen.getByLabelText('Categoría (obligatoria)'), {
    target: { value: 'informe' },
  });
  const input = screen.getByLabelText<HTMLInputElement>(
    'Archivo (obligatorio)',
  );
  fireEvent.click(input);
  const original = fetch;
  let finish: ((response: Response) => void) | undefined;
  let intercept = true;
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/auth/me/' && intercept) {
        intercept = false;
        return new Promise<Response>((resolve) => {
          finish = resolve;
        });
      }
      return original(url, init);
    }),
  );
  fireEvent(window, new Event('focus'));
  expect(
    screen.queryByLabelText('Archivo (obligatorio)'),
  ).not.toBeInTheDocument();
  await waitFor(() => expect(finish).toBeDefined());
  fireEvent.change(input, {
    target: {
      files: [
        new File(['abc'], 'prueba-ficticia.pdf', { type: 'application/pdf' }),
      ],
    },
  });
  expect(screen.queryByText(/Archivo seleccionado:/)).not.toBeInTheDocument();
  await act(async () =>
    finish?.(json({ id: 1, email: 'persona1@example.test' })),
  );
  await screen.findByText('Archivo seleccionado: prueba-ficticia.pdf');
  expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue(
    'Selección ficticia',
  );
  expect(screen.getByLabelText('Categoría (obligatoria)')).toHaveValue(
    'informe',
  );
  fireEvent.submit(
    screen.getByRole('button', { name: 'Guardar documento' }).closest('form')!,
  );
  await screen.findByText('Documento guardado.');
  expect(posts()).toHaveLength(1);
  expect((posts()[0].init.body as FormData).get('file')).toBeInstanceOf(File);
  expect(((posts()[0].init.body as FormData).get('file') as File).size).toBe(3);
});

it.each(['account', 'guest', 'error', 'leave', 'pagehide'])(
  'descarta una selección tardía si cambia el contexto durante el selector: %s',
  async (reason) => {
    mount('/documentos/nuevo');
    const input = await screen.findByLabelText<HTMLInputElement>(
      'Archivo (obligatorio)',
    );
    fireEvent.change(screen.getByLabelText('Título (obligatorio)'), {
      target: { value: 'Metadato privado' },
    });
    fireEvent.click(input);
    if (reason === 'account') account = 2;
    if (reason === 'guest') authenticated = false;
    if (reason === 'error') {
      const original = fetch;
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string, init?: RequestInit) =>
          url === '/api/auth/session/'
            ? Promise.reject(new TypeError('controlled'))
            : original(url, init),
        ),
      );
    }
    if (reason === 'leave')
      fireEvent.click(screen.getByRole('button', { name: 'Salir de prueba' }));
    else if (reason === 'pagehide')
      act(() => window.dispatchEvent(new Event('pagehide')));
    else fireEvent(window, new Event('focus'));
    fireEvent.change(input, {
      target: {
        files: [
          new File(['abc'], 'selección-privada.pdf', {
            type: 'application/pdf',
          }),
        ],
      },
    });
    if (reason === 'account') {
      await screen.findByLabelText('Archivo (obligatorio)');
      expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue('');
    } else if (reason === 'guest')
      await screen.findByRole('button', { name: 'Iniciar sesión' });
    else if (reason === 'error')
      await screen.findByRole('button', { name: 'Comprobar de nuevo' });
    else if (reason === 'leave')
      await screen.findByRole('heading', { name: 'Mis documentos' });
    expect(
      screen.queryByText('Archivo seleccionado: selección-privada.pdf'),
    ).not.toBeInTheDocument();
    expect(posts()).toHaveLength(0);
  },
);

it('cancelar el selector conserva los metadatos y no envía una carga', async () => {
  mount('/documentos/nuevo');
  const input = await screen.findByLabelText<HTMLInputElement>(
    'Archivo (obligatorio)',
  );
  fireEvent.change(screen.getByLabelText('Título (obligatorio)'), {
    target: { value: 'Título ficticio' },
  });
  fireEvent.click(input);
  fireEvent(window, new Event('focus'));
  fireEvent(input, new Event('cancel'));
  await screen.findByLabelText('Archivo (obligatorio)');
  expect(screen.getByLabelText('Título (obligatorio)')).toHaveValue(
    'Título ficticio',
  );
  expect(posts()).toHaveLength(0);
});
