import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AppointmentSummary } from '@/features/appointments/api';
import { NotificationBell } from './NotificationBell';
import { useSeenNotifications } from './useSeenNotifications';

const medication = {
  period_id: '00000000-0000-0000-0000-000000000001',
  name: 'Toma ficticia',
  treatment_name: null,
  local_date: '2026-12-02',
  local_time: '12:00',
  occurrence_key: 'fixed:12:00',
  time_zone: 'America/Santiago',
  utc_offset_seconds: null,
};

const appointment: AppointmentSummary = {
  id: '00000000-0000-0000-0000-000000000002',
  title: 'Control ficticio',
  local_date: '2026-12-04',
  local_time: null,
  time_zone: 'Pacific/Auckland',
};

function payload(
  medications: unknown[],
  refresh = 60_000,
  appointments: unknown[] = [],
) {
  return new Response(
    JSON.stringify({ appointments, medications, refresh_after_ms: refresh }),
  );
}

function mount() {
  const revalidateSession = vi.fn();
  const openCalendarDate = vi.fn();
  function BellForAccount() {
    const seen = useSeenNotifications({
      kind: 'account',
      account: { id: 1, email: 'avisos@example.test' },
    });
    return (
      <NotificationBell
        owner={1}
        revalidateSession={revalidateSession}
        openCalendarDate={openCalendarDate}
        seen={seen}
      />
    );
  }
  const view = render(
    <MemoryRouter>
      <BellForAccount />
      <button type="button">Otro control</button>
    </MemoryRouter>,
  );
  return { ...view, revalidateSession, openCalendarDate };
}

const tick = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const bell = (label: string | RegExp = /Notificaciones/) =>
  screen.getByRole('button', { name: label });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('despliega y pliega con la misma campana, Escape y clic fuera', async () => {
  const fetch = vi.fn(async () => payload([medication]));
  vi.stubGlobal('fetch', fetch);
  mount();
  await tick();
  const button = bell();
  const other = screen.getByRole('button', { name: 'Otro control' });
  other.focus();
  fireEvent.click(button);
  const panel = screen.getByRole('region', { name: 'Notificaciones' });
  expect(button).toHaveFocus();
  expect(button).toHaveAttribute('aria-expanded', 'true');
  await tick();

  fireEvent.click(button);
  expect(panel).not.toBeVisible();
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(fetch).toHaveBeenCalledTimes(2);

  other.focus();
  fireEvent.click(button);
  expect(button).toHaveFocus();
  fireEvent.keyDown(button, { key: 'Escape' });
  expect(panel).not.toBeVisible();

  fireEvent.click(button);
  const link = within(panel).getByRole('link', { name: 'Toma ficticia' });
  link.focus();
  fireEvent.keyDown(link, { key: 'Escape' });
  expect(panel).not.toBeVisible();
  expect(button).toHaveFocus();

  fireEvent.click(button);
  fireEvent.pointerDown(panel);
  expect(panel).toBeVisible();
  fireEvent.pointerDown(other);
  expect(panel).not.toBeVisible();

  fireEvent.click(button);
  act(() => other.focus());
  expect(panel).not.toBeVisible();
  expect(other).toHaveFocus();
});

it('quita el contador al ver los avisos y solo vuelve a contar los nuevos', async () => {
  let appointments = [appointment];
  let medications = [medication];
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => payload(medications, 1_000, appointments)),
  );
  mount();
  await tick();
  const button = bell('Notificaciones, 2 avisos sin ver');
  fireEvent.click(button);
  const panel = screen.getByRole('region', { name: 'Notificaciones' });
  expect(button).toHaveAccessibleName('Notificaciones');
  expect(button).not.toHaveTextContent('2');
  expect(within(panel).getAllByRole('link')).toHaveLength(2);
  await tick();
  fireEvent.click(button);
  await tick(1_000);
  expect(button).toHaveAccessibleName('Notificaciones');

  medications = [
    ...medications,
    { ...medication, local_time: '20:00', occurrence_key: 'fixed:20:00' },
  ];
  await tick(1_000);
  expect(bell('Notificaciones, 1 aviso sin ver')).toHaveTextContent('1');
  fireEvent.click(button);
  await tick();
  appointments = [{ ...appointment, local_time: '15:00' }];
  await tick(1_000);
  expect(within(panel).getByText(/15:00/)).toBeVisible();
  fireEvent.click(button);
  expect(button).toHaveAccessibleName('Notificaciones');

  appointments = [{ ...appointment, local_time: '16:00' }];
  await tick(1_000);
  expect(bell('Notificaciones, 1 aviso sin ver')).toBe(button);
});

it('mantiene como nuevo un aviso recibido después de cerrar el panel', async () => {
  let finish!: (response: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    ),
  );
  mount();
  const button = bell('Notificaciones');
  fireEvent.click(button);
  expect(screen.getByText('Cargando avisos…')).toBeVisible();
  fireEvent.click(button);
  await act(async () => finish(payload([medication])));
  expect(bell('Notificaciones, 1 aviso sin ver')).toBe(button);
});

