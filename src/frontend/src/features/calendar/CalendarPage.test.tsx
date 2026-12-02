import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { profileFixture } from '@/test/profileFixture';
import type { DailyIntake, DailyMedication } from './api';
import {
  dayInMonth,
  dayLabel,
  daysInMonth,
  localToday,
  monthLabel,
  shiftMonth,
} from './dates';

const root = '/api/calendar/';
const id = '3c2347be-8e62-49f8-b1dc-a0e96c1a8348';
const otherId = '7d429b03-56ca-4760-abe7-880aa09d6eff';
const today = localToday();
const recording = '2026-12-02T10:11:13.123456Z';
const unrecorded = (hour: string | null = null): DailyIntake => ({
  occurrence_key: hour === null ? 'untimed' : 'fixed:' + hour,
  local_time: hour,
  utc_offset_seconds: null,
  status: 'unrecorded',
  recorded_at: null,
});
const fixture = (values: Partial<DailyMedication> = {}): DailyMedication => ({
  period_id: id,
  version: 1,
  name: 'Medicamento ficticio',
  treatment_name: 'Tratamiento ficticio',
  start_date: today,
  end_date: null,
  archived: false,
  time_zone: null,
  today,
  schedule: { mode: 'untimed' },
  intakes: [unrecorded()],
  ...values,
});
const page = {
  count: 1,
  next: null,
  previous: null,
  results: [{ id, version: 1, name: 'Ficha existente', treatment: null }],
};
const requests: {
  path: string;
  origin: string | null;
  owner: number;
  body?: Record<string, unknown>;
}[] = [];
const receipts = new Map<string, unknown>();
let owner: number;
let medicationRows: DailyMedication[];
let writes:
  'ok' | 'miss' | 'commit_and_lose' | 'commit_and_hide' | 'csrf' | 'conflict';
let failDay: boolean;
let hold: { date: string; result: Promise<Response> } | null;

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), { status });
}

function rejected(code: string, status: number) {
  return json({ code, message: 'Error ficticio' }, status);
}

