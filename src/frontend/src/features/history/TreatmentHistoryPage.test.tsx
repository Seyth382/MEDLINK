import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import type { Treatment } from './treatmentsApi';

const api = '/api/history/';
const id = '10000000-0000-0000-0000-000000000001';
const documentId = '20000000-0000-0000-0000-000000000001';
const detail = `treatments/${id}/`;
const link = `${detail}documents/${documentId}/`;
const groupRoute = `/historial/tratamientos/${id}`;
const documentRecord = {
  id: documentId,
  title: 'Radiografía ficticia',
  category: 'examen',
  document_date: null,
  confirmed: false,
  draft_state: 'pending',
  attempt_state: 'failed',
  attempt_content: null,
  accepted_report_count: 0,
};
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status });
const error = (code: string, message = 'No disponible', status = 404) =>
  json({ code, message }, status);

let group: Treatment | null;
let linked: boolean;
let createResult: 'normal' | 'lost-before' | 'lost-after';
let operationId: string;
let responseLost = false;
let alternativeColor: Treatment['color'] | null;
let recoverFails: boolean;
let account: number;
let requests: { path: string; body?: Record<string, unknown> }[];
let documentsOverride: (typeof documentRecord)[] | null;
let alsoShrink: boolean;
let removed = false;
let detailHold: Promise<void> | undefined;
let colorWrite: 'normal' | 'lost-after';
let colorDenial: Promise<void> | undefined;
let colorAfterRead: Treatment['color'] | null;
let detailReadsUntilFailure: number | null;

function paginator(path: string, page: number, list: unknown[]) {
  if (page > Math.max(1, Math.ceil(list.length / 20))) return null;
  return {
    count: list.length,
    next: list.length > page * 20 ? `${api}${path}?page=${page + 1}` : null,
    previous:
      page > 1 ? `${api}${path}${page === 2 ? '' : `?page=${page - 1}`}` : null,
    results: list.slice((page - 1) * 20, page * 20),
  };
}

function Location() {
  const location = useLocation();
  return (
    <output aria-label="Ruta actual">
      {location.pathname}
      {location.search}
    </output>
  );
}

function mount(path = '/historial') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <Location />
    </MemoryRouter>,
  );
}

async function click(
  name: string | RegExp,
  role: 'button' | 'link' = 'button',
) {
  fireEvent.click(await screen.findByRole(role, { name }));
}

