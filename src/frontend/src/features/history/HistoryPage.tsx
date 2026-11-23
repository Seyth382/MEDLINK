import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import logo from '@/shared/assets/5328d.svg';
import { AccessError } from '@/shared/http';
import {
  historyPageNumber,
  readHistory,
  type HistoryPage as Page,
} from './api';
import '@/features/documents/documents.css';
import './history.css';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; invalidPage: boolean }
  | { kind: 'ready'; data: Page };

export function HistoryPage({
  access,
}: {
  access: ReturnType<typeof useAccess>;
}) {
  const location = useLocation();
  const page = historyPageNumber(location.search);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [retry, setRetry] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const retrySession = useRef(access.retry);
  useLayoutEffect(() => {
    retrySession.current = access.retry;
  });
  useLayoutEffect(() => {
    document.title = 'Cronología | MEDLINK';
    heading.current?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    if (page === null) return;
    const controller = new AbortController();
    let current = true;
    void readHistory(page, controller.signal)
      .then((data) => {
        if (current) setState({ kind: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!current) return;
        if (error instanceof AccessError && error.code === 'session_required')
          retrySession.current();
        setState({
          kind: 'error',
          invalidPage:
            error instanceof AccessError && error.code === 'invalid_page',
        });
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [page, retry]);

  const invalidPage =
    page === null || (state.kind === 'error' && state.invalidPage);
  const data = state.kind === 'ready' ? state.data : null;
  const dated =
    data?.results.filter((entry) => entry.emission_date !== null) ?? [];
  const undated =
    data?.results.filter((entry) => entry.emission_date === null) ?? [];
  const navigation = (to: string, text: string) =>
    access.busy ? (
      <span aria-disabled="true">{text}</span>
    ) : (
      <Link to={to}>{text}</Link>
    );
  function entries(items: Page['results']) {
    return (
      <ul className="history-entries">
        {items.map((entry) => (
          <li key={`${entry.entry_type}:${entry.entry_id}`}>
            <article className="documents-panel history-card">
              <span className="documents-category">
                {entry.entry_type === 'report'
                  ? 'Informe aportado'
                  : 'Laboratorio'}
              </span>
              <h3>{entry.title}</h3>
              <p>
                {entry.emission_date ? (
                  <>
                    {entry.entry_type === 'report'
                      ? 'Fecha del informe:'
                      : 'Fecha de emisión:'}{' '}
                    <time dateTime={entry.emission_date}>
                      {calendarDate(entry.emission_date)}
                    </time>
                  </>
                ) : entry.entry_type === 'laboratory' &&
                  entry.date_mode === 'unresolved' ? (
                  'Fecha de emisión en conflicto'
                ) : entry.entry_type === 'report' ? (
                  'Fecha del informe no indicada'
                ) : (
                  'Fecha de emisión no indicada'
                )}
              </p>
              {entry.entry_type === 'laboratory' &&
                entry.date_mode === 'corrected' && (
                  <p className="history-correction">
                    Fecha corregida por el titular
                  </p>
                )}
              {entry.entry_type === 'laboratory' ? (
                <p>
                  {entry.result_count}{' '}
                  {entry.result_count === 1
                    ? 'resultado incluido'
                    : 'resultados incluidos'}
                </p>
              ) : (
                <p>
                  Autoría: @{entry.author_reference.username} ·{' '}
                  {entry.author_reference.display_name}
                </p>
              )}
              <p className="documents-muted">
                {entry.entry_type === 'report'
                  ? 'Aceptado el'
                  : 'Confirmado el'}{' '}
                <time dateTime={entry.confirmed_at}>
                  {new Intl.DateTimeFormat('es-CL', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(entry.confirmed_at))}
                </time>
              </p>
              <nav aria-label={`Consultar ${entry.title}`}>
                {navigation(
                  entry.entry_type === 'report'
                    ? `/informes/recibidos/${entry.entry_id}`
                    : `/documentos/${entry.document_id}/revision`,
                  entry.entry_type === 'report'
                    ? 'Ver informe'
                    : 'Ver resultados',
                )}
                {navigation(
                  `/documentos/${entry.document_id}`,
                  'Documento de origen',
                )}
              </nav>
            </article>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="documents history medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        {navigation('/inicio', 'Volver al inicio')}
      </header>
      <main className="documents-main">
        <nav aria-label="Historial">
          {navigation('/inicio', 'Inicio')}
          {navigation('/documentos', 'Mis documentos')}
          {navigation('/historial', 'Tratamientos')}
        </nav>
        <div className="documents-heading">
          <div>
            <p className="documents-eyebrow">TU ESPACIO PERSONAL</p>
            <h1 tabIndex={-1} ref={heading}>
              Cronología
            </h1>
            <p>
              Laboratorios confirmados e informes aceptados, con su autoría y
              documento de origen.
            </p>
          </div>
          <span className="documents-private">Acceso privado</span>
        </div>
        {invalidPage ? (
          <div className="documents-panel documents-error">
            <p role="alert">
              Esta página del historial no existe. Vuelve a la primera para
              consultar tus resultados.
            </p>
            {navigation('/historial/cronologia', 'Volver a la primera página')}
          </div>
        ) : state.kind === 'loading' ? (
          <p role="status">Consultando historial…</p>
        ) : state.kind === 'error' ? (
          <div className="documents-panel documents-error">
            <p role="alert">
              No se pudo consultar el historial. Vuelve a intentar.
            </p>
            <button
              disabled={access.busy}
              onClick={() => {
                setState({ kind: 'loading' });
                setRetry((value) => value + 1);
              }}
            >
              Consultar de nuevo
            </button>
          </div>
        ) : data?.count === 0 ? (
          <section className="documents-panel documents-empty">
            <h2>Todavía no hay antecedentes confirmados</h2>
            <p>
              Este historial reúne laboratorios confirmados e informes
              aceptados; no representa todos tus antecedentes de salud. Puedes
              cargar o revisar un documento para empezar.
            </p>
            {navigation('/documentos', 'Ir a Documentos')}
          </section>
        ) : (
          data && (
            <>
              <p className="history-count">
                {data.count} {data.count === 1 ? 'antecedente' : 'antecedentes'}{' '}
                · Página {page} de {Math.ceil(data.count / 20)}
              </p>
              {dated.length > 0 && (
                <section aria-label="Con fecha de emisión">
                  <h2 className="history-group">Con fecha de emisión</h2>
                  {entries(dated)}
                </section>
              )}
              {undated.length > 0 && (
                <section aria-labelledby="undated-heading">
                  <h2 id="undated-heading" className="history-group">
                    Sin fecha definida
                  </h2>
                  {entries(undated)}
                </section>
              )}
              <nav
                className="history-pagination"
                aria-label="Páginas del historial"
              >
                {data.previous !== null &&
                  navigation(
                    `/historial/cronologia?page=${data.previous}`,
                    'Página anterior',
                  )}
                {data.next !== null &&
                  navigation(
                    `/historial/cronologia?page=${data.next}`,
                    'Página siguiente',
                  )}
              </nav>
            </>
          )
        )}
      </main>
    </div>
  );
}

function calendarDate(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}
