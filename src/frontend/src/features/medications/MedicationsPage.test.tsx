import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import { type Medication } from './api';

const medUrl = '/api/history/medications/';
const groupsUrl = '/api/history/treatments/';
const identifier = (index: number) =>
  `10000000-0000-0000-0000-${String(index).padStart(12, '0')}`;
const group = {
  id: identifier(1),
  name: 'Control ficticio',
  color: 'neutral',
  version: 1,
  document_count: 0,
};
const row = {
  id: identifier(30),
  name: 'Producto ficticio',
  version: 1,
  treatment: { id: group.id, name: group.name },
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
const failure = (code: string, status = 503) =>
  json({ code, message: 'Error ficticio' }, status);
const dataPage = (path: string, page: number, items: unknown[]) => ({
  results: items.slice((page - 1) * 20, page * 20),
  count: items.length,
  previous: page > 1 ? `${path}?page=${page - 1}` : null,
  next: page * 20 < items.length ? `${path}?page=${page + 1}` : null,
});

type Fields = {
  name: string;
  treatment_id: string | null;
  operation_id?: string;
  version?: number;
};
let account: number;
let medications: Medication[];
let treatments: (typeof group)[];
let write: (body: Fields, url: string) => Response | Promise<Response>;
let readList: (
  list: ReturnType<typeof dataPage>,
) => Response | Promise<Response>;
let recover: () => Response;
let lookupGroups: (() => Response) | undefined;
let receipts: Set<string>;
let readDeletion: (id: string) => Response | Promise<Response>;
let remove: (id: string, version: number) => Response | Promise<Response>;
let readCsrf: (signal?: AbortSignal | null) => Response | Promise<Response>;

beforeEach(() => {
  account = 1;
  medications = [row];
  treatments = [group];
  readList = (list) =>
    list.previous && !list.results.length
      ? failure('invalid_page', 404)
      : json(list);
  recover = () => failure('not_found', 404);
  lookupGroups = undefined;
  readCsrf = () => json({ csrf_token: 'ficticio' });
  receipts = new Set();
  readDeletion = (id) => {
    const medication = medications.find((item) => item.id === id);
    if (medication) return json({ deleted: false, medication });
    return receipts.has(id)
      ? json({ deleted: true })
      : failure('not_found', 404);
  };
  remove = (id, version) => {
    const medication = medications.find((item) => item.id === id);
    if (!medication) return failure('not_found', 404);
    if (medication.version !== version) return failure('version_conflict', 409);
    medications = medications.filter((item) => item.id !== id);
    receipts.add(id);
    return new Response(null, { status: 204 });
  };
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    },
  });
  write = (body, url) => {
    const treatment = treatments.find(
      (entry) => entry.id === body.treatment_id,
    );
    if (body.treatment_id !== null && !treatment)
      return failure('validation_error', 400);
    const saved = {
      id: url === medUrl ? identifier(101) : row.id,
      name: body.name,
      version: (body.version ?? 0) + 1,
      treatment: treatment ? { id: treatment.id, name: treatment.name } : null,
    };
    medications = [
      saved,
      ...medications.filter((entry) => entry.id !== saved.id),
    ];
    return json(saved, url === medUrl ? 201 : 200);
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit) => {
      if (input === '/api/auth/csrf/') return readCsrf(init.signal);
      if (input === '/api/auth/session/')
        return json({ authenticated: account !== 0 });
      if (input === '/api/auth/me/')
        return json({ id: account, email: 'ficticio@example.test' });
      if (input === '/api/profile/') return json(profileFixture());
      if (input === `${medUrl}summary/`) {
        const names = [
          ...new Set([
            ...medications.map((item) => item.name),
            'Declaración ficticia',
          ]),
        ];
        return json({
          count: names.length,
          names: names.slice(0, 3),
          state: 'provided',
        });
      }
      if (input.startsWith(medUrl) && input.endsWith('/deletion/')) {
        const id = input.slice(medUrl.length).split('/')[0];
        if (init.method === 'POST') {
          const { version } = JSON.parse(String(init.body)) as {
            version: number;
          };
          return remove(id, version);
        }
        return readDeletion(id);
      }
      if (input.startsWith(medUrl) && init.method === 'POST')
        return write(JSON.parse(String(init.body)) as Fields, input);
      if (input.startsWith(`${medUrl}creation/`)) return recover();
      const url = new URL(input, window.location.origin);
      const page = Number(url.searchParams.get('page') ?? '1');
      if (url.pathname === medUrl)
        return readList(dataPage(medUrl, page, medications));
      if (url.pathname === groupsUrl)
        return (
          lookupGroups?.() ??
          json({
            ...dataPage(groupsUrl, page, treatments),
            unassigned_count: 0,
          })
        );
      if (url.pathname === `${medUrl}${row.id}/`) return json(medications[0]);
      throw new Error(input);
    }),
  );
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function BrowserHistory() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => void navigate(-1)}>
        Atrás del navegador
      </button>
      <button type="button" onClick={() => void navigate(1)}>
        Adelante del navegador
      </button>
    </>
  );
}