beforeEach(() => {
  group = null;
  linked = false;
  operationId = '';
  createResult = 'normal';
  responseLost = false;
  alternativeColor = null;
  recoverFails = false;
  account = 1;
  requests = [];
  documentsOverride = null;
  alsoShrink = false;
  removed = false;
  detailHold = undefined;
  colorWrite = 'normal';
  colorDenial = undefined;
  colorAfterRead = null;
  detailReadsUntilFailure = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (input === '/api/auth/session/')
        return json({ authenticated: account !== 0 });
      if (input === '/api/auth/me/')
        return json({ id: account, email: `cuenta${account}@example.test` });
      if (input === '/api/profile/') return json(profileFixture());
      const url = new URL(input, window.location.origin);
      const path = url.pathname.slice(api.length);
      const page = Number(url.searchParams.get('page') ?? 1);
      const body: Record<string, unknown> | undefined =
        typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ path, body });
      if (path === 'treatments/' && body) {
        operationId = String(body.operation_id);
        const save = () => {
          group = {
            id,
            name: String(body.name),
            version: 1,
            color: body.color as Treatment['color'],
          };
        };
        if (!responseLost && createResult !== 'normal') {
          responseLost = true;
          if (createResult === 'lost-after') {
            save();
            if (alternativeColor)
              group = {
                id,
                name: String(body.name),
                version: 2,
                color: alternativeColor,
              };
          }
          throw new TypeError('respuesta perdida');
        }
        save();
        return json(group, 201);
      }
      if (path === `treatments/creation/${operationId}/`) {
        if (recoverFails) return error('unavailable', 'Sin conexión', 503);
        return group ? json(group) : error('not_found');
      }
      if (path === 'treatments/') {
        return json({
          ...paginator(
            path,
            page,
            group && account === 1
              ? [{ ...group, document_count: Number(linked) }]
              : [],
          ),
          unassigned_count: Number(!linked),
        });
      }
      if (path === `${detail}color/` && group && body) {
        if (colorDenial) {
          await colorDenial;
          return error('csrf_failed', 'Vuelve a intentar el cambio', 403);
        }
        if (body.version !== group.version)
          return error('version_conflict', 'Cambió', 409);
        group = {
          ...group,
          color: body.color as Treatment['color'],
          version: group.version + 1,
        };
        if (colorWrite === 'lost-after')
          throw new TypeError('respuesta perdida');
        return json(group);
      }
      if (path === detail && group && body) {
        if (body.version !== group.version)
          return error('version_conflict', 'Cambió', 409);
        group = {
          ...group,
          name: String(body.name),
          version: group.version + 1,
        };
        return json(group);
      }
      if (path === detail && group) {
        if (detailReadsUntilFailure === 0) {
          detailReadsUntilFailure = null;
          return error('unavailable', 'Sin conexión', 503);
        }
        if (detailReadsUntilFailure !== null) detailReadsUntilFailure -= 1;
        if (removed && alsoShrink && page === 2) {
          documentsOverride = documentsOverride?.slice(0, 20) ?? null;
        }
        const snapshot = paginator(
          path,
          page,
          documentsOverride ?? (linked ? [documentRecord] : []),
        );
        const result = { ...snapshot, treatment: group };
        if (colorAfterRead) {
          group = {
            ...group,
            color: colorAfterRead,
            version: group.version + 1,
          };
          colorAfterRead = null;
        }
        const requestingAccount = account;
        if (detailHold && requestingAccount === 1) await detailHold;
        if (requestingAccount !== 1) return error('not_found');
        return snapshot ? json(result) : error('invalid_page');
      }
      if (path === `${detail}candidates/`) {
        return json(paginator(path, page, linked ? [] : [documentRecord]));
      }
      if (path === link && group) {
        if (body) {
          if (body.version !== group.version)
            return error('version_conflict', 'Cambió', 409);
          linked = Boolean(body.included);
          group = { ...group, version: group.version + 1 };
          if (!linked && documentsOverride) {
            documentsOverride = documentsOverride.filter(
              (doc) => doc.id !== documentId,
            );
            removed = true;
          }
        }
        return json({ ...group, included: linked });
      }
      if (path === 'unassigned/')
        return json(paginator(path, page, linked ? [] : [documentRecord]));
      return error('not_found');
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

it('crea, renombra, agrega y quita con el estado de procesamiento a la vista', async () => {
  mount();
  await click('Nuevo tratamiento');
  expect(screen.getByLabelText('Nombre del tratamiento')).toHaveFocus();
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Rodilla' },
  });
  await click('Crear tratamiento');
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Nuevo tratamiento' }),
    ).toHaveFocus(),
  );
  await click('Rodilla', 'link');
  await click('Cambiar nombre');
  expect(screen.getByLabelText('Nombre del tratamiento')).toHaveFocus();
  await click('Cancelar');
  expect(screen.getByRole('button', { name: 'Cambiar nombre' })).toHaveFocus();
  await click('Cambiar nombre');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Control de rodilla' },
  });
  await click('Guardar nombre');
  await screen.findByRole('heading', { name: 'Control de rodilla' });
  await click('Agregar documento');
  expect(
    screen.getByRole('heading', { name: 'Elige un documento para agregar' }),
  ).toHaveFocus();
  await click('Agregar Radiografía ficticia');
  expect(await screen.findByText(/Pendiente de revisión/)).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Agregar documento' }),
  ).toHaveFocus();
  expect(
    screen.getByRole('link', { name: 'Ver documento y descarga' }),
  ).toHaveAttribute('href', `/documentos/${documentId}`);
  expect(screen.queryByRole('link', { name: 'Ver resultados' })).toBeNull();
  await click('Quitar Radiografía ficticia del tratamiento');
  await screen.findByText('Aún no hay documentos en este tratamiento.');
  expect(
    screen.getByRole('button', { name: 'Agregar documento' }),
  ).toHaveFocus();
  await click('Tratamientos', 'link');
  await click(/Sin tratamiento/, 'link');
  await click('Elegir tratamiento para Radiografía ficticia');
  expect(
    screen.getByRole('heading', {
      name: 'Elige un tratamiento para Radiografía ficticia',
    }),
  ).toHaveFocus();
  await click('Asociar a Control de rodilla');
  await screen.findByText('No hay documentos sin tratamiento.');
  expect(
    screen.getByRole('heading', { name: 'Sin tratamiento' }),
  ).toHaveFocus();
});

