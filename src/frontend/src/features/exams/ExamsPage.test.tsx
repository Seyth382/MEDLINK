import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import { readExams } from './api';

const id = '20000000-0000-0000-0000-000000000001';
const treatment = '10000000-0000-0000-0000-000000000001';
const row = {
  id,
  title: 'Hemograma ficticio',
  category: 'examen',
  document_date: null,
  confirmed: true,
  draft_state: null,
  attempt_state: null,
  attempt_content: null,
  accepted_report_count: 0,
  treatments: [{ id: treatment, name: 'Control anual' }],
};
const page = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
let response: unknown;
let failure: boolean;
let pageMissing: boolean;
let hold: Promise<void> | undefined;
let account: number;
beforeEach(() => {
  response = page([row]);
  pageMissing = false;
  failure = false;
  hold = undefined;
  account = 1;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      if (input === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (input === '/api/auth/session/')
        return json({ authenticated: account !== 0 });
      if (input === '/api/auth/me/')
        return json({ id: account, email: 'ficticio@example.test' });
      if (input === '/api/profile/') return json(profileFixture());
      if (input.startsWith('/api/history/exams/')) {
        if (pageMissing)
          return json(
            { code: 'invalid_page', message: 'Página no disponible' },
            404,
          );
        const result = response;
        await hold;
        return failure
          ? json({ code: 'unavailable', message: 'No disponible' }, 503)
          : json(result);
      }
      throw new Error(input);
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());
const mount = (path = '/examenes') =>
  render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
    </MemoryRouter>,
  );

it('presenta exámenes, asociaciones y enlaces a fuentes confirmadas', async () => {
  mount();
  expect(await screen.findByText(row.title)).toBeVisible();
  expect(screen.getByText('Sin fecha del documento')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Control anual' })).toHaveAttribute(
    'href',
    `/historial/tratamientos/${treatment}`,
  );
  expect(screen.getByRole('link', { name: 'Ver resultados' })).toHaveAttribute(
    'href',
    `/documentos/${id}/revision`,
  );
  expect(
    screen.getByRole('link', { name: 'Ver documento y descarga' }),
  ).toHaveAttribute('href', `/documentos/${id}`);
  expect(
    screen.getByRole('heading', { name: 'Exámenes', level: 1 }),
  ).toHaveFocus();
});
it('muestra sin tratamiento solo para una lista comprobada y no inventa confirmación', async () => {
  response = page([{ ...row, confirmed: false, treatments: [] }]);
  mount();
  expect(await screen.findByText('Sin tratamiento')).toBeVisible();
  expect(
    screen.queryByRole('link', { name: 'Ver resultados' }),
  ).not.toBeInTheDocument();
});
it('distingue vacío, error y reintento', async () => {
  failure = true;
  mount();
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(screen.queryByText('Sin tratamiento')).not.toBeInTheDocument();
  failure = false;
  response = page([]);
  fireEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
  expect(
    await screen.findByText('Todavía no tienes exámenes cargados'),
  ).toBeVisible();
});
it('ofrece recuperar una página inválida sin consultar la API de exámenes', async () => {
  mount('/examenes?pagina=0');
  expect(
    await screen.findByRole('link', { name: 'Volver a la primera página' }),
  ).toHaveAttribute('href', '/examenes');
  expect(
    vi
      .mocked(fetch)
      .mock.calls.some(([url]) => String(url).includes('/history/exams')),
  ).toBe(false);
});
it('retira la vista y descarta una respuesta tardía al perder la sesión', async () => {
  let release!: () => void;
  hold = new Promise((resolve) => {
    release = resolve;
  });
  mount();
  await screen.findByText('Consultando exámenes…');
  account = 0;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', { name: /iniciar sesión/i });
  await act(async () => release());
  expect(screen.queryByText(row.title)).not.toBeInTheDocument();
});
it.each([
  { ...row, category: 'informe' },
  { ...row, treatments: undefined },
  { ...row, treatments: [{ id: 'invalido', name: 'Nombre' }] },
  { ...row, treatments: [row.treatments[0], row.treatments[0]] },
])(
  'rechaza respuestas de asociaciones o categoría inválidas',
  async (value) => {
    response = page([value]);
    await expect(readExams(1, new AbortController().signal)).rejects.toThrow();
  },
);
it('rechaza documentos duplicados y enlaces externos', async () => {
  response = page([row, row]);
  await expect(readExams(1, new AbortController().signal)).rejects.toThrow();
  response = {
    ...page([row]),
    next: 'https://example.test/api/history/exams/?page=2',
  };
  await expect(readExams(1, new AbortController().signal)).rejects.toThrow();
});

it('descarta la respuesta de una cuenta anterior aunque el transporte ignore el aborto', async () => {
  let release!: () => void;
  hold = new Promise((resolve) => {
    release = resolve;
  });
  mount();
  await screen.findByText('Consultando exámenes…');
  account = 2;
  response = page([
    {
      ...row,
      id: '20000000-0000-0000-0000-000000000002',
      title: 'Examen de la segunda cuenta',
      treatments: [],
    },
  ]);
  fireEvent(window, new Event('focus'));
  await waitFor(() =>
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(([url]) => String(url).includes('/history/exams/'))
        .length,
    ).toBe(2),
  );
  await act(async () => release());
  expect(await screen.findByText('Examen de la segunda cuenta')).toBeVisible();
  expect(screen.queryByText(row.title)).not.toBeInTheDocument();
});
it('ofrece volver a primera página cuando el servidor informa invalid_page', async () => {
  pageMissing = true;
  mount('/examenes?pagina=2');
  expect(
    await screen.findByRole('link', { name: 'Volver a la primera página' }),
  ).toHaveAttribute('href', '/examenes');
});
it('presenta todos los tratamientos sin repetir el examen', async () => {
  response = page([
    {
      ...row,
      treatments: [
        ...row.treatments,
        {
          id: '10000000-0000-0000-0000-000000000002',
          name: 'Segundo tratamiento',
        },
      ],
    },
  ]);
  mount();
  expect(
    await screen.findByRole('link', { name: 'Segundo tratamiento' }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Control anual' })).toBeVisible();
  expect(screen.getAllByText(row.title)).toHaveLength(1);
});
