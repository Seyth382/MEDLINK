import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { PAGE_SIZE } from '@/features/history/treatmentsApi';
import {
  collectionPage,
  pageUrl,
  useTreatmentCollection,
  type HistoryAccess,
} from '@/features/history/useTreatments';
import logo from '@/shared/assets/5328d.svg';
import { AccessError } from '@/shared/http';
import {
  AppointmentEditor,
  AppointmentWithdrawDialog,
} from './AppointmentEditor';
import {
  appointmentDate,
  appointmentsPath,
  readAppointments,
  recoverAppointment,
  renewAppointmentCsrf,
  submitAppointment,
  type Appointment,
  type AppointmentCommand,
  type AppointmentFields,
  type AppointmentReceipt,
} from './api';
import type { PendingAppointment } from './usePendingAppointment';
import '@/features/documents/documents.css';
import '@/features/history/history.css';
import './appointments.css';

type Progress = 'idle' | 'writing' | 'checking' | 'missing' | 'uncertain';
const confirmed = {
  create: 'Consulta anotada.',
  edit: 'Consulta actualizada.',
  withdraw: 'Consulta retirada.',
};

const finalRejections = [
  'validation_error',
  'version_conflict',
  'operation_conflict',
];

function offsetText(seconds: number) {
  const absolute = Math.abs(seconds);
  const hours = String(Math.floor(absolute / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((absolute % 3600) / 60)).padStart(2, '0');
  const remainder = absolute % 60;
  const suffix = remainder ? `:${String(remainder).padStart(2, '0')}` : '';
  return `UTC${seconds < 0 ? '−' : '+'}${hours}:${minutes}${suffix}`;
}

export function AppointmentsPage({
  access,
  pending,
}: {
  access: HistoryAccess;
  pending: PendingAppointment;
}) {
  const page = collectionPage(useLocation().search);
  const listing = useTreatmentCollection(
    readAppointments,
    page,
    access,
    appointmentsPath,
  );
  const [editor, setEditor] = useState<{ item: Appointment | null } | null>(
    null,
  );
  const [withdrawing, setWithdrawing] = useState<Appointment | null>(null);
  const [progress, setProgress] = useState<Progress>('idle');
  const [issue, setIssue] = useState<AccessError | null>(null);
  const [message, setMessage] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const sending = useRef(false);
  const checking = useRef(false);
  const locked = access.busy || pending.command !== null || progress !== 'idle';
  const actionsDisabled = locked || editor !== null || withdrawing !== null;
  const data =
    !listing.loading && !listing.error && !listing.invalidPage
      ? listing.data
      : undefined;

  function closeEditor() {
    returnFocus.current = true;
    setEditor(null);
    setIssue(null);
  }

  function finish(command: AppointmentCommand, receipt: AppointmentReceipt) {
    pending.finish(command);
    setProgress('idle');
    closeEditor();
    const offset = receipt.ambiguityOffset;
    setMessage(
      offset === null
        ? confirmed[command.action]
        : `${confirmed[command.action]} Se guardó la primera ocurrencia de la hora repetida (${offsetText(offset)}).`,
    );
    listing.refresh(true);
  }

  async function check(command: AppointmentCommand, signal: AbortSignal) {
    if (checking.current || signal.aborted) return;
    checking.current = true;
    setProgress('checking');
    try {
      const result = await recoverAppointment(command, signal);
      if (!signal.aborted) finish(command, result);
    } catch (error) {
      if (signal.aborted) return;
      const code = error instanceof AccessError ? error.code : undefined;
      setProgress(code === 'not_found' ? 'missing' : 'uncertain');
      if (code === 'session_required') access.retry();
    } finally {
      checking.current = false;
    }
  }

  const recoverAtMount = useEffectEvent((signal: AbortSignal) => {
    if (pending.command) void check(pending.command, signal);
  });

  useLayoutEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    queueMicrotask(() => {
      if (!controller.signal.aborted) recoverAtMount(controller.signal);
    });
    return () => controller.abort();
  }, []);

  useLayoutEffect(() => {
    document.title = 'Consultas | MEDLINK';
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  useLayoutEffect(() => {
    if (
      locked ||
      editor ||
      withdrawing ||
      listing.loading ||
      !returnFocus.current
    )
      return;
    const previous = origin.current;
    const replacement = previous?.id
      ? document.getElementById(previous.id)
      : null;
    (previous?.isConnected
      ? previous
      : (replacement ?? heading.current)
    )?.focus();
    returnFocus.current = false;
    origin.current = null;
  }, [locked, editor, withdrawing, listing.loading]);

  async function send(command: AppointmentCommand) {
    const signal = lifetime.current?.signal;
    if (
      !signal ||
      signal.aborted ||
      access.busy ||
      sending.current ||
      checking.current
    )
      return;
    sending.current = true;
    const retrying = pending.command === command;
    pending.begin(command);
    setIssue(null);
    setMessage('');
    setProgress('writing');
    try {
      const result = await access.privateWrite(
        (csrf) => submitAppointment(command, csrf, signal),
        () => renewAppointmentCsrf(signal),
      );
      if (result.current && !signal.aborted) finish(command, result.value);
    } catch (error) {
      if (signal.aborted) return;
      // Un rechazo de transporte o de sesión deja abierto el primer intento.
      if (
        !(error instanceof AccessError) ||
        (retrying && !finalRejections.includes(error.code)) ||
        [
          'connection_error',
          'invalid_response',
          'unavailable',
          'unexpected_error',
        ].includes(error.code)
      ) {
        await check(command, signal);
        return;
      }
      pending.finish(command);
      setProgress('idle');
      if (
        error.code === 'version_conflict' ||
        error.code === 'not_found' ||
        error.code === 'operation_conflict'
      ) {
        closeEditor();
        listing.refresh(true);
        setIssue(
          new AccessError(
            'La consulta cambió o ya no está disponible. Revisa la agenda actualizada.',
            error.code,
          ),
        );
      } else {
        setIssue(error);
      }
    } finally {
      sending.current = false;
    }
  }

  function save(fields: AppointmentFields, zone: string) {
    const operationId = crypto.randomUUID();
    const item = editor?.item;
    void send(
      item
        ? {
            action: 'edit',
            operationId,
            appointmentId: item.id,
            version: item.version,
            fields,
          }
        : {
            action: 'create',
            operationId,
            fields: { ...fields, time_zone: zone },
          },
    );
  }

  function open(item: Appointment | null, trigger: HTMLButtonElement) {
    origin.current = trigger;
    setMessage('');
    setIssue(null);
    setEditor({ item });
  }

  function closeWithdraw() {
    setWithdrawing(null);
    returnFocus.current = true;
  }

  return (
    <div className="documents history medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main treatment-main appointments-main">
        <div className="documents-heading">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              Consultas
            </h1>
            <p>Tu agenda personal de próximas consultas médicas.</p>
          </div>
          <button
            type="button"
            className="documents-action"
            disabled={actionsDisabled}
            onClick={(event) => open(null, event.currentTarget)}
          >
            Anotar consulta
          </button>
        </div>
        {editor && (
          <AppointmentEditor
            item={editor.item}
            locked={locked}
            errors={issue?.errors ?? {}}
            onSave={save}
            onClose={closeEditor}
          />
        )}
        {withdrawing && (
          <AppointmentWithdrawDialog
            item={withdrawing}
            onClose={closeWithdraw}
            onConfirm={() => {
              closeWithdraw();
              void send({
                action: 'withdraw',
                operationId: crypto.randomUUID(),
                appointmentId: withdrawing.id,
                version: withdrawing.version,
              });
            }}
          />
        )}
        {issue && (
          <p role="alert" className="documents-error">
            {(editor
              ? issue.errors.non_field_errors
              : Object.values(issue.errors).flat()
            )?.join(' ') || issue.message}
          </p>
        )}
        <p role="status" className={message ? 'appointment-notice' : undefined}>
          {message}
        </p>
        {pending.command && (
          <div className="documents-panel">
            {progress === 'writing' ||
            progress === 'checking' ||
            progress === 'idle' ? (
              <p role="status">
                {progress === 'writing'
                  ? 'Guardando consulta…'
                  : 'Comprobando el resultado…'}
              </p>
            ) : (
              <>
                <p role="alert">No se pudo confirmar el resultado del envío.</p>
                <div className="treatment-actions">
                  <button
                    type="button"
                    disabled={access.busy}
                    onClick={() => {
                      const signal = lifetime.current?.signal;
                      if (signal && pending.command)
                        void check(pending.command, signal);
                    }}
                  >
                    Comprobar resultado
                  </button>
                  {progress === 'missing' && (
                    <button
                      type="button"
                      disabled={access.busy}
                      onClick={() => {
                        if (pending.command) void send(pending.command);
                      }}
                    >
                      Reenviar los mismos datos
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
        {listing.invalidPage ? (
          <div className="documents-panel documents-error">
            <p role="alert">Esta página no está disponible.</p>
            <Link to={appointmentsPath}>Volver a la primera página</Link>
          </div>
        ) : listing.loading ? (
          <p role="status">Consultando agenda…</p>
        ) : listing.error ? (
          <div className="documents-panel documents-error">
            <p role="alert">No se pudo consultar tu agenda.</p>
            <button type="button" onClick={() => listing.refresh(!!message)}>
              Consultar de nuevo
            </button>
          </div>
        ) : null}
        {data && (
          <section aria-label="Próximas consultas">
            {data.count === 0 ? (
              <div className="documents-panel">
                <h2>Todavía no tienes próximas consultas</h2>
              </div>
            ) : (
              <ul className="treatment-list">
                {data.results.map((item) => (
                  <li
                    key={item.id}
                    className="documents-panel treatment-document appointment-card"
                  >
                    <h2 id={`appointment-title-${item.id}`}>{item.title}</h2>
                    <p>
                      {appointmentDate(item)}{' '}
                      <span className="appointment-zone">
                        ({item.time_zone})
                      </span>
                    </p>
                    {item.professional && <p>{item.professional}</p>}
                    {item.location && <p>{item.location}</p>}
                    <div className="treatment-actions">
                      <button
                        type="button"
                        id={`edit-appointment-${item.id}`}
                        aria-describedby={`appointment-title-${item.id}`}
                        disabled={actionsDisabled}
                        onClick={(event) => open(item, event.currentTarget)}
                      >
                        Editar consulta
                      </button>
                      <button
                        type="button"
                        id={`withdraw-appointment-${item.id}`}
                        aria-describedby={`appointment-title-${item.id}`}
                        disabled={actionsDisabled}
                        onClick={(event) => {
                          origin.current = event.currentTarget;
                          setMessage('');
                          setIssue(null);
                          setWithdrawing(item);
                        }}
                      >
                        Retirar consulta
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {page && data.count > PAGE_SIZE && (
              <nav className="history-pagination" aria-label="Paginación">
                {page > 1 && (
                  <Link to={pageUrl(appointmentsPath, page - 1)}>
                    Página anterior
                  </Link>
                )}
                <span>
                  Página {page} de {Math.ceil(data.count / PAGE_SIZE)}
                </span>
                {page * PAGE_SIZE < data.count && (
                  <Link to={pageUrl(appointmentsPath, page + 1)}>
                    Página siguiente
                  </Link>
                )}
              </nav>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