it('reconcilia una creación guardada cuya respuesta se perdió', async () => {
  createResult = 'lost-after';
  recoverFails = true;
  mount();
  await click('Nuevo tratamiento');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Rodilla' },
  });
  await click('Crear tratamiento');
  await screen.findByText(/No se pudo comprobar el cambio/);
  expect(
    screen.getByRole('button', { name: 'Crear tratamiento' }),
  ).toBeDisabled();
  recoverFails = false;
  await click('Comprobar el cambio');
  expect(await screen.findByRole('link', { name: 'Rodilla' })).toBeVisible();
  expect(
    requests.filter(({ path, body }) => path === 'treatments/' && body),
  ).toHaveLength(1);
});

it('conserva el identificador si se reintenta una creación no confirmada', async () => {
  createResult = 'lost-before';
  recoverFails = true;
  mount();
  await click('Nuevo tratamiento');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Rodilla' },
  });
  await click('Crear tratamiento');
  await screen.findByText(/No se pudo comprobar el cambio/);
  expect(
    screen.getByRole('button', { name: 'Comprobar el cambio' }),
  ).toHaveFocus();
  recoverFails = false;
  await click('Comprobar el cambio');
  await screen.findByText(/Aún no se encontró el tratamiento/);
  expect(screen.getByLabelText('Nombre del tratamiento')).toHaveFocus();
  await click('Crear tratamiento');
  await screen.findByRole('link', { name: 'Rodilla' });
  const keys = requests.flatMap(({ body }) =>
    body?.operation_id ? [body.operation_id] : [],
  );
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
});

it('recarga el nombre y su versión al detectar un cambio concurrente', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  mount(groupRoute);
  await click('Cambiar nombre');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Mi cambio' },
  });
  group = { id, name: 'Otra sesión', version: 2, color: 'neutral' };
  await click('Guardar nombre');
  await screen.findByRole('heading', { name: 'Otra sesión' });
  expect(screen.getByLabelText('Nombre del tratamiento')).toHaveValue(
    'Mi cambio',
  );
  expect(
    requests.filter(({ path, body }) => path === detail && body),
  ).toHaveLength(1);
  await click('Guardar nombre');
  await screen.findByRole('heading', { name: 'Mi cambio' });
  expect(
    requests
      .filter(({ path, body }) => path === detail && body)
      .map(({ body }) => body?.version),
  ).toEqual([1, 2]);
});

