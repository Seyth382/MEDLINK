import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import type { Appointment } from './api';

const base = '/api/appointments/';
const firstId = '3c2347be-8e62-49f8-b1dc-a0e96c1a8348';
const nextId = '7d429b03-56ca-4760-abe7-880aa09d6eff';
const fixture = (title: string, id = firstId): Appointment => ({
  id,
  title,
  version: 1,
  local_date: '2027-01-05',
  local_time: null,
  time_zone: 'America/Santiago',
  professional: '',
  location: '',
});
const calls: {
  method: string;
  url: string;
  data?: Record<string, unknown>;
  owner: number;
}[] = [];
let appointments: Appointment[];
const receipts = new Map<string, object>();
let owner: number;
let mode: 'normal' | 'blocked' | 'missing' | 'field' | 'csrf';
let failList: boolean;

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  appointments = [];
  receipts.clear();
  calls.length = 0;
  owner = 1;
  mode = 'normal';
  failList = false;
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
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const data =
        typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ method: init.method ?? 'GET', url, data, owner });
      if (url === '/api/auth/csrf/') return json({ csrf_token: 'ficticio' });
      if (url === '/api/auth/session/')
        return json({ authenticated: owner > 0 });
      if (url === '/api/auth/me/')
        return json({ id: owner, email: `ficticio${owner}@example.test` });
      if (url === '/api/profile/') return json(profileFixture());
      if (url === '/api/history/medications/summary/')
        return json({ count: 0, names: [], state: 'unanswered' });

      const own = owner === 1 ? appointments : [];
      if (url === base + 'summary/') return json({ results: own.slice(0, 3) });
      if (url.startsWith(base + '?page=')) {
        if (failList)
          return json({ code: 'unavailable', message: 'Fallo ficticio' }, 503);
        const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
        const results = own.slice((page - 1) * 20, page * 20);
        if (page > 1 && !results.length)
          return json({ code: 'invalid_page', message: 'Página ausente' }, 404);
        return json({
          count: own.length,
          results,
          next: own.length > page * 20 ? `${base}?page=${page + 1}` : null,
          previous: page > 1 ? `${base}?page=${page - 1}` : null,
        });
      }
      if (url.startsWith(`${base}operations/`)) {
        const receipt = owner === 1 && receipts.get(url.split('/').at(-2)!);
        return receipt
          ? json(receipt)
          : json({ code: 'not_found', message: 'Sin comprobante' }, 404);
      }
      if (!url.startsWith(base) || init.method !== 'POST')
        throw new Error(`Solicitud inesperada: ${url}`);
      if (mode === 'missing') throw new TypeError('respuesta perdida');
      if (mode === 'csrf')
        return json(
          { code: 'csrf_failed', message: 'Renovar protección.' },
          403,
        );
      if (mode === 'field')
        return json(
          {
            code: 'validation_error',
            message: 'Revisa los campos.',
            errors: { local_date: ['Elige una fecha próxima.'] },
          },
          400,
        );
      const action =
        url === base
          ? 'create'
          : url.endsWith('/withdraw/')
            ? 'withdraw'
            : 'edit';
      const id =
        action === 'create' ? firstId : url.replace(base, '').split('/')[0];
      const previous = appointments.find((item) => item.id === id);
      const version = action === 'create' ? 1 : data.version + 1;
      const receipt = {
        operation_id: data.operation_id,
        appointment_id: id,
        action,
        resulting_version: version,
        ambiguity_offset: null,
      };
      if (action !== 'withdraw') {
        const item = {
          ...fixture(data.title, id),
          ...previous,
          ...data,
          version,
        };
        appointments = [
          item,
          ...appointments.filter((existing) => existing.id !== id),
        ];
      } else appointments = appointments.filter((item) => item.id !== id);
      receipts.set(data.operation_id, receipt);
      if (mode === 'blocked') {
        await new Promise((_, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(new TypeError('respuesta perdida')),
          ),
        );
      }
      return json(receipt, action === 'create' ? 201 : 200);
    }),
  );
});

afterEach(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(path = '/consultas') {
  return render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
    </MemoryRouter>,
  );
}