beforeEach(() => {
  owner = 1;
  medicationRows = [];
  writes = 'ok';
  failDay = false;
  hold = null;
  receipts.clear();
  requests.length = 0;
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
      const request = new URL(url, 'http://localhost');
      const path = request.pathname;
      const origin = new Headers(init.headers).get('X-Calendar-Account');
      const body =
        typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      requests.push({ path, origin, owner, body });
      if (path === '/api/auth/csrf/')
        return json({ csrf_token: 'token-ficticio-' + owner });
      if (path === '/api/auth/session/')
        return json({ authenticated: owner > 0 });
      if (path === '/api/auth/me/')
        return json({ id: owner, email: `ficticio${owner}@example.test` });
      if (path === '/api/profile/') return json(profileFixture());
      if (path === '/api/history/medications/summary/')
        return json({ count: 0, names: [], state: 'unanswered' });
      if (path.endsWith('/summary/')) return json({ results: [] });
      if (origin !== String(owner)) return rejected('account_changed', 409);
      if (path === '/api/history/medications/') return json(page);
      if (path === '/api/history/treatments/')
        return json({ ...page, count: 0, results: [], unassigned_count: 0 });
      if (path === root + 'month/') {
        const month = request.searchParams.get('month')!;
        return json({
          month,
          days: Array.from({ length: daysInMonth(month) }, (_, index) => {
            const date = dayInMonth(month, index + 1);
            return {
              date,
              has_appointments: date === today,
              has_medications: date === today && medicationRows.length > 0,
            };
          }),
        });
      }
      if (path === root + 'day/') {
        const date = request.searchParams.get('date')!;
        if (hold?.date === date) return hold.result;
        if (failDay) return rejected('unavailable', 503);
        return json({
          date,
          today,
          appointments:
            date !== today
              ? []
              : [
                  {
                    id,
                    title:
                      owner === 1
                        ? 'Consulta ficticia A'
                        : 'Consulta ficticia B',
                    local_date: today,
                    local_time: null,
                    time_zone: 'America/Santiago',
                    is_past: true,
                  },
                ],
          medications: date === today && owner === 1 ? medicationRows : [],
        });
      }
      if (path.startsWith(root + 'operations/')) {
        const receipt = receipts.get(path.split('/').at(-2)!);
        return receipt ? json(receipt) : rejected('not_found', 404);
      }
      if (path.startsWith(root + 'medication-periods/') && body) {
        if (writes === 'miss') throw new TypeError('Respuesta perdida');
        if (writes === 'csrf') return rejected('csrf_failed', 403);
        if (writes === 'conflict') return rejected('period_overlap', 409);
        const action = path.endsWith('/intake/')
          ? 'intake'
          : path.endsWith('/schedule/')
            ? 'schedule'
            : path.endsWith('periods/')
              ? 'create'
              : 'edit';
        const target =
          action === 'intake' || action === 'schedule'
            ? path.split('/').at(-3)
            : action === 'edit'
              ? path.split('/').at(-2)
              : id;
        const receipt = {
          operation_id: body.operation_id,
          period_id: target,
          action,
          resulting_version: (body.version ?? 0) + 1,
          ambiguity_offset:
            action === 'schedule' && body.schedule.mode === 'interval'
              ? -10800
              : null,
          local_date: body.local_date ?? null,
          occurrence_key: body.occurrence_key ?? null,
        };
        if (action === 'create')
          medicationRows = [
            fixture({
              name: body.new_medication?.name ?? 'Ficha existente',
              start_date: body.start_date,
              end_date: body.end_date,
              time_zone: body.time_zone,
              schedule: body.schedule,
              intakes:
                body.schedule.mode === 'fixed'
                  ? body.schedule.fixed_times.map((hour: string) =>
                      unrecorded(hour),
                    )
                  : [unrecorded()],
            }),
          ];
        if (action === 'edit')
          medicationRows = medicationRows.map((item) =>
            item.period_id === target
              ? {
                  ...item,
                  start_date: body.start_date,
                  end_date: body.end_date,
                  version: receipt.resulting_version,
                }
              : item,
          );
        if (action === 'schedule')
          medicationRows = medicationRows.map((item) =>
            item.period_id === target
              ? {
                  ...item,
                  version: receipt.resulting_version,
                  schedule: {
                    ...body.schedule,
                    first_date: body.effective_date,
                  },
                }
              : item,
          );
        if (action === 'intake')
          medicationRows = medicationRows.flatMap((item) => {
            if (item.period_id !== target) return [item];
            const intakes = item.intakes.flatMap((entry): DailyIntake[] => {
              if (entry.occurrence_key !== body.occurrence_key) return [entry];
              if (item.archived && !body.taken) return [];
              return [
                {
                  ...entry,
                  status: body.taken ? 'taken' : 'unrecorded',
                  recorded_at: body.taken ? recording : null,
                },
              ];
            });
            return item.archived && intakes.length === 0
              ? []
              : [{ ...item, version: receipt.resulting_version, intakes }];
          });
        receipts.set(body.operation_id, receipt);
        if (writes === 'commit_and_hide') {
          await new Promise((_, reject) =>
            init.signal?.addEventListener(
              'abort',
              () => reject(new TypeError('Respuesta interrumpida')),
              { once: true },
            ),
          );
        }
        if (writes === 'commit_and_lose')
          throw new TypeError('Respuesta perdida después del guardado');
        return json(receipt, action === 'create' ? 201 : 200);
      }
      throw new Error('Ruta inesperada ' + path);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount(path = '/calendario') {
  render(
    <MemoryRouter initialEntries={[path]} useTransitions={false}>
      <App />
    </MemoryRouter>,
  );
}

async function open() {
  mount();
  await screen.findByText('Consulta ficticia A');
}

function button(name: string | RegExp) {
  return screen.getByRole('button', { name });
}

async function fillNew(name: string) {
  fireEvent.click(button('Programar medicamento'));
  fireEvent.change(screen.getByLabelText('Origen del medicamento'), {
    target: { value: 'new' },
  });
  fireEvent.change(screen.getByLabelText('Nombre del medicamento'), {
    target: { value: name },
  });
  await waitFor(() =>
    expect(
      requests.some(
        (request) =>
          request.path === '/api/history/treatments/' && request.origin === '1',
      ),
    ).toBe(true),
  );
}

it('abre Calendario desde Inicio con perfil incompleto y navega el mes y el día', async () => {
  mount('/inicio');
  fireEvent.click(await screen.findByRole('button', { name: 'Menú' }));
  fireEvent.click(await screen.findByRole('link', { name: 'Calendario' }));
  expect(
    await screen.findByRole('heading', { name: 'Calendario' }),
  ).toBeVisible();
  expect(await screen.findByText('Consulta ficticia A')).toBeVisible();
  expect(screen.getByText('Anotación pasada')).toBeVisible();
  expect(screen.getByText('Sin hora · America/Santiago')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Ir a Consultas' })).toHaveAttribute(
    'href',
    '/consultas',
  );
  fireEvent.click(button('Mes siguiente'));
  const nextDay = shiftMonth(today, 1)!;
  expect(
    await screen.findByRole('heading', {
      name: monthLabel(nextDay.slice(0, 7)),
    }),
  ).toBeVisible();
  expect(
    await screen.findByText('No tienes entradas para este día.'),
  ).toBeVisible();
  fireEvent.click(button('Hoy'));
  await screen.findByText('Consulta ficticia A');
  const current = await screen.findByRole('button', {
    name: new RegExp(dayLabel(today) + ', Consultas'),
  });
  expect(current).toHaveAttribute('aria-current', 'date');
  expect(current).toHaveAttribute('aria-pressed', 'true');
  expect(shiftMonth('2024-01-31', 1)).toBe('2024-02-29');
  expect(shiftMonth('0001-01-01', -1)).toBeNull();
  expect(shiftMonth('9999-12-31', 1)).toBeNull();
});

it('protege la URL directa cuando no hay sesión', async () => {
  owner = 0;
  mount();
  expect(
    await screen.findByRole('button', { name: 'Iniciar sesión' }),
  ).toBeVisible();
  expect(requests.some((request) => request.path.startsWith(root))).toBe(false);
});

it('vuelve a hoy después de medianoche y consulta de nuevo si ya estaba seleccionado', async () => {
  const year = vi.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2026);
  const month = vi.spyOn(Date.prototype, 'getMonth').mockReturnValue(11);
  const day = vi.spyOn(Date.prototype, 'getDate').mockReturnValue(31);
  mount();
  expect(
    await screen.findByRole('region', { name: dayLabel('2026-12-31') }),
  ).toBeVisible();
  await waitFor(() =>
    expect(screen.queryByText('Cargando el día…')).not.toBeInTheDocument(),
  );

  year.mockReturnValue(2027);
  month.mockReturnValue(0);
  day.mockReturnValue(1);
  fireEvent.click(button('Hoy'));
  expect(
    await screen.findByRole('region', { name: dayLabel('2027-01-01') }),
  ).toBeVisible();
  await waitFor(() =>
    expect(screen.queryByText('Cargando el día…')).not.toBeInTheDocument(),
  );

  const reads = requests.filter((item) => item.path === root + 'day/').length;
  fireEvent.click(button('Hoy'));
  await waitFor(() =>
    expect(requests.filter((item) => item.path === root + 'day/')).toHaveLength(
      reads + 1,
    ),
  );
});

it('programa una ficha existente, registra una toma, corrige la marca y fija el término', async () => {
  await open();
  fireEvent.click(button('Programar medicamento'));
  const option = await screen.findByRole('option', {
    name: 'Ficha existente · Sin tratamiento',
  });
  fireEvent.change(screen.getByLabelText('Medicamento'), {
    target: { value: option.getAttribute('value') },
  });
  fireEvent.click(button('Guardar periodo'));
  expect(await screen.findByText('Medicamento programado.')).toBeVisible();
  expect(await screen.findByText('Sin registrar')).toBeVisible();
  fireEvent.click(button(/Marcar como tomado: Ficha existente/));
  expect(await screen.findByText('Toma registrada.')).toBeVisible();
  fireEvent.click(
    await screen.findByRole('button', {
      name: /Quitar marca: Ficha existente/,
    }),
  );
  expect(await screen.findByText('Marca retirada.')).toBeVisible();
  fireEvent.click(
    await screen.findByRole('button', {
      name: /Editar periodo de Ficha existente/,
    }),
  );
  fireEvent.change(screen.getByLabelText('Duración'), {
    target: { value: 'finite' },
  });
  expect(screen.getByLabelText('Fecha de término')).toHaveValue(today);
  fireEvent.click(button('Guardar periodo'));
  expect(await screen.findByText('Periodo actualizado.')).toBeVisible();
  const saved = requests.filter((request) => request.body);
  expect(saved.map((request) => request.origin)).toEqual(['1', '1', '1', '1']);
  expect(saved.at(-1)?.body).toMatchObject({
    start_date: today,
    end_date: today,
    version: 3,
  });
});

it('recupera un alta nueva confirmada cuando se pierde la respuesta', async () => {
  await open();
  writes = 'commit_and_lose';
  await fillNew('Medicamento nuevo ficticio');
  fireEvent.click(button('Guardar periodo'));
  expect(await screen.findByText('Medicamento programado.')).toBeVisible();
  expect(await screen.findByText('Medicamento nuevo ficticio')).toBeVisible();
  const posts = requests.filter((request) => request.body);
  expect(posts).toHaveLength(1);
  expect(
    requests.some(
      (request) =>
        request.path ===
        root + 'operations/' + posts[0].body?.operation_id + '/',
    ),
  ).toBe(true);
});

it('retira el calendario al ocultar la pestaña y comprueba un guardado de la misma cuenta al volver', async () => {
  await open();
  const visibility = vi.spyOn(document, 'visibilityState', 'get');
  writes = 'commit_and_hide';
  await fillNew('Medicamento guardado al ocultar');
  fireEvent.click(button('Guardar periodo'));
  await waitFor(() => expect(receipts.size).toBe(1));
  await act(async () => {
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(screen.queryByText('Consulta ficticia A')).toBeNull();
  await act(async () => {
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await screen.findByText('Medicamento programado.')).toBeVisible();
  expect(
    await screen.findByText('Medicamento guardado al ocultar'),
  ).toBeVisible();
  expect(requests.filter((request) => request.body)).toHaveLength(1);
});

it('conserva el UUID ante un reenvío rechazado y revalida al rotar la sesión', async () => {
  await open();
  writes = 'miss';
  await fillNew('Guardado ficticio incierto');
  fireEvent.click(button('Guardar periodo'));
  const resend = await screen.findByRole('button', {
    name: 'Reenviar guardado',
  });
  writes = 'csrf';
  fireEvent.click(resend);
  await waitFor(() =>
    expect(
      requests.filter((request) =>
        request.path.startsWith(root + 'operations/'),
      ),
    ).toHaveLength(2),
  );
  await screen.findByRole('button', { name: 'Reenviar guardado' });
  owner = 2;
  fireEvent.click(button('Reenviar guardado'));
  expect(await screen.findByText('Consulta ficticia B')).toBeVisible();
  expect(screen.queryByText('Consulta ficticia A')).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Reenviar guardado' }),
  ).toBeNull();
  const posts = requests.filter((request) => request.body);
  expect(posts.map((request) => request.origin)).toEqual(['1', '1', '1']);
  expect(posts.map((request) => request.owner)).toEqual([1, 1, 2]);
  expect(new Set(posts.map((request) => request.body?.operation_id)).size).toBe(
    1,
  );
  expect(receipts.size).toBe(0);
});

it('conserva un primer intento incierto tras un conflicto del reenvío y recupera su comprobante tardío', async () => {
  await open();
  writes = 'miss';
  await fillNew('Guardado ficticio demorado');
  fireEvent.click(button('Guardar periodo'));
  const resend = await screen.findByRole('button', {
    name: 'Reenviar guardado',
  });
  writes = 'conflict';
  fireEvent.click(resend);
  const check = await screen.findByRole('button', {
    name: 'Comprobar guardado',
  });
  expect(
    requests.filter((request) => request.path.startsWith(root + 'operations/')),
  ).toHaveLength(2);
  const posts = requests.filter((request) => request.body);
  expect(posts).toHaveLength(2);
  const operation = posts[0].body?.operation_id as string;
  expect(posts[1].body?.operation_id).toBe(operation);
  receipts.set(operation, {
    operation_id: operation,
    period_id: id,
    action: 'create',
    resulting_version: 1,
    ambiguity_offset: null,
    local_date: null,
    occurrence_key: null,
  });
  medicationRows = [fixture({ name: 'Guardado ficticio demorado' })];
  fireEvent.click(check);
  expect(await screen.findByText('Medicamento programado.')).toBeVisible();
  expect(await screen.findByText('Guardado ficticio demorado')).toBeVisible();
  expect(requests.filter((request) => request.body)).toHaveLength(2);
});

it('descarta un día obsoleto, distingue el error del vacío y permite reintentar', async () => {
  failDay = true;
  mount();
  expect(await screen.findByText('No se pudo cargar el día.')).toBeVisible();
  expect(screen.queryByText('No tienes entradas para este día.')).toBeNull();
  failDay = false;
  fireEvent.click(button('Reintentar día'));
  await screen.findByText('Consulta ficticia A');
  const next = shiftMonth(today, 1)!;
  let finish: (response: Response) => void = () => {};
  hold = {
    date: next,
    result: new Promise<Response>((resolve) => {
      finish = resolve;
    }),
  };
  fireEvent.click(button('Mes siguiente'));
  await screen.findByText('Cargando el día…');
  fireEvent.click(button('Hoy'));
  await screen.findByText('Consulta ficticia A');
  await act(async () => {
    finish(json({ date: next, today, appointments: [], medications: [] }));
  });
  expect(screen.getByText('Consulta ficticia A')).toBeVisible();
  expect(screen.queryByText('No tienes entradas para este día.')).toBeNull();
});

it('distingue dos tomas archivadas coincidentes y quita solo la elegida', async () => {
  const same: Partial<DailyMedication> = {
    intakes: [{ ...unrecorded(), status: 'taken', recorded_at: recording }],
    schedule: null,
    archived: true,
  };
  medicationRows = [fixture(same), fixture({ ...same, period_id: otherId })];
  await open();
  const detail = within(screen.getByRole('region', { name: dayLabel(today) }));
  const choices = detail.getAllByRole('button', {
    name: /Quitar marca.*registro [12]/,
  });
  expect(choices).toHaveLength(2);
  fireEvent.click(
    detail.getByRole('button', { name: /Quitar marca.*registro 2/ }),
  );
  expect(await screen.findByText('Marca retirada.')).toBeVisible();
  expect(
    await detail.findByRole('button', {
      name: /Quitar marca: Medicamento ficticio/,
    }),
  ).toBeVisible();
  const request = requests.find((item) => item.body);
  expect(request?.path).toContain(otherId);
  expect(medicationRows.map((item) => item.period_id)).toEqual([id]);
});

it('programa dos horas fijas y conserva una toma al quitar la otra', async () => {
  await open();
  await fillNew('Dos horas ficticias');
  fireEvent.change(screen.getByLabelText('Horario de las tomas'), {
    target: { value: 'fixed' },
  });
  fireEvent.change(screen.getByLabelText('Hora fija 1'), {
    target: { value: '12:00' },
  });
  fireEvent.click(button('Agregar hora'));
  fireEvent.change(screen.getByLabelText('Hora fija 2'), {
    target: { value: '12:00' },
  });
  fireEvent.click(button('Guardar periodo'));
  expect(screen.getByText('Elige horas válidas y distintas.')).toBeVisible();
  expect(requests.filter((item) => item.body)).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('Hora fija 2'), {
    target: { value: '20:00' },
  });
  fireEvent.click(button('Guardar periodo'));
  fireEvent.click(
    await screen.findByRole('button', {
      name: /Marcar como tomado: Dos horas ficticias.*12:00/,
    }),
  );
  expect(
    await screen.findByRole('button', {
      name: /Quitar marca: Dos horas ficticias.*12:00/,
    }),
  ).toBeVisible();
  fireEvent.click(
    await screen.findByRole('button', {
      name: /Marcar como tomado: Dos horas ficticias.*20:00/,
    }),
  );
  await screen.findByRole('button', {
    name: /Quitar marca: Dos horas ficticias.*20:00/,
  });
  fireEvent.click(button(/Quitar marca: Dos horas ficticias.*12:00/));
  expect(
    await screen.findByRole('button', {
      name: /Marcar como tomado: Dos horas ficticias.*12:00/,
    }),
  ).toBeVisible();
  expect(button(/Quitar marca: Dos horas ficticias.*20:00/)).toBeVisible();
  expect(
    requests
      .filter((item) => item.body)
      .map((item) => item.body?.occurrence_key),
  ).toEqual([undefined, 'fixed:12:00', 'fixed:20:00', 'fixed:12:00']);
});

it('permite cambiar un periodo sin tomas ese día y muestra el aviso de hora repetida', async () => {
  medicationRows = [fixture({ intakes: [] })];
  await open();
  expect(
    screen.getByText('No hay tomas programadas para este día.'),
  ).toBeVisible();
  fireEvent.click(button(/Cambiar horario de Medicamento ficticio/));
  expect(screen.getByLabelText('Aplicar desde')).toHaveValue(today);
  fireEvent.change(screen.getByLabelText('Horario de las tomas'), {
    target: { value: 'interval' },
  });
  fireEvent.change(screen.getByLabelText('Horas entre tomas'), {
    target: { value: '8' },
  });
  fireEvent.change(screen.getByLabelText('Hora de la primera toma'), {
    target: { value: '12:00' },
  });
  fireEvent.click(button('Guardar horario'));
  expect(
    await screen.findByText(
      /Horario actualizado.*primera ocurrencia.*UTC−03:00/,
    ),
  ).toBeVisible();
  const request = requests.find((item) => item.body);
  expect(request?.path).toBe(root + 'medication-periods/' + id + '/schedule/');
  expect(request?.body).toMatchObject({
    effective_date: today,
    schedule: { mode: 'interval', interval_hours: 8, first_time: '12:00' },
  });
});

it('ordena tomas archivadas del mismo segundo por sus microsegundos antes del UUID', async () => {
  const archived = (period_id: string, recorded_at: string) =>
    fixture({
      period_id,
      archived: true,
      schedule: null,
      intakes: [{ ...unrecorded('12:00'), status: 'taken', recorded_at }],
    });
  medicationRows = [
    archived(id, '2026-12-02T10:11:13.123457Z'),
    archived(otherId, '2026-12-02T10:11:13.123456Z'),
  ];
  await open();
  fireEvent.click(button(/Quitar marca.*12:00.*registro 1/));
  expect(await screen.findByText('Marca retirada.')).toBeVisible();
  expect(requests.find((item) => item.body)?.path).toContain(otherId);
  expect(medicationRows.map((item) => item.period_id)).toEqual([id]);
});