it('recupera la primera página si otra sesión reduce de nuevo el listado', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  linked = true;
  alsoShrink = true;
  documentsOverride = Array.from({ length: 40 }, (_, index) => ({
    ...documentRecord,
    title: `Documento ficticio ${index}`,
    id: `30000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
  })).concat(documentRecord);
  mount(`${groupRoute}?pagina=3`);
  await click('Quitar Radiografía ficticia del tratamiento');
  await waitFor(() =>
    expect(screen.getByLabelText('Ruta actual')).toHaveTextContent(
      new RegExp(`${groupRoute}$`),
    ),
  );
  expect(
    await screen.findByRole('heading', { name: 'Documento ficticio 0' }),
  ).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('descarta una respuesta privada de la cuenta anterior aunque el transporte ignore el aborto', async () => {
  group = { id, name: 'Rodilla privada', version: 1, color: 'neutral' };
  linked = true;
  let release = () => {};
  detailHold = new Promise<void>((resolve) => {
    release = resolve;
  });
  mount(groupRoute);
  await waitFor(() =>
    expect(requests.some(({ path }) => path === detail)).toBe(true),
  );
  account = 2;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('alert');
  await act(async () => release());
  expect(screen.queryByText('Rodilla privada')).toBeNull();
  expect(screen.queryByText('Radiografía ficticia')).toBeNull();
});

it('retira datos y el borrador al abandonar la página', async () => {
  group = { id, name: 'Rodilla privada', version: 1, color: 'neutral' };
  linked = true;
  mount(groupRoute);
  await click('Cambiar nombre');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Borrador privado' },
  });
  fireEvent(window, new Event('pagehide'));
  expect(screen.queryByText('Rodilla privada')).toBeNull();
  expect(screen.queryByText('Radiografía ficticia')).toBeNull();
  expect(screen.queryByDisplayValue('Borrador privado')).toBeNull();
});

it('elige color en el alta, lo edita desde el detalle y restablece el neutro', async () => {
  mount();
  await click('Nuevo tratamiento');
  expect(screen.getByLabelText('Nombre del tratamiento')).toHaveFocus();
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Rodilla' },
  });
  const createColor = screen.getByRole('button', { name: /Elegir color/ });
  expect(createColor).toHaveAttribute('data-treatment-color', 'neutral');
  await click(/Elegir color/);
  expect(screen.getByRole('button', { name: 'Azul' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Neutro' })).toBeNull();
  await click('Azul');
  expect(createColor).toHaveFocus();
  expect(createColor).toHaveAttribute('data-treatment-color', 'blue');
  expect(screen.queryByRole('group', { name: 'Paleta de colores' })).toBeNull();
  expect(requests.filter(({ body }) => body)).toHaveLength(0);
  await click('Crear tratamiento');
  let tile = await screen.findByRole('link', { name: 'Rodilla' });
  expect(tile).toHaveAttribute('data-treatment-color', 'blue');
  fireEvent.click(tile);

  await click(/Cambiar color/);
  const editColor = screen.getByRole('button', { name: /Cambiar color/ });
  const option = screen.getByRole('button', { name: 'Neutro' });
  expect(editColor).toHaveAttribute('data-treatment-color', 'blue');
  expect(option).toHaveFocus();
  fireEvent.keyDown(option, { key: 'Escape' });
  expect(editColor).toHaveFocus();
  expect(
    requests.filter(({ path }) => path === `${detail}color/`),
  ).toHaveLength(0);

  await click(/Cambiar color/);
  expect(screen.queryByRole('button', { name: 'Guardar color' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Azul' })).toBeNull();
  await click('Neutro');
  await waitFor(() => expect(editColor).toHaveFocus());
  expect(editColor).toHaveAttribute('data-treatment-color', 'neutral');
  expect(
    requests.filter(({ path }) => path === `${detail}color/`),
  ).toHaveLength(1);
  await click('Tratamientos', 'link');
  tile = await screen.findByRole('link', { name: 'Rodilla' });
  expect(tile).toHaveAttribute('data-treatment-color', 'neutral');
});

it('recupera el alta con el color actual si otra sesión la recoloreó', async () => {
  createResult = 'lost-after';
  alternativeColor = 'green';
  mount();
  await click('Nuevo tratamiento');
  fireEvent.change(screen.getByLabelText('Nombre del tratamiento'), {
    target: { value: 'Rodilla' },
  });
  await click(/Elegir color/);
  await click('Azul');
  await click('Crear tratamiento');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Su color guardado es Verde',
  );
  expect(await screen.findByRole('link', { name: 'Rodilla' })).toHaveAttribute(
    'data-treatment-color',
    'green',
  );
  expect(
    screen.queryByRole('button', { name: 'Crear tratamiento' }),
  ).toBeNull();
  expect(requests.filter(({ body }) => body)).toHaveLength(1);
  await click('Abrir Rodilla para cambiar su color', 'link');
  expect(
    await screen.findByRole('button', { name: /Cambiar color.*Verde/ }),
  ).toBeVisible();
});

it('bloquea tras fallar la consulta de un conflicto y exige una nueva elección', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  mount(groupRoute);
  await click(/Cambiar color/);
  group = { id, name: 'Rodilla', version: 2, color: 'green' };
  colorAfterRead = 'coral';
  detailReadsUntilFailure = 0;
  await click('Azul');
  const check = await screen.findByRole('button', {
    name: 'Comprobar el cambio',
  });
  expect(check).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Azul' })).toBeDisabled();
  const writes = () =>
    requests.filter(({ path, body }) => path === `${detail}color/` && body);
  expect(writes()).toHaveLength(1);
  fireEvent.click(check);
  await screen.findByRole('button', { name: /Cambiar color.*Coral/ });
  expect(
    screen.queryByRole('button', { name: /Cambiar color.*Verde/ }),
  ).toBeNull();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Se comprobó el color guardado.',
  );
  expect(screen.getByRole('button', { name: 'Azul' })).toHaveFocus();
  expect(writes()).toHaveLength(1);
  await click('Azul');
  const trigger = await screen.findByRole('button', {
    name: /Cambiar color.*Azul/,
  });
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(writes().map(({ body }) => body?.version)).toEqual([1, 3]);
});

it('muestra el color comprobado si falla la actualización posterior del detalle', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  mount(groupRoute);
  await click(/Cambiar color/);
  group = { id, name: 'Rodilla', version: 2, color: 'green' };
  detailReadsUntilFailure = 1;
  await click('Azul');
  const retry = await screen.findByRole('button', {
    name: 'Consultar de nuevo',
  });
  expect(retry).toHaveFocus();
  expect(
    screen.getByRole('button', { name: /Cambiar color.*Verde/ }),
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Azul' })).toBeDisabled();
  fireEvent.click(retry);
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Azul' })).toHaveFocus(),
  );
  expect(requests.filter(({ body }) => body)).toHaveLength(1);
  await click('Azul');
  expect(
    requests.filter(({ body }) => body).map(({ body }) => body?.version),
  ).toEqual([1, 2]);
});

it('comprueba el color guardado cuando se pierde la respuesta de edición', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  colorWrite = 'lost-after';
  mount(groupRoute);
  await click(/Cambiar color/);
  await click('Violeta');
  expect(await screen.findByText('El cambio está guardado.')).toBeVisible();
  const trigger = await screen.findByRole('button', {
    name: /Cambiar color.*Violeta/,
  });
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(requests.filter(({ body }) => body)).toHaveLength(1);
});

it('devuelve el foco al color elegido si se rechaza el guardado', async () => {
  group = { id, name: 'Rodilla', version: 1, color: 'neutral' };
  let release = () => {};
  colorDenial = new Promise<void>((resolve) => {
    release = resolve;
  });
  mount(groupRoute);
  await click(/Cambiar color/);
  const selected = screen.getByRole('button', { name: 'Azul' });
  selected.focus();
  fireEvent.click(selected);
  await waitFor(() => expect(selected).toBeDisabled());
  fireEvent.click(selected);
  await act(async () => release());
  expect(screen.getByRole('alert')).toHaveTextContent('Vuelve a intentar');
  expect(selected).toHaveFocus();
  expect(
    screen.getByRole('button', { name: /Cambiar color.*Neutro/ }),
  ).toBeVisible();
  expect(requests.filter(({ body }) => body)).toHaveLength(1);
});

it.each([0, 2])(
  'retira la paleta de color al revalidar la sesión como %s',
  async (newAccount) => {
    group = { id, name: 'Rodilla privada', version: 1, color: 'neutral' };
    mount(groupRoute);
    await click(/Cambiar color/);
    expect(screen.getByRole('button', { name: 'Violeta' })).toBeVisible();
    account = newAccount;
    fireEvent(window, new Event('focus'));
    if (newAccount === 0)
      await screen.findByRole('button', { name: 'Iniciar sesión' });
    else
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No disponible',
      );
    expect(screen.queryByText('Rodilla privada')).toBeNull();
    expect(
      screen.queryByRole('group', { name: 'Paleta de colores' }),
    ).toBeNull();
    expect(requests.filter(({ body }) => body)).toHaveLength(0);
  },
);

it('retira la paleta privada al abandonar la página', async () => {
  group = { id, name: 'Rodilla privada', version: 1, color: 'neutral' };
  mount(groupRoute);
  await click(/Cambiar color/);
  expect(screen.getByRole('button', { name: 'Violeta' })).toBeVisible();
  fireEvent(window, new Event('pagehide'));
  expect(screen.queryByRole('group', { name: 'Paleta de colores' })).toBeNull();
  expect(screen.queryByText('Rodilla privada')).toBeNull();
  expect(requests.filter(({ body }) => body)).toHaveLength(0);
});
