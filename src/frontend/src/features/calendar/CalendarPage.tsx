import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { appointmentsPath } from '@/features/appointments/api';
import { readTreatments } from '@/features/history/treatmentsApi';
import type { HistoryAccess } from '@/features/history/useTreatments';
import { readMedications } from '@/features/medications/api';
import logo from '@/shared/assets/5328d.svg';
import {
  calendarAccount,
  readCalendarDay,
  readCalendarMonth,
  type CalendarCommand,
  type CalendarReceipt,
  type DailyMedication,
  type DayIndicator,
} from './api';
import { CalendarDayEntries } from './CalendarDayEntries';
import { CalendarScheduleEditor } from './CalendarScheduleEditor';
import { CalendarPeriodEditor } from './CalendarPeriodEditor';
import {
  civilDate,
  dayInMonth,
  dayLabel,
  daysInMonth,
  isCivilDate,
  localToday,
  monthLabel,
  offsetLabel,
  shiftMonth,
} from './dates';
import {
  useCalendarCommand,
  useCalendarRead,
  type PendingCalendar,
} from './useCalendar';
import '@/features/documents/documents.css';
import './calendar.css';

const weekdays = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];
const shortWeekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const issueLabels: Record<string, string> = {
  period_overlap:
    'Ya hay otro periodo de este medicamento que coincide con esas fechas.',
  intakes_outside_period:
    'El cambio dejaría tomas fuera del periodo. Corrige esas marcas antes de cambiar las fechas.',
  version_conflict:
    'El periodo cambió. Vuelve a cargar el día para consultar la versión guardada.',
  operation_conflict:
    'No se pudo confirmar este envío. Vuelve a cargar el día antes de guardar cambios.',
  period_archived:
    'La ficha fue eliminada. Vuelve a cargar el día para ver las marcas conservadas.',
  not_found: 'Este registro ya no está disponible. Vuelve a cargar el día.',
  csrf_failed: 'La protección se renovó. Vuelve a guardar.',
};
const refreshed = new Set([
  'version_conflict',
  'operation_conflict',
  'period_archived',
  'not_found',
]);
function MonthGrid({
  month,
  day,
  today,
  indicators,
  disabled,
  onChoose,
}: {
  month: string;
  day: string;
  today: string;
  indicators: DayIndicator[] | null;
  disabled: boolean;
  onChoose: (day: string) => void;
}) {
  const first = civilDate(month + '-01');
  const leading = (first.getUTCDay() + 6) % 7;
  return (
    <div className="calendar-grid">
      {weekdays.map((name, index) => (
        <abbr key={name} className="calendar-weekday" title={name}>
          {shortWeekdays[index]}
        </abbr>
      ))}
      {Array.from({ length: leading }, (_, index) => (
        <span key={index} aria-hidden="true" />
      ))}
      {Array.from({ length: daysInMonth(month) }, (_, index) => {
        const date = dayInMonth(month, index + 1);
        const indicator = indicators?.[index];
        const label = [
          dayLabel(date),
          indicator?.has_appointments ? 'Consultas' : '',
          indicator?.has_medications ? 'Medicamentos' : '',
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <button
            className="calendar-day"
            key={date}
            type="button"
            aria-label={label}
            aria-pressed={date === day}
            aria-current={date === today ? 'date' : undefined}
            disabled={disabled}
            onClick={() => onChoose(date)}
          >
            {index + 1}
            <span className="calendar-day-indicators" aria-hidden="true">
              {indicator?.has_appointments && (
                <span className="calendar-cite">C</span>
              )}
              {indicator?.has_medications && (
                <span className="calendar-med">M</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type Editor =
  | { kind: 'period'; item: DailyMedication | null }
  | { kind: 'schedule'; item: DailyMedication };

export function CalendarPage({
  access,
  owner,
  pending,
  initialDay,
}: {
  access: HistoryAccess;
  owner: number;
  pending: PendingCalendar;
  initialDay?: string;
}) {
  const [day, setDay] = useState(() =>
    isCivilDate(initialDay) ? initialDay : localToday(),
  );
  const [timeZone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [editor, setEditor] = useState<Editor | null>(null);
  const [monthRevision, setMonthRevision] = useState(0);
  const [dayRevision, setDayRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [rechecking, setRechecking] = useState(false);
  const rechecked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const month = day.slice(0, 7);
  const recheckSession = useCallback(() => setRechecking(true), []);
  const loadMonth = useCallback(
    (key: string, signal: AbortSignal) => readCalendarMonth(owner, key, signal),
    [owner],
  );
  const loadDay = useCallback(
    (key: string, signal: AbortSignal) =>
      readCalendarDay(owner, key, timeZone, signal),
    [owner, timeZone],
  );
  const loadMedications = useCallback(
    async (key: string, signal: AbortSignal) => {
      const list = await readMedications(
        Number(key),
        signal,
        calendarAccount(owner),
      );
      return {
        ...list,
        results: list.results.map((item) => ({
          id: item.id,
          name: `${item.name} · ${item.treatment?.name ?? 'Sin tratamiento'}`,
        })),
      };
    },
    [owner],
  );
  const loadTreatments = useCallback(
    (key: string, signal: AbortSignal) =>
      readTreatments(Number(key), signal, calendarAccount(owner)),
    [owner],
  );
  const monthData = useCalendarRead(
    month,
    monthRevision,
    loadMonth,
    recheckSession,
  );
  const daily = useCalendarRead(day, dayRevision, loadDay, recheckSession);
  const today = daily.kind === 'ready' ? daily.data.today : localToday();
  const previous = shiftMonth(day, -1);
  const next = shiftMonth(day, 1);

  useLayoutEffect(() => {
    document.title = 'Calendario | MEDLINK';
    heading.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (rechecking && !access.busy && !rechecked.current) {
      rechecked.current = true;
      access.retry();
    }
  }, [access, rechecking]);

  function refresh() {
    setMonthRevision((value) => value + 1);
    setDayRevision((value) => value + 1);
  }

  function closeEditor() {
    setEditor(null);
    detailHeading.current?.focus({ preventScroll: true });
  }

  function onSaved(command: CalendarCommand, receipt: CalendarReceipt) {
    closeEditor();
    let message: string;
    if (command.action === 'intake') {
      setDay(command.fields.local_date);
      message = command.fields.taken ? 'Toma registrada.' : 'Marca retirada.';
    } else if (command.action === 'schedule') {
      setDay(command.fields.effective_date);
      message = 'Horario actualizado.';
    } else {
      const { start_date, end_date } = command.fields;
      if (day < start_date || (end_date && day > end_date)) setDay(start_date);
      message =
        command.action === 'create'
          ? 'Medicamento programado.'
          : 'Periodo actualizado.';
    }
    if (receipt.ambiguityOffset !== null)
      message +=
        ' Se usó la primera ocurrencia de la hora repetida (' +
        offsetLabel(receipt.ambiguityOffset) +
        ').';
    setNotice(message);
    refresh();
  }

  const mutation = useCalendarCommand(access, pending, recheckSession, onSaved);
  const controlsLocked = mutation.locked || !!editor;
  const commit = () => ({ owner, id: crypto.randomUUID() });
  const issue = mutation.issue;

  function choose(date: string) {
    setDay(date);
    mutation.clearIssue();
    setNotice('');
  }

  function open(nextEditor: Editor) {
    mutation.clearIssue();
    setNotice('');
    setEditor(nextEditor);
  }

  if (rechecking) return <p role="status">Comprobando sesión…</p>;

  return (
    <div className="documents calendar medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main calendar-main">
        <div className="documents-heading calendar-heading">
          <h1 ref={heading} tabIndex={-1}>
            Calendario
          </h1>
          <div className="calendar-actions">
            <Link to={appointmentsPath}>Ir a Consultas</Link>
            <button
              type="button"
              className="documents-action"
              disabled={controlsLocked}
              onClick={() => open({ kind: 'period', item: null })}
            >
              Programar medicamento
            </button>
          </div>
        </div>
        {notice && (
          <p role="status" className="calendar-notice">
            {notice}
          </p>
        )}
        {issue && (
          <div className="calendar-actions">
            <p role="alert" className="calendar-error">
              {issueLabels[issue.code] ?? issue.message}
            </p>
            {refreshed.has(issue.code) && (
              <button
                type="button"
                onClick={() => {
                  mutation.clearIssue();
                  closeEditor();
                  refresh();
                }}
              >
                Volver a cargar el día
              </button>
            )}
          </div>
        )}
        {mutation.progress === 'saving' && (
          <p role="status">Guardando cambios…</p>
        )}
        {mutation.progress === 'checking' && (
          <p role="status">Comprobando el guardado…</p>
        )}
        {pending.command &&
          (mutation.progress === 'missing' ||
            mutation.progress === 'uncertain') && (
            <div className="calendar-actions">
              <p role="alert" className="calendar-error">
                Todavía no se pudo confirmar el guardado.
              </p>
              <button
                type="button"
                disabled={access.busy}
                onClick={() => void mutation.recover()}
              >
                Comprobar guardado
              </button>
              {mutation.progress === 'missing' && (
                <button
                  type="button"
                  disabled={access.busy}
                  onClick={() => {
                    if (pending.command) void mutation.submit(pending.command);
                  }}
                >
                  Reenviar guardado
                </button>
              )}
            </div>
          )}
        {editor?.kind === 'period' && (
          <CalendarPeriodEditor
            initial={editor.item}
            day={day}
            timeZone={timeZone}
            blocked={mutation.locked}
            readMedications={loadMedications}
            readTreatments={loadTreatments}
            recheckSession={recheckSession}
            issue={issue}
            onCreate={(fields) =>
              void mutation.submit({ ...commit(), action: 'create', fields })
            }
            onEdit={(fields) => {
              if (editor.item)
                void mutation.submit({
                  ...commit(),
                  action: 'edit',
                  fields,
                  period: editor.item.period_id,
                  version: editor.item.version,
                });
            }}
            onClose={() => {
              mutation.clearIssue();
              closeEditor();
            }}
          />
        )}
        {editor?.kind === 'schedule' && (
          <CalendarScheduleEditor
            item={editor.item}
            day={day}
            timeZone={timeZone}
            blocked={mutation.locked}
            issue={issue}
            onSave={(fields) =>
              void mutation.submit({
                ...commit(),
                action: 'schedule',
                fields,
                period: editor.item.period_id,
                version: editor.item.version,
              })
            }
            onClose={() => {
              mutation.clearIssue();
              closeEditor();
            }}
          />
        )}
        <div className="calendar-layout">
          <section className="calendar-panel" aria-labelledby="calendar-month">
            <div className="calendar-month-head">
              <h2 id="calendar-month" aria-live="polite">
                {monthLabel(month)}
              </h2>
              <div className="calendar-actions">
                <button
                  type="button"
                  aria-label="Mes anterior"
                  disabled={!previous || controlsLocked}
                  onClick={() => previous && choose(previous)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  disabled={controlsLocked}
                  onClick={() => {
                    const current = localToday();
                    choose(current);
                    if (current === day) refresh();
                  }}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  aria-label="Mes siguiente"
                  disabled={!next || controlsLocked}
                  onClick={() => next && choose(next)}
                >
                  ›
                </button>
              </div>
            </div>
            {monthData.kind === 'loading' && (
              <p role="status">Cargando el mes…</p>
            )}
            {monthData.kind === 'error' && (
              <div className="calendar-actions">
                <p role="alert" className="calendar-error">
                  No se pudo cargar el mes.
                </p>
                <button
                  type="button"
                  onClick={() => setMonthRevision(monthRevision + 1)}
                >
                  Reintentar mes
                </button>
              </div>
            )}
            <MonthGrid
              month={month}
              day={day}
              today={today}
              indicators={monthData.kind === 'ready' ? monthData.data : null}
              disabled={controlsLocked}
              onChoose={choose}
            />
            <p className="calendar-legend">
              <span>
                <b className="calendar-cite">C</b> Consultas
              </span>
              <span>
                <b className="calendar-med">M</b> Medicamentos
              </span>
            </p>
          </section>
          <section
            className="calendar-panel calendar-detail"
            aria-labelledby="calendar-detail"
          >
            <h2
              id="calendar-detail"
              ref={detailHeading}
              tabIndex={-1}
              aria-live="polite"
            >
              {dayLabel(day)}
            </h2>
            {daily.kind === 'loading' && <p role="status">Cargando el día…</p>}
            {daily.kind === 'error' && (
              <div className="calendar-actions">
                <p role="alert" className="calendar-error">
                  No se pudo cargar el día.
                </p>
                <button
                  type="button"
                  onClick={() => setDayRevision(dayRevision + 1)}
                >
                  Reintentar día
                </button>
              </div>
            )}
            {daily.kind === 'ready' && (
              <CalendarDayEntries
                record={daily.data}
                disabled={controlsLocked}
                onEdit={(item) => open({ kind: 'period', item })}
                onSchedule={(item) => open({ kind: 'schedule', item })}
                onIntake={(item, intake) =>
                  void mutation.submit({
                    ...commit(),
                    action: 'intake',
                    version: item.version,
                    period: item.period_id,
                    fields: {
                      taken: intake.status !== 'taken',
                      occurrence_key: intake.occurrence_key,
                      local_date: day,
                      time_zone: timeZone,
                    },
                  })
                }
              />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