function mount(path = '/medicamentos') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
      <BrowserHistory />
    </MemoryRouter>,
  );
}

async function openEditor(editing = false) {
  const trigger = await screen.findByRole('button', {
    name: editing ? 'Editar medicamento' : 'Registrar medicamento',
  });
  fireEvent.click(trigger);
  const name = screen.getByRole('textbox', { name: 'Nombre del medicamento' });
  await screen.findByRole('option', { name: group.name });
  return {
    name,
    trigger,
    select: screen.getByRole('combobox', { name: 'Tratamiento (opcional)' }),
  };
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar medicamento' }));
}

async function openDeletion() {
  const trigger = await screen.findByRole('button', {
    name: 'Eliminar medicamento',
  });
  fireEvent.click(trigger);
  const dialog = screen.getByRole('alertdialog', {
    name: 'Eliminar medicamento',
  });
  return {
    trigger,
    dialog,
    cancel: within(dialog).getByRole('button', { name: 'Cancelar' }),
  };
}

function confirmDeletion(dialog: HTMLElement) {
  fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
}

it('cancela con botón o Escape, y al confirmar actualiza el listado y ambos espacios de Inicio', async () => {
  const send = vi.fn(remove);
  remove = send;
  mount();
  const { trigger, dialog, cancel } = await openDeletion();
  expect(cancel).toHaveFocus();
  expect(dialog).toHaveAccessibleDescription(
    `Se eliminará la ficha de ${row.name} del tratamiento ${group.name}. Su programación se retirará de Calendario. Las tomas registradas seguirán disponibles. Esta acción es definitiva.`,
  );
  fireEvent.click(cancel);
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  fireEvent(
    screen.getByRole('alertdialog'),
    new Event('cancel', { cancelable: true }),
  );
  expect(trigger).toHaveFocus();
  expect(send).not.toHaveBeenCalled();

  confirmDeletion((await openDeletion()).dialog);
  expect(await screen.findByText('0 medicamentos registrados')).toBeVisible();
  expect(screen.getByText('Medicamento eliminado.')).toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(send).toHaveBeenCalledExactlyOnceWith(row.id, 1);
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const card = await screen.findByRole('link', { name: 'Medicamentos' });
  expect(await within(card).findByText('1')).toBeVisible();
  const panel = screen.getByRole('region', { name: 'Medicamentos' });
  expect(within(panel).getByRole('listitem')).toHaveTextContent(
    'Declaración ficticia',
  );
  expect(within(panel).queryByText(row.name)).toBeNull();
});

