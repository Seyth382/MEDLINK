import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, NavLink } from 'react-router';
import logo from '@/shared/assets/5328d.svg';
import { AccessError } from '@/shared/http';
import {
  actionEffects,
  actionLabels,
  administrationPath,
  administrationSections,
  auditActionLabel,
  commitConfirmation,
  readAccountDetail,
  readAccounts,
  readAudit,
  readConfirmation,
  reasons,
  roles,
  searchAccounts,
  statuses,
  type AccountAction,
  type AccountDetail,
  type AccountRow,
  type AdministrationSection,
  type AuditEvent,
  type Confirmation,
  type Page,
} from './api';
import {
  useAdministrationAccess,
  useAdministrationRead,
  type Access,
} from './useAdministrationAccess';
import './administration.css';

const descriptions: Record<AdministrationSection, string> = {
  cuentas: 'Consulta cuentas y gestiona su acceso a MEDLINK.',
  personal: 'Consulta las cuentas con funciones de Soporte o Administración.',
  auditoria: 'Consulta quién hizo cada cambio administrativo y cuándo.',
};
const uncertainCodes = new Set([
  'connection_error',
  'invalid_response',
  'unexpected_error',
  'unavailable',
]);
const refreshCodes = new Set([
  'account_revision_changed',
  'action_unavailable',
  'confirmation_conflict',
  'not_found',
]);

type AdministrationAccess = ReturnType<typeof useAdministrationAccess>;
type AccountSection = Exclude<AdministrationSection, 'auditoria'>;