async function start(title = 'Control ficticio desde el formulario') {
  await screen.findByRole('heading', { name: 'Consultas', level: 1 });
  fireEvent.click(screen.getByRole('button', { name: 'Anotar consulta' }));
  fireEvent.change(screen.getByLabelText('Título'), {
    target: { value: title },
  });
  fireEvent.change(screen.getByLabelText('Fecha'), {
    target: { value: '2027-01-05' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar consulta' }));
}

it('abre la agenda directa con perfil incompleto y vuelve a Inicio con la más próxima', async () => {
  mount();
  await start();
  await screen.findByText('Consulta anotada.');
  expect(
    await screen.findByRole('heading', {
      name: 'Control ficticio desde el formulario',
    }),
  ).toBeVisible();
  expect(screen.getByText(/Sin hora/)).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const card = await screen.findByRole('link', { name: 'Próxima consulta' });
  expect(
    await within(card).findByText('Control ficticio desde el formulario'),
  ).toBeVisible();
  expect(
    within(
      screen.getByRole('region', { name: 'Próximas consultas' }),
    ).getByText('Control ficticio desde el formulario'),
  ).toBeVisible();
});

it('distingue el error de lectura de una lista vacía y enfoca un campo rechazado', async () => {
  failList = true;
  mode = 'field';
  mount();
  expect(
    await screen.findByText('No se pudo consultar tu agenda.'),
  ).toBeVisible();
  expect(
    screen.queryByText('Todavía no tienes próximas consultas'),
  ).not.toBeInTheDocument();
  failList = false;
  fireEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
  expect(
    await screen.findByText('Todavía no tienes próximas consultas'),
  ).toBeVisible();
  await start();
  expect(await screen.findByText('Elige una fecha próxima.')).toBeVisible();
  expect(screen.getByLabelText('Fecha')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(screen.getByLabelText('Fecha')).toHaveFocus();
});

it('un reenvío explícito tras comprobar un resultado ausente conserva identidad y valores', async () => {
  mode = 'missing';
  mount();
  await start();
  const retry = await screen.findByRole('button', {
    name: 'Reenviar los mismos datos',
  });
  const sent = calls.find((call) => call.method === 'POST')?.data;
  expect(calls).toContainEqual(
    expect.objectContaining({
      url: `${base}operations/${sent?.operation_id}/`,
      method: 'GET',
    }),
  );
  mode = 'normal';
  fireEvent.click(retry);
  await screen.findByText('Consulta anotada.');
  expect(
    calls.filter((call) => call.method === 'POST').map((call) => call.data),
  ).toEqual([sent, sent]);
  expect(appointments).toHaveLength(1);
});

it('si el reenvío recibe un rechazo de CSRF, conserva el primer envío hasta comprobarlo', async () => {
  mode = 'missing';
  mount();
  await start('Control ficticio confirmado después');
  const retry = await screen.findByRole('button', {
    name: 'Reenviar los mismos datos',
  });
  const operationId = String(
    calls.find((call) => call.method === 'POST')?.data?.operation_id,
  );
  const lookup = `${base}operations/${operationId}/`;
  mode = 'csrf';
  fireEvent.click(retry);
  await waitFor(() =>
    expect(calls.filter((call) => call.url === lookup)).toHaveLength(2),
  );
  expect(
    screen.getByRole('button', { name: 'Anotar consulta' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Guardar consulta' }),
  ).toBeDisabled();

  appointments = [fixture('Control ficticio confirmado después')];
  receipts.set(operationId, {
    operation_id: operationId,
    appointment_id: firstId,
    action: 'create',
    resulting_version: 1,
    ambiguity_offset: null,
  });
  fireEvent.click(
    await screen.findByRole('button', { name: 'Comprobar resultado' }),
  );
  await screen.findByText('Consulta anotada.');
  expect(
    await screen.findByRole('heading', {
      name: 'Control ficticio confirmado después',
    }),
  ).toBeVisible();
  expect(
    calls
      .filter((call) => call.method === 'POST')
      .map((call) => call.data?.operation_id),
  ).toEqual([operationId, operationId]);
});

it('permite corregir la fecha cuando el reenvío es rechazado por validación', async () => {
  mode = 'missing';
  mount();
  await start();
  const retry = await screen.findByRole('button', {
    name: 'Reenviar los mismos datos',
  });
  mode = 'field';
  fireEvent.click(retry);
  expect(await screen.findByText('Elige una fecha próxima.')).toBeVisible();
  expect(screen.getByLabelText('Fecha')).toBeEnabled();
  expect(
    screen.getByRole('button', { name: 'Guardar consulta' }),
  ).toBeEnabled();
  expect(
    screen.queryByRole('button', { name: 'Reenviar los mismos datos' }),
  ).not.toBeInTheDocument();
});

it.each([1, 2])(
  'al volver a la pestaña, la cuenta %s solo puede recuperar su propia escritura',
  async (nextOwner) => {
    mode = 'blocked';
    mount();
    await start('Nombre privado ficticio');
    await waitFor(() => expect(receipts.size).toBe(1));
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument();
    owner = nextOwner;
    visibility.mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    if (nextOwner === 1) {
      await screen.findByText('Consulta anotada.');
      expect(
        await screen.findByRole('heading', { name: 'Nombre privado ficticio' }),
      ).toBeVisible();
      expect(
        calls.filter((call) => call.url.startsWith(`${base}operations/`)),
      ).toHaveLength(1);
    } else {
      await screen.findByText('Todavía no tienes próximas consultas');
      expect(
        screen.queryByText('Nombre privado ficticio'),
      ).not.toBeInTheDocument();
      expect(
        calls.some((call) => call.url.startsWith(`${base}operations/`)),
      ).toBe(false);
    }
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
  },
);

it('conserva la hora original al editar, cancela el retiro y actualiza Inicio al confirmar', async () => {
  appointments = [
    {
      ...fixture('Control inicial ficticio'),
      local_time: '14:30',
      time_zone: 'America/Los_Angeles',
    },
    fixture('Siguiente consulta ficticia', nextId),
  ];
  mount();
  const first = await screen.findByRole('heading', {
    name: 'Control inicial ficticio',
  });
  expect(first.parentElement).toHaveTextContent('14:30 (America/Los_Angeles)');
  fireEvent.click(
    within(first.parentElement!).getByRole('button', {
      name: 'Editar consulta',
    }),
  );
  expect(screen.getByLabelText('Hora (opcional)')).toHaveValue('14:30');
  expect(screen.getByText('Zona horaria · America/Los_Angeles')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Título'), {
    target: { value: 'Control corregido ficticio' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar consulta' }));
  const corrected = await screen.findByRole('heading', {
    name: 'Control corregido ficticio',
  });
  const remove = within(corrected.parentElement!).getByRole('button', {
    name: 'Retirar consulta',
  });
  fireEvent.click(remove);
  const modal = screen.getByRole('dialog');
  expect(within(modal).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  fireEvent.click(within(modal).getByRole('button', { name: 'Cancelar' }));
  expect(remove).toHaveFocus();
  expect(calls.filter((call) => call.url.endsWith('/withdraw/'))).toHaveLength(
    0,
  );
  fireEvent.click(remove);
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Retirar consulta',
    }),
  );
  await screen.findByText('Consulta retirada.');
  fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
  const card = await screen.findByRole('link', { name: 'Próxima consulta' });
  expect(
    await within(card).findByText('Siguiente consulta ficticia'),
  ).toBeInTheDocument();
});

it('recupera una página válida al retirar la última ficha de la página actual', async () => {
  appointments = Array.from({ length: 21 }, (_, index) =>
    fixture(
      `Consulta ficticia ${index + 1}`,
      `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    ),
  );
  mount('/consultas?pagina=2');
  await screen.findByRole('heading', { name: 'Consulta ficticia 21' });
  fireEvent.click(screen.getByRole('button', { name: 'Retirar consulta' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Retirar consulta',
    }),
  );
  expect(
    await screen.findByRole('heading', {
      name: 'Consulta ficticia 1',
    }),
  ).toBeVisible();
  expect(
    screen.queryByText('Esta página no está disponible.'),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Consulta ficticia 21' }),
  ).not.toBeInTheDocument();
});
