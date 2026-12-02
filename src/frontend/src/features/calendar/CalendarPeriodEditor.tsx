import { useEffect, useId, useRef, useState } from 'react';
import { isHistoryName } from '@/features/history/historyName';
import { PAGE_SIZE } from '@/features/history/treatmentsApi';
import type { AccessError } from '@/shared/http';
import type { DailyMedication, PeriodDates, PeriodInput } from './api';
import { ScheduleFields } from './CalendarScheduleEditor';
import { scheduleDraft, scheduleInput } from './scheduleDraft';
import { isCivilDate } from './dates';
import { useCalendarRead } from './useCalendar';

type Option = { id: string; name: string };
type ReadOptions = (
  key: string,
  signal: AbortSignal,
) => Promise<{ count: number; results: Option[] }>;

function CalendarOptions({
  label,
  placeholder,
  selected,
  onChange,
  read,
  recheckSession,
  error,
}: {
  label: string;
  placeholder: string;
  selected: Option | null;
  onChange: (value: Option | null) => void;
  read: ReadOptions;
  recheckSession: () => void;
  error?: string;
}) {
  const id = useId();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const options = useCalendarRead(String(page), revision, read, recheckSession);
  const results = options.kind === 'ready' ? options.data.results : [];
  const hasSelected =
    !!selected && results.some(({ id }) => id === selected.id);

  return (
    <div className="calendar-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={selected?.id ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-error' : undefined}
        onChange={(event) =>
          onChange(
            results.find((item) => item.id === event.target.value) ?? null,
          )
        }
      >
        <option value="">{placeholder}</option>
        {selected && !hasSelected && (
          <option value={selected.id}>{selected.name}</option>
        )}
        {results.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      {error && (
        <p id={id + '-error'} className="calendar-error">
          {error}
        </p>
      )}
      {options.kind === 'loading' && <p role="status">Cargando opciones…</p>}
      {options.kind === 'error' && (
        <div className="calendar-actions">
          <p className="calendar-error" role="alert">
            No se pudieron cargar las opciones.
          </p>
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setRevision((value) => value + 1);
            }}
          >
            Volver a cargar
          </button>
        </div>
      )}
      {options.kind === 'ready' && options.data.count > PAGE_SIZE && (
        <nav
          className="calendar-actions"
          aria-label={`Páginas de ${label.toLocaleLowerCase('es')}`}
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </button>
          <span>
            Página {page} de {Math.ceil(options.data.count / PAGE_SIZE)}
          </span>
          <button
            type="button"
            disabled={page * PAGE_SIZE >= options.data.count}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </button>
        </nav>
      )}
    </div>
  );
}