it('vuelve a una página válida después de un 503 y conserva el anuncio de eliminación', async () => {
  medications = [
    ...Array.from({ length: 20 }, (_, index) => ({
      ...row,
      name: `Ficticio ${index + 1}`,
      id: identifier(index + 200),
    })),
    row,
  ];
  const read = readList;
  let failed = false;
  readList = (list) => {
    if (list.previous && !list.results.length && !failed) {
      failed = true;
      return failure('unavailable');
    }
    return read(list);
  };
  mount();
  fireEvent.click(
    await screen.findByRole('link', { name: 'Página siguiente' }),
  );
  confirmDeletion((await openDeletion()).dialog);
  expect(
    await screen.findByText('No se pudieron consultar tus medicamentos.'),
  ).toBeVisible();
  expect(screen.getByText('Medicamento eliminado.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
  expect(await screen.findByText('20 medicamentos registrados')).toBeVisible();
  expect(screen.getByText('Medicamento eliminado.')).toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(screen.queryByText(row.name)).toBeNull();
});

it('acota una escritura y una consulta bloqueadas y luego confirma sin reenviar', async () => {
  const removeRow = remove;
  const send = vi.fn((id: string, version: number) => {
    removeRow(id, version);
    return new Promise<Response>(() => {});
  });
  remove = send;
  const read = readDeletion;
  const check = vi
    .fn(read)
    .mockImplementationOnce(() => new Promise<Response>(() => {}));
  readDeletion = check;
  mount();
  const { dialog } = await openDeletion();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  confirmDeletion(dialog);
  await act(async () => vi.advanceTimersByTimeAsync(15000));
  expect(check).toHaveBeenCalledExactlyOnceWith(row.id);
  await act(async () => vi.advanceTimersByTimeAsync(15000));
  const retry = within(dialog).getByRole('button', {
    name: 'Comprobar eliminación',
  });
  expect(retry).toHaveFocus();
  expect(screen.getByText('1 medicamento registrado')).toBeVisible();
  expect(screen.queryByText('Medicamento eliminado.')).toBeNull();
  vi.useRealTimers();
  fireEvent.click(retry);
  expect(await screen.findByText('0 medicamentos registrados')).toBeVisible();
  expect(send).toHaveBeenCalledExactlyOnceWith(row.id, 1);
  expect(check).toHaveBeenCalledTimes(2);
});

it('libera el diálogo si la renovación CSRF queda pendiente, sin reenviar el borrado', async () => {
  const send = vi.fn(() => failure('csrf_failed', 403));
  const check = vi.fn(readDeletion);
  remove = send;
  readDeletion = check;
  mount();
  const { dialog, cancel } = await openDeletion();
  const renew = vi.fn<typeof readCsrf>(() => new Promise<Response>(() => {}));
  readCsrf = renew;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  confirmDeletion(dialog);
  await act(async () => vi.advanceTimersByTimeAsync(0));
  expect(cancel).toBeDisabled();
  expect(renew).toHaveBeenCalledOnce();
  await act(async () => vi.advanceTimersByTimeAsync(15000));
  expect(renew.mock.calls[0][0]?.aborted).toBe(true);
  expect(cancel).toBeEnabled();
  expect(cancel).toHaveFocus();
  expect(within(dialog).getByRole('alert')).toHaveTextContent('Error ficticio');
  expect(screen.getByText('1 medicamento registrado')).toBeVisible();
  expect(screen.queryByText('Medicamento eliminado.')).toBeNull();
  expect(send).toHaveBeenCalledOnce();
  expect(check).not.toHaveBeenCalled();
  fireEvent.click(cancel);
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('descarta la recuperación de página después de salir y volver con Atrás', async () => {
  medications = [
    ...Array.from({ length: 40 }, (_, index) => ({
      ...row,
      name: `Ficticio ${index + 1}`,
      id: identifier(index + 200),
    })),
    row,
  ];
  mount('/medicamentos?pagina=3');
  confirmDeletion((await openDeletion()).dialog);
  expect(await screen.findByText('Página 2 de 2')).toBeVisible();
  expect(screen.getByText('Medicamento eliminado.')).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  await screen.findByRole('link', { name: 'Medicamentos' });
  medications = medications.slice(0, 20);
  fireEvent.click(screen.getByRole('button', { name: 'Atrás del navegador' }));
  expect(
    await screen.findByText('Esta página no está disponible.'),
  ).toBeVisible();
  expect(screen.queryByText('Medicamento eliminado.')).toBeNull();
});

it('exige confirmar de nuevo sobre la versión vigente y trata un 404 como indeterminado', async () => {
  const send = vi.fn(remove);
  remove = send;
  mount();
  const { dialog } = await openDeletion();
  medications = [
    { ...row, name: 'Cambio concurrente', treatment: null, version: 2 },
  ];
  confirmDeletion(dialog);
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    'La ficha sigue disponible',
  );
  expect(dialog).toHaveAccessibleDescription(
    /^Se eliminará la ficha de Cambio concurrente\./,
  );
  expect(send).toHaveBeenCalledExactlyOnceWith(row.id, 1);
  medications = [];
  confirmDeletion(dialog);
  expect(
    await within(dialog).findByText(
      'La ficha ya no está disponible. No se pudo confirmar su eliminación.',
    ),
  ).toBeVisible();
  expect(send).toHaveBeenLastCalledWith(row.id, 2);
  expect(screen.queryByText('Medicamento eliminado.')).toBeNull();
  expect(within(dialog).queryByRole('button', { name: 'Eliminar' })).toBeNull();
});

it('descarta la confirmación tardía cuando el usuario cambia de pantalla', async () => {
  let complete: (response: Response) => void = () => {};
  remove = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        complete = resolve;
      }),
  );
  mount('/inicio');
  fireEvent.click(await screen.findByRole('link', { name: 'Medicamentos' }));
  confirmDeletion((await openDeletion()).dialog);
  await waitFor(() => expect(remove).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByRole('button', { name: 'Atrás del navegador' }));
  const card = await screen.findByRole('link', { name: 'Medicamentos' });
  await act(async () => complete(new Response(null, { status: 204 })));
  fireEvent.click(card);
  expect(await screen.findByText('1 medicamento registrado')).toBeVisible();
  expect(screen.queryByText('Medicamento eliminado.')).toBeNull();
});

