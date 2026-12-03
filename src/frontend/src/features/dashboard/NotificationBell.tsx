import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { appointmentsPath } from '@/features/appointments/api';
import { calendarPath } from '@/features/calendar/api';
import { dayLabel, offsetLabel } from '@/features/calendar/dates';
import { assets } from './assets';
import { medicationReminderKey } from './notificationsApi';
import { useNotifications } from './useNotifications';
import type { SeenNotifications } from './useSeenNotifications';

export function NotificationBell({
  owner,
  revalidateSession,
  openCalendarDate,
  seen: { keys: seenKeys, mark },
}: {
  owner: number;
  revalidateSession: () => void;
  openCalendarDate: (day: string) => void;
  seen: SeenNotifications;
}) {
  const { state, refresh } = useNotifications(owner, revalidateSession);
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const keys = useMemo(
    () =>
      state.kind === 'ready'
        ? [
            ...state.data.appointments.map(
              (item) =>
                `appointment:${JSON.stringify([
                  item.id,
                  item.local_date,
                  item.local_time,
                  item.time_zone,
                ])}`,
            ),
            ...state.data.medications.map(
              (item) => `medication:${medicationReminderKey(item)}`,
            ),
          ]
        : [],
    [state],
  );
  const unread = open ? 0 : keys.filter((key) => !seenKeys.has(key)).length;

  useLayoutEffect(() => {
    if (open && document.visibilityState !== 'hidden') mark(keys);
  }, [open, keys, mark]);

  useLayoutEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !wrapper.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useLayoutEffect(() => {
    if (open && lastFocus.current && !lastFocus.current.isConnected)
      trigger.current?.focus();
  }, [open, state]);

  return (
    <div
      className="dashboard-notification"
      ref={wrapper}
      onFocus={(event) => {
        lastFocus.current = event.target;
      }}
      onBlur={(event) => {
        if (
          open &&
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        className="dashboard-notification-button"
        type="button"
        aria-label={
          unread === 0
            ? 'Notificaciones'
            : `Notificaciones, ${unread} ${unread === 1 ? 'aviso sin ver' : 'avisos sin ver'}`
        }
        aria-expanded={open}
        aria-controls={`notifications-${id}`}
        ref={trigger}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(!open);
          if (!open) refresh();
        }}
      >
        <img src={assets.notifications} alt="" width="26" height="26" />
        <span className="dashboard-notification-label">Notificaciones</span>
        {unread > 0 && (
          <span className="dashboard-notification-count" aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      <section
        className="dashboard-notification-panel"
        id={`notifications-${id}`}
        aria-labelledby={`notifications-title-${id}`}
        hidden={!open}
      >
        <h2
          id={`notifications-title-${id}`}
          className="dashboard-notification-heading"
        >
          Notificaciones
        </h2>
        {state.kind === 'loading' && <p role="status">Cargando avisos…</p>}
        {state.kind === 'error' && (
          <div className="dashboard-notification-error" role="status">
            <p>No se pudieron cargar los avisos.</p>
            <button type="button" onClick={refresh}>
              Reintentar
            </button>
          </div>
        )}
        {state.kind === 'ready' && keys.length === 0 && (
          <p>No tienes avisos vigentes.</p>
        )}
        {state.kind === 'ready' && state.data.appointments.length > 0 && (
          <section className="dashboard-notification-group">
            <h3>Consultas próximas</h3>
            <ul>
              {state.data.appointments.map((item) => (
                <li key={item.id}>
                  <Link
                    to={appointmentsPath}
                    aria-describedby={`appointment-${id}-${item.id}`}
                    onClick={() => setOpen(false)}
                  >
                    {item.title}
                  </Link>
                  <p id={`appointment-${id}-${item.id}`}>
                    {dayLabel(item.local_date)} ·{' '}
                    {item.local_time ?? 'Sin hora'} · {item.time_zone}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {state.kind === 'ready' && state.data.medications.length > 0 && (
          <section className="dashboard-notification-group">
            <h3>Medicamentos de hoy</h3>
            <ul>
              {state.data.medications.map((item) => (
                <li key={medicationReminderKey(item)}>
                  <Link
                    to={calendarPath}
                    aria-describedby={`take-${id}-${medicationReminderKey(item)}`}
                    onClick={(event) => {
                      if (
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      setOpen(false);
                      openCalendarDate(item.local_date);
                    }}
                  >
                    {item.name}
                    {item.treatment_name && ` · ${item.treatment_name}`}
                  </Link>
                  <p id={`take-${id}-${medicationReminderKey(item)}`}>
                    {dayLabel(item.local_date)} ·{' '}
                    {item.local_time ?? 'Sin hora'} · {item.time_zone}
                    {item.utc_offset_seconds !== null &&
                      ` (${offsetLabel(item.utc_offset_seconds)})`}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </div>
  );
}