it('actualiza dos tomas mientras la campana sigue cerrada y muestra los enlaces', async () => {
  const evening = {
    ...medication,
    occurrence_key: 'fixed:20:00',
    local_time: '20:00',
  };
  const fetch = vi
    .fn()
    .mockImplementationOnce(async () => payload([], 1_000, [appointment]))
    .mockImplementationOnce(async () =>
      payload([medication], 2_000, [appointment]),
    )
    .mockImplementation(async () =>
      payload([medication, evening], 60_000, [appointment]),
    );
  vi.stubGlobal('fetch', fetch);
  const { openCalendarDate } = mount();
  await tick();
  expect(bell('Notificaciones, 1 aviso sin ver')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(fetch.mock.calls[0]?.[1].headers).toEqual({
    'X-Notifications-Account': '1',
  });
  await tick(1_000);
  expect(bell('Notificaciones, 2 avisos sin ver')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await tick(2_000);
  const button = bell('Notificaciones, 3 avisos sin ver');
  button.focus();
  fireEvent.click(button);
  const panel = screen.getByRole('region', { name: 'Notificaciones' });
  expect(button).toHaveFocus();
  expect(
    within(panel).getByRole('link', { name: 'Control ficticio' }),
  ).toHaveAttribute('href', '/consultas');
  expect(
    within(panel).getByText(/Sin hora · Pacific\/Auckland/),
  ).toBeInTheDocument();
  expect(
    within(panel).getAllByRole('link', { name: 'Toma ficticia' }),
  ).toHaveLength(2);
  expect(
    within(panel).getAllByRole('link', { name: 'Toma ficticia' })[1],
  ).toHaveAccessibleDescription(/20:00 · America\/Santiago/);
  expect(
    within(panel).getByText(/20:00 · America\/Santiago/),
  ).toBeInTheDocument();
  fireEvent.click(
    within(panel).getAllByRole('link', { name: 'Toma ficticia' })[1],
  );
  expect(openCalendarDate).toHaveBeenCalledWith('2026-12-02');
  expect(button).toHaveFocus();
  expect(panel).not.toBeVisible();
  await tick();
});

it('descuenta la latencia y conserva el foco cuando retira un aviso', async () => {
  let finish!: (response: Response) => void;
  const fetch = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    )
    .mockImplementation(async () => payload([]));
  vi.stubGlobal('fetch', fetch);
  mount();
  fireEvent.click(bell());
  expect(fetch).toHaveBeenCalledTimes(1);
  await tick(750);
  await act(async () => {
    finish(payload([medication], 1_000));
  });
  const panel = screen.getByRole('region', { name: 'Notificaciones' });
  within(panel).getByRole('link', { name: 'Toma ficticia' }).focus();
  await tick(249);
  expect(fetch).toHaveBeenCalledTimes(1);
  await tick(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(
    within(panel).getByText('No tienes avisos vigentes.'),
  ).toBeInTheDocument();
  expect(bell('Notificaciones')).toHaveFocus();
  fireEvent.keyDown(bell(), { key: 'Escape' });
  expect(panel).not.toBeVisible();
  expect(bell('Notificaciones')).toHaveFocus();
});

it.each(['solicitud', 'JSON'])(
  'vence una lectura colgada en %s e ignora su resultado tardío',
  async (stage) => {
    let finish!: () => void;
    const fetch = vi
      .fn()
      .mockImplementationOnce(async () => payload([medication]))
      .mockImplementationOnce((_: string, options: RequestInit) => {
        expect(options.signal?.aborted).toBe(false);
        if (stage === 'solicitud')
          return new Promise<Response>((resolve) => {
            finish = () => resolve(payload([medication]));
          });
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            new Promise((resolve) => {
              finish = () =>
                resolve({
                  appointments: [],
                  medications: [medication],
                  refresh_after_ms: 60_000,
                });
            }),
        });
      })
      .mockImplementation(async () => payload([]));
    vi.stubGlobal('fetch', fetch);
    mount();
    await tick();
    fireEvent.click(bell());
    await tick(9_999);
    expect(
      screen.getByRole('link', { name: 'Toma ficticia' }),
    ).toBeInTheDocument();
    await tick(1);
    expect(fetch.mock.calls[1]?.[1].signal.aborted).toBe(true);
    expect(
      screen.getByText('No se pudieron cargar los avisos.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Toma ficticia' })).toBeNull();
    await act(async () => {
      finish();
    });
    expect(screen.queryByRole('link', { name: 'Toma ficticia' })).toBeNull();
    if (stage === 'solicitud')
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await tick(stage === 'JSON' ? 30_000 : 0);
    expect(screen.getByText('No tienes avisos vigentes.')).toBeInTheDocument();
  },
);

it('revalida la cuenta ante una discrepancia y detiene la lectura al salir', async () => {
  const fetch = vi
    .fn()
    .mockImplementationOnce(
      async () =>
        new Response(
          JSON.stringify({
            code: 'account_changed',
            message: 'Cuenta distinta',
          }),
          { status: 409 },
        ),
    )
    .mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetch);
  const { unmount, revalidateSession } = mount();
  await tick();
  expect(revalidateSession).toHaveBeenCalledOnce();
  await tick(60_000);
  expect(fetch).toHaveBeenCalledTimes(1);
  fireEvent.click(bell());
  unmount();
  expect(fetch.mock.calls[1]?.[1].signal.aborted).toBe(true);
});
