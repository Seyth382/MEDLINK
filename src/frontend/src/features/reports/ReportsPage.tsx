import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { historyPageNumber } from '@/features/history/api';
import logo from '@/shared/assets/5328d.svg';
import {
  reportStates,
  validUuid,
  type Action,
  type Group,
  type ReportSummary,
} from './api';
import { useReports } from './useReports';
import '@/features/documents/documents.css';
import '@/features/sharing/sharing.css';
import './reports.css';

const moment = (value: string) => new Date(value).toLocaleString('es-CL');
function Reference({ report }: { report: ReportSummary }) {
  return (
    <dl className="sharing-metadata">
      <dt>Documento de origen</dt>
      <dd>{report.document_title}</dd>
      <dt>Autoría</dt>
      <dd>
        @{report.author_reference.username} ·{' '}
        {report.author_reference.display_name || 'Cuenta autora'}
        {report.author_reference.profession &&
          ` · Profesión declarada: ${report.author_reference.profession}`}
      </dd>
      <dt>Titular</dt>
      <dd>
        @{report.owner_reference.username} ·{' '}
        {report.owner_reference.display_name || 'Cuenta titular'}
      </dd>
      <dt>Fecha del informe</dt>
      <dd>{report.report_date ?? 'Sin fecha indicada'}</dd>
      <dt>Estado</dt>
      <dd>{reportStates[report.state]}</dd>
      <dt>Última actividad</dt>
      <dd>{moment(report.updated_at)}</dd>
      {report.submitted_at && (
        <>
          <dt>Envío</dt>
          <dd>{moment(report.submitted_at)}</dd>
        </>
      )}
      {report.decided_at && (
        <>
          <dt>
            {report.state === 'accepted'
              ? 'Aceptación por el titular'
              : report.state === 'withdrawn'
                ? 'Retirada por el autor'
                : 'Rechazo por el titular'}
          </dt>
          <dd>{moment(report.decided_at)}</dd>
        </>
      )}
    </dl>
  );
}
export function ReportsPage({
  access,
  group,
  creating = false,
}: {
  access: ReturnType<typeof useAccess>;
  group: Group;
  creating?: boolean;
}) {
  const { reportId } = useParams();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const accessId = params.get('acceso');
  const correctionId = params.get('correccion');
  const documentId = params.get('documento');
  const page = historyPageNumber(location.search);
  const invalid = [reportId, accessId, correctionId, documentId].some(
    (v) => v != null && !validUuid(v),
  );
  const c = useReports(
    access,
    group,
    invalid ? null : (reportId ?? null),
    creating && !invalid,
    invalid ? null : page,
    accessId,
    correctionId,
    documentId,
  );
  const [confirmation, setConfirmation] = useState<Action | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const confirmBox = useRef<HTMLDivElement>(null);
  const title = creating
    ? 'Redactar informe'
    : reportId
      ? group === 'own'
        ? 'Mi informe'
        : 'Informe recibido'
      : group === 'own'
        ? 'Mis informes'
        : 'Informes recibidos';
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus();
  }, [title]);
  useLayoutEffect(() => {
    if (c.error || c.notice || c.blocked) feedback.current?.focus();
  }, [c.error, c.notice, c.blocked]);
  useLayoutEffect(() => {
    if (confirmation) confirmBox.current?.focus();
  }, [confirmation]);
  const disabled = access.busy || c.working || c.blocked || c.loading;
  const report = c.report;
  const prefix = group === 'own' ? '/informes/propios' : '/informes/recibidos';
  const context = documentId ? `&documento=${documentId}` : '';
  const listUrl = `${prefix}?page=${page ?? 1}${context}`;
  return (
    <div className="documents medlink-visual reports">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main">
        <nav aria-label="Informes">
          <Link to="/informes/propios">Mis informes</Link>
          <Link to="/informes/recibidos">Informes recibidos</Link>
          <Link to="/documentos/recibidos">Documentos recibidos</Link>
          <Link to="/historial">Mi historial</Link>
        </nav>
        <div className="documents-heading">
          <div>
            <p className="documents-eyebrow">COLABORACIÓN CON TU PERMISO</p>
            <h1 ref={heading} tabIndex={-1}>
              {title}
            </h1>
            <p>
              Una propuesta se incorpora al historial cuando su titular la
              acepta.
            </p>
          </div>
          <span className="documents-private">Acceso privado</span>
        </div>
        <div ref={feedback} tabIndex={-1}>
          {c.error && (
            <p role="alert" className="documents-error">
              {c.error}
            </p>
          )}
          {c.notice && <p role="status">{c.notice}</p>}
          {c.blocked && (
            <section className="documents-error">
              <p>
                El resultado del cambio es incierto o la versión cambió.
                Recupera el estado antes de continuar.
              </p>
              <button
                disabled={access.busy || c.working}
                onClick={() => {
                  setConfirmation(null);
                  c.recover();
                }}
              >
                Recuperar estado guardado
              </button>
            </section>
          )}
        </div>
        {invalid ||
        (!creating && !reportId && (page === null || c.invalidPage)) ? (
          <section className="documents-panel">
            <p role="alert">Esta página de informes no existe.</p>
            <Link to={prefix}>Volver a la primera página</Link>
          </section>
        ) : c.loading ? (
          <p role="status">Consultando informes…</p>
        ) : (
          <>
            {c.error && !c.blocked && (
              <button disabled={access.busy || c.working} onClick={c.retry}>
                Consultar de nuevo
              </button>
            )}
            {!creating && !reportId && c.list && (
              <section className="documents-panel">
                <h2>
                  {group === 'own'
                    ? 'Borradores y envíos propios'
                    : 'Propuestas y decisiones'}
                </h2>
                <p>
                  {c.list.count} {c.list.count === 1 ? 'informe' : 'informes'} ·
                  Página {page}
                </p>
                {!c.list.count && (
                  <p>
                    {group === 'own'
                      ? 'Todavía no hay informes propios. Para redactar, abre un documento recibido con permiso de aporte.'
                      : 'Todavía no hay informes recibidos.'}
                  </p>
                )}
                <ul className="sharing-list">
                  {c.list.results.map((r) => (
                    <li key={r.id}>
                      <h3>
                        <Link to={`${prefix}/${r.id}?page=${page}${context}`}>
                          {r.title || 'Borrador sin título'}
                        </Link>
                      </h3>
                      <p>
                        {reportStates[r.state]} ·{' '}
                        {r.report_date ?? 'Sin fecha indicada'}
                      </p>
                      <p>
                        Documento: {r.document_title} · Autor: @
                        {r.author_reference.username} · Titular: @
                        {r.owner_reference.username}
                      </p>
                      <p>Última actividad: {moment(r.updated_at)}</p>
                    </li>
                  ))}
                </ul>
                <nav aria-label="Páginas de informes">
                  {c.list.previous && (
                    <Link to={`${prefix}?page=${c.list.previous}${context}`}>
                      Página anterior
                    </Link>
                  )}
                  {c.list.next && (
                    <Link to={`${prefix}?page=${c.list.next}${context}`}>
                      Página siguiente
                    </Link>
                  )}
                </nav>
              </section>
            )}
            {(report || (creating && c.source)) && (
              <section className="documents-panel">
                {report ? (
                  <>
                    <h2>{report.title || 'Borrador sin título'}</h2>
                    <Reference report={report} />
                  </>
                ) : (
                  <>
                    <h2>
                      {correctionId
                        ? 'Nueva corrección vinculada'
                        : 'Nueva propuesta'}
                    </h2>
                    <p>Documento: {c.source?.document.title}</p>
                    <p>
                      Titular: @{c.source?.owner_reference.username} ·{' '}
                      {c.source?.owner_reference.display_name}
                    </p>
                    <p>Guardado explícito y privado; guardar no envía.</p>
                  </>
                )}
                {c.editable ? (
                  <fieldset disabled={disabled} className="reports-editor">
                    <legend>Texto del informe</legend>
                    <label>
                      Título
                      <input
                        value={c.form.title}
                        maxLength={160}
                        onChange={(e) => {
                          setConfirmation(null);
                          c.setForm({ ...c.form, title: e.target.value });
                        }}
                      />
                    </label>
                    <label>
                      Fecha del informe (opcional)
                      <input
                        type="date"
                        value={c.form.report_date ?? ''}
                        onChange={(e) => {
                          setConfirmation(null);
                          c.setForm({
                            ...c.form,
                            report_date: e.target.value || null,
                          });
                        }}
                      />
                    </label>
                    <div className="reports-field">
                      <label htmlFor="report-content">Contenido</label>
                      <textarea
                        id="report-content"
                        rows={12}
                        maxLength={10000}
                        value={c.form.content}
                        onChange={(e) => {
                          setConfirmation(null);
                          c.setForm({ ...c.form, content: e.target.value });
                        }}
                      />
                    </div>
                    <p>
                      {c.form.content.length}/10.000 caracteres ·{' '}
                      {c.dirty ? 'Cambios sin guardar' : 'Sin cambios locales'}
                    </p>
                    <div className="sharing-actions">
                      <button
                        onClick={() => {
                          setConfirmation(null);
                          c.command('save');
                        }}
                      >
                        Guardar borrador
                      </button>
                      <button
                        disabled={
                          !c.form.title.trim() || !c.form.content.trim()
                        }
                        onClick={() => setConfirmation('submit')}
                      >
                        Revisar envío
                      </button>
                    </div>
                  </fieldset>
                ) : (
                  report && <div className="reports-text">{report.content}</div>
                )}
                {report?.correction_of_id && (
                  <p>
                    Corrección de{' '}
                    <Link to={`${prefix}/${report.correction_of_id}`}>
                      un informe anterior
                    </Link>
                    . Esta propuesta no sustituye la anterior.
                  </p>
                )}
                {report && report.state !== 'draft' && (
                  <>
                    <p>
                      Identificación histórica al habilitar el aporte el{' '}
                      {moment(report.contribution_granted_at)}. Puede diferir
                      del perfil actual.
                    </p>
                    <p>
                      La aceptación incorpora el informe; no acredita al autor
                      ni equivale a validación clínica de MEDLINK.
                    </p>
                    <div className="sharing-actions">
                      {report.state === 'pending' &&
                        (group === 'own' ? (
                          <button
                            disabled={disabled}
                            onClick={() => setConfirmation('withdraw')}
                          >
                            Retirar informe
                          </button>
                        ) : (
                          <>
                            <button
                              disabled={disabled}
                              onClick={() => setConfirmation('accept')}
                            >
                              Aceptar informe
                            </button>
                            <button
                              disabled={disabled}
                              onClick={() => setConfirmation('reject')}
                            >
                              Rechazar informe
                            </button>
                          </>
                        ))}
                    </div>
                    {group === 'own' && (
                      <Link to={`/informes/nuevo?correccion=${report.id}`}>
                        Preparar corrección vinculada
                      </Link>
                    )}
                  </>
                )}
                <nav aria-label="Procedencia del informe">
                  <Link
                    to={
                      group === 'received'
                        ? `/documentos/${report?.document_id}`
                        : `/documentos/recibidos/${report?.access_id ?? c.source?.id}`
                    }
                  >
                    Consultar documento de origen (sujeto a permiso vigente)
                  </Link>
                  <Link to={listUrl}>Volver al listado</Link>
                  {report && (
                    <Link to={`${prefix}/${report.id}`}>
                      Enlace permanente del informe
                    </Link>
                  )}
                </nav>
              </section>
            )}
            {confirmation && (
              <div className="sharing-confirm" ref={confirmBox} tabIndex={-1}>
                <h2>
                  {confirmation === 'submit'
                    ? 'Confirmar envío'
                    : confirmation === 'accept'
                      ? 'Confirmar aceptación'
                      : confirmation === 'reject'
                        ? 'Confirmar rechazo'
                        : 'Confirmar retirada'}
                </h2>
                {confirmation === 'submit' ? (
                  <>
                    <p>
                      Documento:{' '}
                      {report?.document_title ?? c.source?.document.title} ·
                      Titular: @
                      {report?.owner_reference.username ??
                        c.source?.owner_reference.username}
                    </p>
                    <h3>{c.form.title}</h3>
                    <p>Fecha: {c.form.report_date ?? 'Sin fecha indicada'}</p>
                    <div className="reports-text">{c.form.content}</div>
                    <p>
                      El envío fija este contenido. El titular decidirá si lo
                      incorpora.
                    </p>
                  </>
                ) : (
                  <p>
                    {confirmation === 'accept'
                      ? 'Se incorporará al historial este informe completo conservando su autoría.'
                      : confirmation === 'reject'
                        ? 'Se conservará el envío rechazado fuera del historial.'
                        : 'Se conservará el envío retirado y no podrá aceptarse.'}{' '}
                    La decisión es definitiva para esta propuesta.
                  </p>
                )}
                <button
                  disabled={disabled}
                  onClick={() => {
                    const action = confirmation;
                    setConfirmation(null);
                    c.command(action);
                  }}
                >
                  Confirmar{' '}
                  {confirmation === 'submit'
                    ? 'envío'
                    : confirmation === 'accept'
                      ? 'aceptación'
                      : confirmation === 'reject'
                        ? 'rechazo'
                        : 'retirada'}
                </button>
                <button
                  disabled={disabled}
                  onClick={() => setConfirmation(null)}
                >
                  Cancelar
                </button>
              </div>
            )}
          </>
        )}
        {c.working && <p role="status">Consultando o guardando…</p>}
      </main>
    </div>
  );
}
