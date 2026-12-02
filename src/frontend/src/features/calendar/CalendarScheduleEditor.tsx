import { useEffect, useId, useRef, useState } from 'react';
import type { AccessError } from '@/shared/http';
import { isClockTime, type DailyMedication, type ScheduleChange } from './api';
import { isCivilDate } from './dates';

import {
  scheduleDraft,
  scheduleInput,
  type ScheduleDraft,
} from './scheduleDraft';

export function ScheduleFields({
  draft,
  change,
  zone,
  attempted,
  issue,
}: {
  draft: ScheduleDraft;
  change: (draft: ScheduleDraft) => void;
  zone: string;
  attempted: boolean;
  issue: AccessError | null;
}) {
  const id = useId();
  const nextHour = useRef(Math.max(...draft.hours.map((hour) => hour.id)) + 1);
  const newHour = useRef<HTMLInputElement>(null);
  const focusNext = useRef(false);
  const errors = issue?.errors ?? {};
  const invalid = attempted && !scheduleInput(draft);
  const fixedError =
    errors['schedule.fixed_times']?.[0] ??
    (invalid ? 'Elige horas válidas y distintas.' : null);
  const intervalError =
    errors['schedule.interval_hours']?.[0] ??
    (invalid &&
    !(
      Number(draft.interval) > 0 &&
      /^\d+$/.test(draft.interval) &&
      Number(draft.interval) <= 2147483647
    )
      ? 'Indica un número entero positivo de horas.'
      : null);
  const firstError =
    errors['schedule.first_time']?.[0] ??
    (invalid && !isClockTime(draft.first)
      ? 'Indica la hora de la primera toma.'
      : null);

  useEffect(() => {
    if (focusNext.current) {
      focusNext.current = false;
      newHour.current?.focus();
    }
  }, [draft.hours.length]);

  return (
    <div className="calendar-schedule-fields">
      <div className="calendar-field">
        <label htmlFor={id + '-mode'}>Horario de las tomas</label>
        <select
          id={id + '-mode'}
          value={draft.mode}
          onChange={(event) => {
            const mode = event.target.value;
            if (mode === 'untimed' || mode === 'fixed' || mode === 'interval')
              change({ ...draft, mode });
          }}
        >
          <option value="untimed">Sin horario</option>
          <option value="fixed">Horas fijas</option>
          <option value="interval">Cada X horas</option>
        </select>
      </div>
      <p className="calendar-zone">Zona horaria · {zone}</p>
      {draft.mode === 'fixed' && (
        <div className="calendar-schedule-fields">
          {draft.hours.map((hour, index) => {
            const hourId = id + '-hour-' + hour.id;
            return (
              <div className="calendar-time-row" key={hour.id}>
                <div className="calendar-field">
                  <label htmlFor={hourId}>{'Hora fija ' + (index + 1)}</label>
                  <input
                    type="time"
                    id={hourId}
                    value={hour.value}
                    ref={index === draft.hours.length - 1 ? newHour : undefined}
                    aria-invalid={fixedError ? true : undefined}
                    aria-describedby={
                      fixedError ? id + '-fixed-error' : undefined
                    }
                    onChange={(event) =>
                      change({
                        ...draft,
                        hours: draft.hours.map((item) =>
                          item.id === hour.id
                            ? { ...item, value: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </div>
                {draft.hours.length > 1 && (
                  <div className="calendar-actions">
                    <button
                      type="button"
                      aria-label={'Quitar hora fija ' + (index + 1)}
                      onClick={() =>
                        change({
                          ...draft,
                          hours: draft.hours.filter(
                            (item) => item.id !== hour.id,
                          ),
                        })
                      }
                    >
                      Quitar hora
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {fixedError && (
            <p id={id + '-fixed-error'} className="calendar-error" role="alert">
              {fixedError}
            </p>
          )}
          <div className="calendar-actions">
            <button
              type="button"
              disabled={draft.hours.length >= 1440}
              onClick={() => {
                focusNext.current = true;
                change({
                  ...draft,
                  hours: [
                    ...draft.hours,
                    { id: nextHour.current++, value: '' },
                  ],
                });
              }}
            >
              Agregar hora
            </button>
          </div>
        </div>
      )}
      {draft.mode === 'interval' && (
        <div className="calendar-dates">
          <div className="calendar-field">
            <label htmlFor={id + '-interval'}>Horas entre tomas</label>
            <input
              type="number"
              min="1"
              max="2147483647"
              step="1"
              id={id + '-interval'}
              value={draft.interval}
              aria-invalid={intervalError ? true : undefined}
              aria-describedby={
                intervalError ? id + '-interval-error' : undefined
              }
              onChange={(event) =>
                change({ ...draft, interval: event.target.value })
              }
            />
            {intervalError && (
              <p
                id={id + '-interval-error'}
                className="calendar-error"
                role="alert"
              >
                {intervalError}
              </p>
            )}
          </div>
          <div className="calendar-field">
            <label htmlFor={id + '-first'}>Hora de la primera toma</label>
            <input
              type="time"
              id={id + '-first'}
              value={draft.first}
              aria-invalid={firstError ? true : undefined}
              aria-describedby={firstError ? id + '-first-error' : undefined}
              onChange={(event) =>
                change({ ...draft, first: event.target.value })
              }
            />
            {firstError && (
              <p
                id={id + '-first-error'}
                className="calendar-error"
                role="alert"
              >
                {firstError}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function CalendarScheduleEditor({
  item,
  day,
  timeZone,
  blocked,
  issue,
  onSave,
  onClose,
}: {
  item: DailyMedication;
  day: string;
  timeZone: string;
  blocked: boolean;
  issue: AccessError | null;
  onSave: (fields: ScheduleChange) => void;
  onClose: () => void;
}) {
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const first = item.today > item.start_date ? item.today : item.start_date;
  const [effective, setEffective] = useState(day < first ? first : day);
  const [draft, setDraft] = useState(() => scheduleDraft(item.schedule));
  const [attempted, setAttempted] = useState(false);
  const validDate =
    isCivilDate(effective) &&
    effective >= first &&
    (!item.end_date || effective <= item.end_date);
  const error =
    issue?.errors.effective_date?.[0] ??
    (attempted && !validDate
      ? 'Elige una fecha vigente dentro del periodo.'
      : null);
  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <section className="calendar-panel calendar-editor" aria-labelledby={id}>
      <h2 ref={title} tabIndex={-1} id={id}>
        {'Cambiar horario de ' + item.name}
      </h2>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          const schedule = scheduleInput(draft);
          if (!blocked && validDate && schedule)
            onSave({
              effective_date: effective,
              schedule,
              ...(item.time_zone === null ? { time_zone: timeZone } : {}),
            });
        }}
      >
        <fieldset disabled={blocked}>
          <div className="calendar-field">
            <label htmlFor={id + '-date'}>Aplicar desde</label>
            <input
              type="date"
              id={id + '-date'}
              min={first}
              max={item.end_date ?? '9999-12-31'}
              value={effective}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? id + '-date-error' : undefined}
              onChange={(event) => setEffective(event.target.value)}
            />
            {error && (
              <p
                id={id + '-date-error'}
                className="calendar-error"
                role="alert"
              >
                {error}
              </p>
            )}
          </div>
          <p>El nuevo horario se aplicará a partir de esa fecha.</p>
          <ScheduleFields
            draft={draft}
            change={setDraft}
            zone={item.time_zone ?? timeZone}
            attempted={attempted}
            issue={issue}
          />
          <div className="calendar-actions">
            <button type="submit" className="documents-action">
              Guardar horario
            </button>
            <button type="button" onClick={onClose}>
              Cancelar
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