it('impide repetir un alta eliminada y permite abrir un formulario nuevo', async () => {
  write = () => Promise.reject(new TypeError('Conexión interrumpida'));
  recover = () => failure('medication_deleted', 410);
  mount();
  const { name } = await openEditor();
  fireEvent.change(name, { target: { value: 'Producto eliminado' } });
  save();
  const close = await screen.findByRole('button', {
    name: 'Cerrar formulario',
  });
  expect(close).toHaveFocus();
  expect(
    screen.queryByRole('button', { name: 'Guardar medicamento' }),
  ).toBeNull();
  fireEvent.click(close);
  expect((await openEditor()).name).toHaveValue('');
});

it('lista fichas propias y enlaza al tratamiento con foco en el encabezado al abrir', async () => {
  mount();
  const heading = await screen.findByRole('heading', {
    name: 'Medicamentos',
    level: 1,
  });
  expect(heading).toHaveFocus();
  const list = await screen.findByRole('region', {
    name: 'Medicamentos registrados',
  });
  expect(within(list).getByText('1 medicamento registrado')).toBeVisible();
  expect(within(list).getByRole('heading', { name: row.name })).toBeVisible();
  expect(within(list).getByRole('link', { name: group.name })).toHaveAttribute(
    'href',
    `/historial/tratamientos/${group.id}`,
  );
});

it('distingue error, vacío y falta de tratamientos', async () => {
  medications = [];
  treatments = [];
  readList = () => failure('unavailable');
  mount();
  expect(
    await screen.findByText('No se pudieron consultar tus medicamentos.'),
  ).toBeVisible();
  expect(screen.queryByText(/Todavía no tienes medicamentos/)).toBeNull();
  readList = (list) => json(list);
  fireEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
  expect(
    await screen.findByText('Todavía no tienes medicamentos registrados'),
  ).toBeVisible();
  lookupGroups = () => failure('unavailable');
  fireEvent.click(
    screen.getByRole('button', { name: 'Registrar medicamento' }),
  );
  expect(
    await screen.findByText('No se pudieron consultar tus tratamientos.'),
  ).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Historial' })).toBeNull();
  lookupGroups = undefined;
  fireEvent.click(
    screen.getByRole('button', { name: 'Consultar tratamientos de nuevo' }),
  );
  expect(
    await screen.findByRole('link', { name: 'Historial' }),
  ).toHaveAttribute('href', '/historial');
  expect(
    screen.getByRole('button', { name: 'Guardar medicamento' }),
  ).toBeEnabled();
  const name = screen.getByRole('textbox', { name: 'Nombre del medicamento' });
  fireEvent.change(name, { target: { value: 'Producto sin vínculo' } });
  save();
  expect(await screen.findByText('1 medicamento registrado')).toBeVisible();
  const list = screen.getByRole('region', {
    name: 'Medicamentos registrados',
  });
  expect(within(list).getByText('1 medicamento registrado')).toBeVisible();
  expect(within(list).getByText('Sin tratamiento')).toBeVisible();
});