export function AdministrationPage({
  owner,
  section,
  access,
}: {
  owner: number;
  section: AdministrationSection;
  access: Access;
}) {
  const connection = useAdministrationAccess(access);
  const title = administrationSections.find(
    (item) => item.path === section,
  )?.title;
  const heading = useRef<HTMLHeadingElement | null>(null);
  const [logoutError, setLogoutError] = useState('');

  useLayoutEffect(() => {
    document.title = `${title} · Administración | MEDLINK`;
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  async function logout() {
    setLogoutError('');
    try {
      await access.mutate('logout', {});
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'No se pudo cerrar la sesión.',
      );
    }
  }

  return (
    <div className="administration medlink-visual">
      <header className="administration-header">
        <Link className="administration-brand" to="/inicio">
          <img src={logo} alt="MEDLINK" width="127" height="61" />
        </Link>
        <span className="administration-app-label">Administración</span>
        <div className="administration-exit">
          <Link to="/inicio">Volver a Inicio</Link>
          <button
            type="button"
            disabled={access.busy}
            onClick={() => void logout()}
          >
            {access.busy ? 'Procesando…' : 'Cerrar sesión'}
          </button>
        </div>
      </header>

      <div className="administration-layout">
        <nav className="administration-navigation" aria-label="Administración">
          {administrationSections.map(({ path, title: label }) => (
            <NavLink key={path} to={`${administrationPath}/${path}`} end>
              {label}
            </NavLink>
          ))}
        </nav>
        <main className="administration-main">
          <header className="administration-intro">
            <h1 ref={heading} tabIndex={-1}>
              {title}
            </h1>
            <p>{descriptions[section]}</p>
          </header>
          {access.notice && (
            <p role="status" className="administration-session-message">
              {access.notice}
            </p>
          )}
          {logoutError && (
            <p role="alert" className="administration-session-message">
              {logoutError}
            </p>
          )}
          {connection.invalidated ? (
            <p role="status">Comprobando el acceso a Administración…</p>
          ) : section === 'auditoria' ? (
            <AuditPanel owner={owner} run={connection.run} />
          ) : (
            <AccountDirectory
              section={section}
              owner={owner}
              run={connection.run}
              accessBusy={access.busy}
            />
          )}
        </main>
      </div>
    </div>
  );
}

type Run = AdministrationAccess['run'];

function AccountDirectory({
  section,
  owner,
  run,
  accessBusy,
}: {
  section: AccountSection;
  owner: number;
  run: Run;
  accessBusy: boolean;
}) {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string>();
  const [listVersion, setListVersion] = useState(0);
  const [detailVersion, setDetailVersion] = useState(0);
  const [action, setAction] = useState<AccountAction>();
  const [reason, setReason] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [uncertain, setUncertain] = useState<{
    target: string;
    command: Confirmation;
  }>();
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const inFlight = useRef(false);
  const origin = useRef<HTMLButtonElement | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const searchSubmit = useRef<HTMLButtonElement | null>(null);

  const refreshList = useCallback(
    () => setListVersion((version) => version + 1),
    [],
  );
  const refreshDetail = useCallback(
    () => setDetailVersion((version) => version + 1),
    [],
  );

  const loadList = useCallback(
    (signal: AbortSignal) =>
      run(async (session, requestSignal) => {
        if (section === 'cuentas' && submittedQuery) {
          const result = await session.privateQuery(
            (csrf) =>
              searchAccounts(owner, submittedQuery, page, csrf, requestSignal),
            () => !requestSignal.aborted,
          );
          return result.current ? result.value : undefined;
        }
        return readAccounts(owner, section, page, requestSignal);
      }, signal),
    [owner, page, run, section, submittedQuery],
  );
  const loadDetail = useCallback(
    (signal: AbortSignal) =>
      run(
        (_, requestSignal) =>
          selected
            ? readAccountDetail(owner, selected, requestSignal)
            : Promise.resolve(undefined),
        signal,
      ),
    [owner, run, selected],
  );

  // The coordinator never starts a private query while another write is active.
  const listing = useAdministrationRead(loadList, !accessBusy, listVersion);
  const detail = useAdministrationRead(
    loadDetail,
    Boolean(selected),
    detailVersion,
  );
  const pageUnavailable =
    page > 1 &&
    ((listing.kind === 'error' &&
      listing.error instanceof AccessError &&
      listing.error.code === 'not_found') ||
      (listing.kind === 'ready' && listing.data.items.length === 0));
  const blocked = waiting || accessBusy || uncertain !== undefined;

  function resetSelection() {
    setSelected(undefined);
    setAction(undefined);
    setReason('');
    setNotice(undefined);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) return;
    setPage(1);
    setSubmittedQuery(query.trim());
    resetSelection();
    refreshList();
    searchSubmit.current?.focus();
  }

  function changePage(next: number) {
    setPage(next);
    resetSelection();
  }

  function choose(account: AccountRow) {
    setSelected(account.id);
    setAction(undefined);
    setReason('');
    setNotice(undefined);
    refreshDetail();
  }

  function cancel() {
    setAction(undefined);
    setReason('');
    origin.current?.focus();
  }

  function refreshAfterChange() {
    setPage(1);
    refreshList();
    refreshDetail();
  }

  async function recover(target: string, command: Confirmation) {
    try {
      const [confirmed, currentDetail] = await Promise.all([
        run((_, signal) => readConfirmation(owner, target, command, signal)),
        run((_, signal) => readAccountDetail(owner, target, signal)),
      ]);
      if (confirmed === undefined || currentDetail === undefined) return;
      setUncertain(undefined);
      refreshAfterChange();
      setNotice(
        confirmed
          ? { message: 'Cambio aplicado. Puedes consultarlo en Auditoría.' }
          : {
              message:
                'El cambio aún no figura en Auditoría. Revisa la cuenta antes de decidir si vuelves a confirmar.',
              error: true,
            },
      );
    } catch {
      setUncertain({ target, command });
      setNotice({
        message:
          'El resultado sigue sin confirmar. Compruébalo antes de volver a actuar.',
        error: true,
      });
    }
  }

  async function confirm(
    event: FormEvent<HTMLFormElement>,
    account: AccountDetail,
  ) {
    event.preventDefault();
    if (!action || !reason || blocked || inFlight.current) return;
    const command = {
      action: action.code,
      reason,
      revision: account.revision,
      request_id: crypto.randomUUID(),
    };
    const target = account.id;
    inFlight.current = true;
    setWaiting(true);
    setNotice(undefined);
    try {
      const result = await run((session) =>
        session.privateWrite((csrf) =>
          commitConfirmation(owner, target, command, csrf),
        ),
      );
      if (!result?.current) return;
      setAction(undefined);
      refreshAfterChange();
      setNotice({
        message: 'Cambio aplicado. Puedes consultarlo en Auditoría.',
      });
    } catch (error) {
      if (!(error instanceof AccessError) || uncertainCodes.has(error.code)) {
        setAction(undefined);
        await recover(target, command);
      } else if (refreshCodes.has(error.code)) {
        setAction(undefined);
        refreshAfterChange();
        setNotice({
          message:
            'La cuenta cambió. Revisa su estado antes de volver a confirmar.',
          error: true,
        });
      } else {
        setNotice({
          message:
            error.code === 'csrf_failed'
              ? 'La protección de seguridad se renovó. Vuelve a confirmar.'
              : error.message,
          error: true,
        });
      }
    } finally {
      inFlight.current = false;
      setWaiting(false);
    }
  }

  async function verify() {
    if (!uncertain || inFlight.current) return;
    inFlight.current = true;
    setWaiting(true);
    try {
      await recover(uncertain.target, uncertain.command);
    } finally {
      inFlight.current = false;
      setWaiting(false);
    }
  }

  return (
    <div className="administration-workspace">
      <section
        className="administration-surface administration-directory"
        aria-label="Directorio"
      >
        {section === 'cuentas' && (
          <form className="administration-search" onSubmit={search}>
            <label htmlFor="administration-query">Correo o ID de cuenta</label>
            <div>
              <input
                id="administration-query"
                ref={searchInput}
                type="search"
                autoComplete="off"
                maxLength={254}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                disabled={blocked}
              />
              <button
                ref={searchSubmit}
                className="administration-primary"
                type="submit"
                disabled={blocked}
              >
                Buscar
              </button>
              {submittedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSubmittedQuery('');
                    setPage(1);
                    resetSelection();
                    searchInput.current?.focus();
                  }}
                  disabled={blocked}
                >
                  Limpiar
                </button>
              )}
            </div>
          </form>
        )}
        {listing.kind === 'loading' ? (
          <p role="status">Cargando cuentas…</p>
        ) : pageUnavailable ? (
          <>
            <p role="alert">Esta página ya no está disponible.</p>
            <button
              type="button"
              disabled={blocked}
              onClick={() => changePage(1)}
            >
              Volver a la primera página
            </button>
          </>
        ) : listing.kind === 'error' ? (
          <ReadError
            message={
              submittedQuery
                ? 'No se pudo realizar la búsqueda.'
                : 'No se pudieron consultar las cuentas.'
            }
            retry={refreshList}
            disabled={blocked}
          />
        ) : listing.data.items.length === 0 ? (
          <p role="status">No hay cuentas que mostrar.</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th scope="col">Cuenta</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {listing.data.items.map((account) => (
                  <tr key={account.id} data-selected={selected === account.id}>
                    <td>
                      <button
                        type="button"
                        className="administration-account-link"
                        aria-pressed={selected === account.id}
                        disabled={blocked}
                        onClick={() => choose(account)}
                      >
                        <strong>{account.email}</strong>
                        <small>
                          ID {account.id}
                          {section === 'personal' &&
                            ' · ' + roles[account.role]}
                        </small>
                      </button>
                    </td>
                    <td>
                      <Status value={account.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageControl
              data={listing.data}
              move={changePage}
              disabled={blocked}
            />
          </>
        )}
      </section>

      <section
        className="administration-surface administration-detail"
        aria-labelledby="administration-detail-heading"
      >
        <h2 id="administration-detail-heading">Detalle de cuenta</h2>
        {selected === undefined ? (
          <p>Selecciona una cuenta del directorio.</p>
        ) : detail.kind === 'loading' ? (
          <p role="status">Cargando el detalle…</p>
        ) : detail.kind === 'error' ? (
          <ReadError
            message={
              detail.error instanceof AccessError &&
              detail.error.code === 'not_found'
                ? 'La cuenta ya no está disponible.'
                : 'No se pudo consultar la cuenta.'
            }
            retry={refreshDetail}
            disabled={blocked}
          />
        ) : (
          <>
            <dl>
              <div>
                <dt>ID</dt>
                <dd>{detail.data.id}</dd>
              </div>
              <div>
                <dt>Correo</dt>
                <dd>{detail.data.email}</dd>
              </div>
              <div>
                <dt>Rol</dt>
                <dd>{roles[detail.data.role]}</dd>
              </div>
              <div>
                <dt>Estado de acceso</dt>
                <dd>
                  <Status value={detail.data.status} />
                </dd>
              </div>
            </dl>

            <div className="administration-actions">
              {detail.data.actions.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  aria-expanded={action?.code === item.code}
                  disabled={blocked}
                  onClick={(event) => {
                    origin.current = event.currentTarget;
                    setAction(item);
                    setReason('');
                    setNotice(undefined);
                  }}
                >
                  {actionLabels[item.code]}
                </button>
              ))}
            </div>
            {action && (
              <form
                key={action.code}
                className="administration-confirm"
                aria-label={actionLabels[action.code]}
                onSubmit={(event) => void confirm(event, detail.data)}
              >
                <h3>{actionLabels[action.code]}</h3>
                <p>
                  <strong>{detail.data.email}</strong>
                </p>
                <p>{actionEffects[action.code]}</p>
                <label htmlFor="administration-reason">
                  Motivo administrativo
                </label>
                <select
                  id="administration-reason"
                  ref={focusReason}
                  required
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  disabled={blocked}
                >
                  <option value="">Selecciona un motivo</option>
                  {action.reasons.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <div className="administration-actions">
                  <button
                    className="administration-primary"
                    type="submit"
                    disabled={blocked || !reason}
                  >
                    Confirmar
                  </button>
                  <button type="button" onClick={cancel} disabled={blocked}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </>
        )}
        {notice && (
          <p
            className="administration-notice"
            role={notice.error ? 'alert' : 'status'}
          >
            {notice.message}
          </p>
        )}
        {uncertain && (
          <button
            type="button"
            disabled={waiting || accessBusy}
            onClick={() => void verify()}
          >
            Comprobar resultado
          </button>
        )}
      </section>
    </div>
  );
}

function Status({ value }: { value: AccountRow['status'] }) {
  return (
    <span className="administration-status" data-state={value}>
      {statuses[value]}
    </span>
  );
}

function focusReason(node: HTMLSelectElement | null) {
  node?.focus();
}

function ReadError({
  message,
  retry,
  disabled,
}: {
  message: string;
  retry: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <p role="alert">{message}</p>
      <button type="button" onClick={retry} disabled={disabled}>
        Volver a consultar
      </button>
    </>
  );
}

function PageControl<T>({
  data,
  move,
  disabled,
}: {
  data: Page<T>;
  move: (page: number) => void;
  disabled?: boolean;
}) {
  if (data.pages === 1) return null;
  return (
    <nav className="administration-pages" aria-label="Páginas de resultados">
      <button
        type="button"
        disabled={disabled || data.page === 1}
        onClick={() => move(data.page - 1)}
      >
        Anterior
      </button>
      <span>
        Página {data.page} de {data.pages}
      </span>
      <button
        type="button"
        disabled={disabled || data.page === data.pages}
        onClick={() => move(data.page + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}

const date = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function AuditPanel({ owner, run }: { owner: number; run: Run }) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const load = useCallback(
    (signal: AbortSignal) =>
      run((_, requestSignal) => readAudit(owner, page, requestSignal), signal),
    [owner, page, run],
  );
  const audit = useAdministrationRead(load, true, attempt);

  return (
    <section
      className="administration-surface administration-audit"
      aria-label="Registro de auditoría"
    >
      {audit.kind === 'loading' ? (
        <p role="status">Cargando actuaciones…</p>
      ) : audit.kind === 'error' ? (
        <ReadError
          message="No se pudo consultar la auditoría."
          retry={() => setAttempt((previous) => previous + 1)}
        />
      ) : audit.data.items.length === 0 ? (
        <p role="status">Todavía no hay actuaciones registradas.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th scope="col">Acción y resultado</th>
                <th scope="col">Actor y fecha</th>
              </tr>
            </thead>
            <tbody>
              {audit.data.items.map((event) => (
                <AuditRow key={event.id} event={event} />
              ))}
            </tbody>
          </table>
          <PageControl data={audit.data} move={setPage} />
        </>
      )}
    </section>
  );
}

function AuditRow({ event }: { event: AuditEvent }) {
  return (
    <tr>
      <td>
        <strong>
          {auditActionLabel(event)} · Cuenta {event.target}
        </strong>
        <small>{reasons[event.reason]} · Aplicada</small>
      </td>
      <td>
        <strong>
          {event.origin === 'account' ? 'Cuenta' : 'Operador'} {event.actor}
        </strong>
        <small>
          <time dateTime={event.occurred_at}>
            {date.format(new Date(event.occurred_at))}
          </time>
        </small>
      </td>
    </tr>
  );
}