export function CalendarPeriodEditor({
  initial,
  day,
  timeZone,
  blocked,
  readMedications,
  readTreatments,
  recheckSession,
  issue,
  onCreate,
  onEdit,
  onClose,
}: {
  initial: DailyMedication | null;
  day: string;
  timeZone: string;
  blocked: boolean;
  readMedications: ReadOptions;
  readTreatments: ReadOptions;
  recheckSession: () => void;
  issue: AccessError | null;
  onCreate: (fields: PeriodInput) => void;
  onEdit: (fields: PeriodDates) => void;
  onClose: () => void;
}) {
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const [mode, setMode] = useState('existing');
  const [selected, setSelected] = useState<Option | null>(null);
  const [treatment, setTreatment] = useState<Option | null>(null);
  const [name, setName] = useState('');
  const [start, setStart] = useState(initial?.start_date ?? day);
  const [permanent, setPermanent] = useState(!initial?.end_date);
  const [end, setEnd] = useState(initial?.end_date ?? day);
  const [attempted, setAttempted] = useState(false);
  const [draft, setDraft] = useState(() => scheduleDraft());
  const errors = issue?.errors ?? {};
  const startError =
    errors.start_date?.[0] ??
    (attempted && !isCivilDate(start)
      ? 'Elige una fecha de inicio.'
      : undefined);
  const endError =
    errors.end_date?.[0] ??
    (attempted && !permanent && (!isCivilDate(end) || end < start)
      ? 'Elige una fecha de término igual o posterior al inicio.'
      : undefined);
  const nameError =
    errors['new_medication.name']?.[0] ??
    (attempted && !isHistoryName(name)
      ? 'Introduce un nombre de 1 a 100 caracteres.'
      : undefined);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <section className="calendar-panel calendar-editor" aria-labelledby={id}>
      <h2 ref={title} tabIndex={-1} id={id}>
        {initial
          ? `Editar periodo de ${initial.name}`
          : 'Programar medicamento'}
      </h2>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          if (
            blocked ||
            !isCivilDate(start) ||
            (!permanent && (!isCivilDate(end) || end < start))
          )
            return;
          const dates = { start_date: start, end_date: permanent ? null : end };
          const schedule = scheduleInput(draft);
          if (initial) {
            onEdit(dates);
            return;
          }
          if (!schedule) return;
          const scheduleFields = { schedule, time_zone: timeZone };
          if (mode === 'existing' && selected)
            onCreate({
              ...dates,
              ...scheduleFields,
              medication_id: selected.id,
            });
          else if (mode === 'new' && isHistoryName(name)) {
            onCreate({
              ...dates,
              ...scheduleFields,
              new_medication: { name, treatment_id: treatment?.id ?? null },
            });
          }
        }}
      >
        <fieldset disabled={blocked}>
          {!initial && (
            <>
              <div className="calendar-field">
                <label htmlFor={id + '-mode'}>Origen del medicamento</label>
                <select
                  id={id + '-mode'}
                  value={mode}
                  onChange={(event) => {
                    setMode(event.target.value);
                    setAttempted(false);
                  }}
                >
                  <option value="existing">Elegir de Medicamentos</option>
                  <option value="new">Registrar medicamento nuevo</option>
                </select>
              </div>
              {mode === 'existing' ? (
                <CalendarOptions
                  key="medication"
                  label="Medicamento"
                  placeholder="Elige una ficha"
                  selected={selected}
                  onChange={setSelected}
                  read={readMedications}
                  recheckSession={recheckSession}
                  error={
                    errors.medication_id?.[0] ??
                    (attempted && !selected
                      ? 'Elige un medicamento.'
                      : undefined)
                  }
                />
              ) : (
                <>
                  <div className="calendar-field">
                    <label htmlFor={id + '-name'}>Nombre del medicamento</label>
                    <input
                      id={id + '-name'}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={
                        nameError ? id + '-name-error' : undefined
                      }
                    />
                    {nameError && (
                      <p id={id + '-name-error'} className="calendar-error">
                        {nameError}
                      </p>
                    )}
                  </div>
                  <CalendarOptions
                    key="treatment"
                    label="Tratamiento (opcional)"
                    placeholder="Sin tratamiento"
                    selected={treatment}
                    onChange={setTreatment}
                    read={readTreatments}
                    recheckSession={recheckSession}
                    error={errors['new_medication.treatment_id']?.[0]}
                  />
                </>
              )}
            </>
          )}
          <div className="calendar-dates">
            <div className="calendar-field">
              <label htmlFor={id + '-start'}>Fecha de inicio</label>
              <input
                type="date"
                id={id + '-start'}
                value={start}
                min="0001-01-01"
                max="9999-12-31"
                onChange={(event) => setStart(event.target.value)}
                aria-invalid={startError ? true : undefined}
                aria-describedby={startError ? id + '-start-error' : undefined}
              />
              {startError && (
                <p id={id + '-start-error'} className="calendar-error">
                  {startError}
                </p>
              )}
            </div>
            <div className="calendar-field">
              <label htmlFor={id + '-period'}>Duración</label>
              <select
                id={id + '-period'}
                value={permanent ? 'permanent' : 'finite'}
                onChange={(event) =>
                  setPermanent(event.target.value === 'permanent')
                }
              >
                <option value="permanent">Permanente</option>
                <option value="finite">Con fecha de término</option>
              </select>
            </div>
            {!permanent && (
              <div className="calendar-field">
                <label htmlFor={id + '-end'}>Fecha de término</label>
                <input
                  type="date"
                  id={id + '-end'}
                  value={end}
                  min={start}
                  max="9999-12-31"
                  onChange={(event) => setEnd(event.target.value)}
                  aria-invalid={endError ? true : undefined}
                  aria-describedby={endError ? id + '-end-error' : undefined}
                />
                {endError && (
                  <p id={id + '-end-error'} className="calendar-error">
                    {endError}
                  </p>
                )}
              </div>
            )}
          </div>
          {!initial && (
            <ScheduleFields
              draft={draft}
              change={setDraft}
              zone={timeZone}
              attempted={attempted}
              issue={issue}
            />
          )}
          <div className="calendar-actions">
            <button type="submit" className="documents-action">
              Guardar periodo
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