it('actualiza el total de fichas y los dos espacios de Inicio tras un alta sin tratamiento', async () => {
  const view = mount();
  const { name, select } = await openEditor();
  expect(select).toHaveValue('');
  const normalWrite = write;
  write = () => failure('validation_error', 400);
  fireEvent.change(name, { target: { value: 'Producto nuevo' } });
  save();
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(screen.getByText('1 medicamento registrado')).toBeVisible();
  write = normalWrite;
  save();
  expect(await screen.findByText('2 medicamentos registrados')).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const card = await screen.findByRole('link', { name: 'Medicamentos' });
  expect(await within(card).findByText('3')).toBeVisible();
  const panel = screen.getByRole('region', { name: 'Medicamentos' });
  expect(
    within(panel)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Producto nuevo', row.name, 'Declaración ficticia']);
  view.unmount();
  mount('/inicio');
  expect(await screen.findByText('Producto nuevo')).toBeVisible();
});

it('agrega y quita el tratamiento de la misma ficha', async () => {
  medications = [{ ...row, treatment: null }];
  mount();
  expect(await screen.findByText('Sin tratamiento')).toBeVisible();
  let editor = await openEditor(true);
  fireEvent.change(editor.select, { target: { value: group.id } });
  save();
  expect(await screen.findByRole('link', { name: group.name })).toBeVisible();
  editor = await openEditor(true);
  expect(editor.select).toHaveValue(group.id);
  fireEvent.change(editor.select, { target: { value: '' } });
  save();
  await screen.findByText('Medicamento actualizado.');
  const refreshed = screen.getByRole('region', {
    name: 'Medicamentos registrados',
  });
  expect(within(refreshed).getByText('Sin tratamiento')).toBeVisible();
  expect(screen.getByText('1 medicamento registrado')).toBeVisible();
  expect(
    screen.queryByRole('link', { name: group.name }),
  ).not.toBeInTheDocument();
});

it('registra con un tratamiento de la segunda página y conserva la selección al volver', async () => {
  medications = [];
  treatments = [
    group,
    ...Array.from({ length: 20 }, (_, i) => ({
      ...group,
      id: identifier(i + 2),
      name: `Contexto ${i + 2}`,
    })),
  ];
  mount();
  const { name, trigger } = await openEditor();
  expect(name).toHaveFocus();
  fireEvent.change(name, {
    target: { value: '\u0085\ufeffNombre ficticio\u0085' },
  });
  expect(
    screen.getByRole('button', { name: 'Guardar medicamento' }),
  ).toBeEnabled();
  fireEvent.click(
    screen.getByRole('button', { name: 'Tratamientos siguientes' }),
  );
  const last = await screen.findByRole('option', { name: 'Contexto 21' });
  expect(last).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox'), {
    target: { value: identifier(21) },
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Tratamientos anteriores' }),
  );
  await screen.findByRole('option', { name: group.name });
  expect(screen.getByRole('combobox')).toHaveValue(identifier(21));
  save();
  expect(await screen.findByText('Medicamento registrado.')).toBeVisible();
  const saved = await screen.findByRole('heading', { name: /Nombre ficticio/ });
  expect(saved.textContent).toBe('\ufeffNombre ficticio');
  expect(screen.getByRole('link', { name: 'Contexto 21' })).toHaveAttribute(
    'href',
    `/historial/tratamientos/${identifier(21)}`,
  );
  expect(trigger).toHaveFocus();
});

it('edita y devuelve el foco al control de la ficha tras actualizarla', async () => {
  const next = { ...group, id: identifier(2), name: 'Segundo tratamiento' };
  treatments.push(next);
  const view = mount();
  const { name, select, trigger } = await openEditor(true);
  expect(select).toHaveValue(group.id);
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  const editName = screen.getByRole('textbox', {
    name: 'Nombre del medicamento',
  });
  expect(editName).toHaveValue(row.name);
  expect(name).not.toBeInTheDocument();
  await screen.findByRole('option', { name: next.name });
  fireEvent.change(editName, { target: { value: 'Producto corregido' } });
  fireEvent.change(screen.getByRole('combobox'), {
    target: { value: next.id },
  });
  save();
  expect(await screen.findByText('Medicamento actualizado.')).toBeVisible();
  expect(
    await screen.findByRole('heading', { name: 'Producto corregido' }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Editar medicamento' }),
  ).toHaveFocus();
  view.unmount();
  mount();
  expect(await screen.findByRole('link', { name: next.name })).toBeVisible();
});

it('conserva la clave al reintentar un alta ausente y permite corregir un rechazo', async () => {
  medications = [];
  const normalWrite = write;
  const operationIds: (string | undefined)[] = [];
  write = (body, url) => {
    operationIds.push(body.operation_id);
    if (operationIds.length === 1) throw new TypeError('Respuesta perdida');
    if (operationIds.length === 2) {
      return json(
        {
          code: 'validation_error',
          message: 'Revisa los campos indicados.',
          errors: { name: ['Ya registraste este nombre en el tratamiento.'] },
        },
        400,
      );
    }
    return normalWrite(body, url);
  };
  recover = () => failure('unavailable');
  mount();
  const { name, select } = await openEditor();
  fireEvent.change(name, { target: { value: 'Alfa ficticio' } });
  fireEvent.change(select, { target: { value: group.id } });
  save();
  const check = await screen.findByRole('button', {
    name: 'Comprobar guardado',
  });
  await waitFor(() => expect(check).toBeEnabled());
  expect(check).toHaveFocus();
  expect(operationIds).toHaveLength(1);
  recover = () => failure('not_found', 404);
  fireEvent.click(check);
  expect(
    await screen.findByText(/Aún no se encontró el medicamento/),
  ).toBeVisible();
  expect(name).toBeDisabled();
  save();
  expect(
    await screen.findByText('Ya registraste este nombre en el tratamiento.'),
  ).toBeVisible();
  expect(name).toBeEnabled();
  expect(select).toBeEnabled();
  expect(operationIds).toHaveLength(2);
  expect(operationIds[0]).toBeTruthy();
  expect(operationIds[0]).toBe(operationIds[1]);
  fireEvent.change(name, { target: { value: 'Alfa corregido' } });
  save();
  expect(
    await screen.findByRole('heading', { name: 'Alfa corregido' }),
  ).toBeVisible();
  expect(operationIds).toHaveLength(3);
  expect(operationIds[2]).not.toBe(operationIds[1]);
});

it('confirma el nombre normalizado al recuperar un alta guardada cuya respuesta se perdió', async () => {
  medications = [];
  write = (body) => {
    medications = [{ ...row, name: body.name }];
    return failure('unavailable');
  };
  recover = () => json(medications[0]);
  mount();
  const { name, select } = await openEditor();
  fireEvent.change(name, { target: { value: '\u0085\ufeff' } });
  fireEvent.change(select, { target: { value: group.id } });
  save();
  expect(await screen.findByText('Medicamento registrado.')).toBeVisible();
  const list = await screen.findByRole('region', {
    name: 'Medicamentos registrados',
  });
  expect(within(list).getByRole('heading', { level: 2 }).textContent).toBe(
    '\ufeff',
  );
});

it('conserva opciones con un nombre compuesto solo por U+FEFF', async () => {
  treatments.push({ ...group, id: identifier(2), name: '\ufeff' });
  mount();
  const { select } = await openEditor();
  expect(
    Array.from((select as HTMLSelectElement).options).some(
      (option) => option.value === identifier(2),
    ),
  ).toBe(true);
});

it('recupera un alta con cambios posteriores y permite editar la ficha vigente', async () => {
  medications = [];
  const normalWrite = write;
  write = (body, url) => {
    if (url === medUrl) {
      medications = [{ ...row, name: 'Guardado y corregido', version: 2 }];
      return failure('unavailable');
    }
    expect(url).toBe(`${medUrl}${row.id}/`);
    expect(body.version).toBe(2);
    return normalWrite(body, url);
  };
  recover = () => json(medications[0]);
  mount();
  const { name, select } = await openEditor();
  fireEvent.change(name, { target: { value: 'Nombre enviado' } });
  fireEvent.change(select, { target: { value: group.id } });
  save();
  expect(
    await screen.findByText(/Se encontró el medicamento guardado/),
  ).toBeVisible();
  expect(
    screen.getByRole('form', { name: 'Editar medicamento' }),
  ).toBeVisible();
  expect(name).toHaveValue('Guardado y corregido');
  expect(
    await screen.findByRole('heading', { name: 'Guardado y corregido' }),
  ).toBeVisible();
  fireEvent.change(name, { target: { value: 'Nombre final' } });
  save();
  expect(
    await screen.findByRole('heading', { name: 'Nombre final' }),
  ).toBeVisible();
  expect(medications).toHaveLength(1);
});

it('recarga el estado vigente tras un conflicto de edición', async () => {
  const normalWrite = write;
  write = (body, url) => {
    if (body.version === 1) {
      medications = [{ ...row, name: '\ufeffCambio concurrente', version: 2 }];
      return failure('version_conflict', 409);
    }
    expect(body.version).toBe(2);
    return normalWrite(body, url);
  };
  mount();
  const { name } = await openEditor(true);
  fireEvent.change(name, {
    target: { value: 'Cambio de la pestaña anterior' },
  });
  save();
  expect(await screen.findByText(/Se comprobó el estado actual/)).toBeVisible();
  expect(name).toHaveValue('\ufeffCambio concurrente');
  expect(
    await screen.findByRole('heading', { name: /Cambio concurrente/ }),
  ).toBeVisible();
  fireEvent.change(name, { target: { value: '\u0085Producto revisado' } });
  save();
  expect(
    await screen.findByRole('heading', { name: 'Producto revisado' }),
  ).toBeVisible();
});

it('permite paginación y Atrás y Adelante sin mezclar páginas', async () => {
  medications = Array.from({ length: 21 }, (_, index) => ({
    ...row,
    id: identifier(index),
    name: `Página ficha ${index + 1}`,
  }));
  mount();
  fireEvent.click(
    await screen.findByRole('link', { name: 'Página siguiente' }),
  );
  await screen.findByText('Página ficha 21');
  expect(screen.queryByText('Página ficha 1')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Atrás del navegador' }));
  await screen.findByText('Página ficha 1');
  fireEvent.click(
    screen.getByRole('button', { name: 'Adelante del navegador' }),
  );
  await screen.findByText('Página ficha 21');
});

it('al registrar desde la página dos anuncia el guardado en la primera página una sola vez', async () => {
  medications = Array.from({ length: 21 }, (_, index) => ({
    ...row,
    id: identifier(index),
    name: `Página ficha ${index + 1}`,
  }));
  mount('/medicamentos?pagina=2');
  expect(await screen.findByText('Página 2 de 2')).toBeVisible();
  const { name, select } = await openEditor();
  fireEvent.change(name, { target: { value: 'Registrado en página dos' } });
  fireEvent.change(select, { target: { value: group.id } });
  save();
  expect(await screen.findByText('Medicamento registrado.')).toHaveAttribute(
    'role',
    'status',
  );
  expect(
    await screen.findByRole('heading', { name: 'Registrado en página dos' }),
  ).toBeVisible();
  expect(screen.getByText('Página 1 de 2')).toBeVisible();
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', { name: 'Registrado en página dos' });
  expect(screen.queryByText('Medicamento registrado.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Atrás del navegador' }));
  await screen.findByText('Página 2 de 2');
  fireEvent.click(
    screen.getByRole('button', { name: 'Adelante del navegador' }),
  );
  await screen.findByRole('heading', { name: 'Registrado en página dos' });
  expect(screen.queryByText('Medicamento registrado.')).not.toBeInTheDocument();
});

it('desvía un acceso directo sin sesión y retira respuestas de un guardado de otra cuenta', async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  write = async () => {
    await pending;
    return json({ ...row, name: 'Guardado anterior' }, 201);
  };
  mount();
  const { name, select } = await openEditor();
  fireEvent.change(name, { target: { value: 'Guardado anterior' } });
  fireEvent.change(select, { target: { value: group.id } });
  save();
  await screen.findByText('Guardando o comprobando el medicamento…');
  account = 2;
  medications = [{ ...row, name: 'Segunda cuenta' }];
  fireEvent(document, new Event('visibilitychange'));
  expect(screen.queryByText('Guardado anterior')).not.toBeInTheDocument();
  await act(async () => release());
  expect(await screen.findByText('Segunda cuenta')).toBeVisible();
  expect(screen.queryByText('Guardado anterior')).not.toBeInTheDocument();
  account = 0;
  fireEvent(window, new Event('focus'));
  await screen.findByRole('heading', { name: /iniciar sesión/i });
});
