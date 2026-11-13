import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import {
  CATEGORIES,
  readDocument,
  type MedicalDocument,
} from '@/features/documents/api';
import {
  readUsername,
  searchProfiles,
  type Search,
  type SearchResult,
  type Candidate,
} from '@/features/profile/discoveryApi';
import { AccessError } from '@/shared/http';
import logo from '@/shared/assets/5328d.svg';
import {
  changeAccess,
  downloadReceived,
  readAccesses,
  readReceived,
  readReceivedDetail,
  recoverOperation,
  selectRecipient,
  type Command,
  type DocumentAccess,
  type Grant,
  type Page,
  type Received,
  type Selection,
  type SharingAction,
} from './api';
import '@/features/documents/documents.css';
import './sharing.css';

type Access = ReturnType<typeof useAccess>;
const message = (error: unknown) =>
  error instanceof AccessError && Object.keys(error.errors).length
    ? Object.values(error.errors).flat().join(' ')
    : error instanceof Error
      ? error.message
      : 'No se pudo completar la consulta.';
const moment = (value: string) => new Date(value).toLocaleString('es-CL');
const scopeText =
  'Se concede consulta del original, sus metadatos y descarga hasta revocación. No incluye resultados estructurados ni acceso general al historial. El aporte requiere una habilitación separada.';
const copyText =
  'Revocar impide nuevas consultas y descargas. Las copias ya descargadas fuera de MEDLINK no se pueden retirar.';

function useScope(access: Access) {
  const context = useRef({ epoch: 0, mounted: false, pending: false });
  const latest = useRef(access);
  useLayoutEffect(() => {
    latest.current = access;
  });
  useLayoutEffect(() => {
    context.current.mounted = true;
    const clear = () => {
      ++context.current.epoch;
      context.current.mounted = false;
    };
    window.addEventListener('pagehide', clear);
    return () => {
      clear();
      window.removeEventListener('pagehide', clear);
    };
  }, []);
  return {
    begin: () => {
      if (context.current.pending) return false;
      context.current.pending = true;
      return true;
    },
    end: () => {
      context.current.pending = false;
    },
    capture: () => {
      const epoch = context.current.epoch;
      return () => context.current.mounted && context.current.epoch === epoch;
    },
    failure: (error: unknown) => {
      if (error instanceof AccessError && error.code === 'session_required')
        latest.current.retry();
      return message(error);
    },
  };
}

export function SharingPage({
  access,
  mode,
}: {
  access: Access;
  mode: 'manage' | 'received' | 'received-detail';
}) {
  const title =
    mode === 'manage'
      ? 'Compartir documento'
      : mode === 'received'
        ? 'Documentos recibidos'
        : 'Documento recibido';
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus();
  }, [title]);
  return (
    <div className="documents medlink-visual sharing">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main">
        <nav aria-label="Documentos">
          <Link to="/documentos">Mis documentos</Link>
          <Link to="/documentos/recibidos">Documentos recibidos</Link>
        </nav>
        <div className="documents-heading">
          <div>
            <p className="documents-eyebrow">ACCESO SELECTIVO</p>
            <h1 tabIndex={-1} ref={heading}>
              {title}
            </h1>
            <p>
              {mode === 'manage'
                ? 'Tú decides con quién compartir este original.'
                : 'Originales que otras personas compartieron contigo.'}
            </p>
          </div>
          <span className="documents-private">Acceso privado</span>
        </div>
        {mode === 'manage' ? (
          <Manage access={access} />
        ) : (
          <ReceivedContent
            access={access}
            detail={mode === 'received-detail'}
          />
        )}
      </main>
    </div>
  );
}
function Notice({ error, children }: { error: string; children?: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    node.current?.focus();
  }, [error]);
  return (
    <div className="documents-error" tabIndex={-1} ref={node}>
      <p role="alert">{error}</p>
      {children}
    </div>
  );
}
function Confirmation({ children }: { children: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    node.current?.focus();
  }, []);
  return (
    <div className="sharing-confirm" tabIndex={-1} ref={node}>
      {children}
    </div>
  );
}
function Reference({ value }: { value: Candidate }) {
  return (
    <>
      <strong>@{value.username}</strong>
      {value.display_name && <span> · {value.display_name}</span>}
      {value.profession && (
        <span> · Profesión declarada: {value.profession}</span>
      )}
    </>
  );
}
function Pages({
  page,
  next,
  disabled,
  go,
}: {
  page: number;
  next: number | null;
  disabled: boolean;
  go: (n: number) => void;
}) {
  return (
    <div className="sharing-actions">
      <button disabled={disabled || page === 1} onClick={() => go(page - 1)}>
        Página anterior
      </button>
      <span>Página {page}</span>
      <button
        disabled={disabled || next === null}
        onClick={() => {
          if (next) go(next);
        }}
      >
        Página siguiente
      </button>
    </div>
  );
}
function Manage({ access }: { access: Access }) {
  const { documentId = '' } = useParams();
  const scope = useScope(access);
  const [document, setDocument] = useState<MedicalDocument | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [list, setList] = useState<Page<DocumentAccess> | null>(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState<Search>({
    mode: 'username',
    criterion: '',
    page: 1,
  });
  const [result, setResult] = useState<SearchResult | null>(null);
  const searchMemory = useRef<Search | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [revoking, setRevoking] = useState<DocumentAccess | null>(null);
  const [contribution, setContribution] = useState<{
    action: 'contribution_grant' | 'contribution_revoke';
    item: DocumentAccess;
  } | null>(null);
  const [working, setWorking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const attempt = useRef<{
    id: string;
    action: SharingAction;
    resource: string;
    documentId: string;
  } | null>(null);
  const disabled = access.busy || working || blocked;
  useLayoutEffect(() => {
    let current = true;
    const valid = scope.capture();
    void Promise.all([
      readDocument(documentId),
      readUsername(),
      readAccesses(documentId, page),
    ])
      .then(([doc, user, permissions]) => {
        if (!current || !valid()) return;
        setDocument(doc);
        setUsername(user.username);
        setList(permissions);
      })
      .catch((failure: unknown) => {
        if (current && valid()) setError(scope.failure(failure));
      });
    return () => {
      current = false;
    };
    // The route/session key owns this component; pagehide invalidates its async work.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, page, reload]);
  async function run(work: (valid: () => boolean) => Promise<void>) {
    if (access.busy || !scope.begin()) return;
    setWorking(true);
    setError('');
    setNotice('');
    const valid = scope.capture();
    try {
      await work(valid);
    } catch (failure) {
      if (valid()) setError(scope.failure(failure));
    } finally {
      scope.end();
      if (valid()) setWorking(false);
    }
  }
  function clearSelection() {
    setSelection(null);
    setContribution(null);
  }
  function find(page?: number) {
    if (disabled) return;
    clearSelection();
    setRevoking(null);
    setResult(null);
    const body =
      page && searchMemory.current
        ? { ...searchMemory.current, page }
        : { ...search, page: 1 };
    searchMemory.current = body;
    void run(async (valid) => {
      const response = await access.privateWrite((csrf) =>
        searchProfiles(body, csrf),
      );
      if (valid() && response.current) setResult(response.value);
    });
  }
  function choose(candidate: Candidate) {
    if (disabled) return;
    clearSelection();
    setRevoking(null);
    void run(async (valid) => {
      const response = await access.privateWrite((csrf) =>
        selectRecipient(documentId, candidate.username, csrf),
      );
      if (valid() && response.current) setSelection(response.value);
    });
  }
  function change(action: SharingAction) {
    if (disabled) return;
    const selected = selection;
    const revoke = revoking;
    if (
      (action === 'grant' && !selected) ||
      (action === 'revoke' && !revoke) ||
      (action === 'contribution_grant' &&
        (!selected?.access ||
          !contribution ||
          selected.access.id !== contribution.item.id ||
          selected.version !== contribution.item.version)) ||
      (action === 'contribution_revoke' && !contribution)
    )
      return;
    const operation_id = crypto.randomUUID();
    const resource =
      action === 'grant'
        ? documentId
        : action === 'revoke'
          ? revoke!.id
          : (contribution?.item.id ?? selected?.access?.id ?? '');
    if (!resource) return;
    const body: Grant | Command =
      action === 'grant' || action === 'contribution_grant'
        ? {
            version: selected!.version,
            operation_id,
            owner_username: selected!.owner_username,
            recipient_username: selected!.recipient.username,
          }
        : {
            version:
              action === 'revoke'
                ? revoke!.version
                : contribution!.item.version,
            operation_id,
          };
    attempt.current = { id: operation_id, action, resource, documentId };
    void run(async (valid) => {
      try {
        const response = await access.privateWrite((csrf) =>
          changeAccess(action, resource, body, csrf),
        );
        if (!valid() || !response.current) return;
        clearSelection();
        setRevoking(null);
        setList(null);
        setReload((n) => n + 1);
        attempt.current = null;
        setNotice(
          action.startsWith('contribution_')
            ? response.value.access.contribution_enabled
              ? 'Aporte habilitado comprobado.'
              : 'Aporte retirado comprobado.'
            : response.value.access.state === 'granted'
              ? 'Acceso vigente comprobado.'
              : 'Acceso revocado comprobado.',
        );
      } catch (failure) {
        if (!valid()) return;
        setBlocked(true);
        throw failure;
      }
    });
  }
  function recover() {
    void run(async (valid) => {
      const pending = attempt.current;
      let saved = false;
      if (pending) {
        try {
          const result = await recoverOperation(pending.id);
          if (
            result.action !== pending.action ||
            result.access.document_id !== pending.documentId ||
            (pending.action !== 'grant' &&
              result.access.id !== pending.resource)
          )
            throw new AccessError(
              'La operación no corresponde al documento.',
              'invalid_response',
            );
          saved = true;
        } catch (failure) {
          if (!(failure instanceof AccessError && failure.code === 'not_found'))
            throw failure;
        }
      }
      const [permissions, user] = await Promise.all([
        readAccesses(documentId, 1),
        readUsername(),
      ]);
      if (!valid()) return;
      setList(permissions);
      setUsername(user.username);
      setPage(1);
      clearSelection();
      setRevoking(null);
      setResult(null);
      attempt.current = null;
      setBlocked(false);
      setNotice(
        saved
          ? 'Operación registrada. Se recuperó el estado actual; revisa antes de otro cambio.'
          : 'No se encontró confirmación de la operación. Se recuperó el estado vigente; cualquier cambio requiere una selección y confirmación nuevas.',
      );
    });
  }
  return (
    <>
      {error && (
        <Notice error={error}>
          {!blocked && (
            <button
              disabled={working}
              onClick={() => {
                setError('');
                setReload((n) => n + 1);
              }}
            >
              Consultar de nuevo
            </button>
          )}
        </Notice>
      )}
      {notice && (
        <p role="status" className="documents-success">
          {notice}
        </p>
      )}
      {!document ? (
        <p role="status">Cargando documento…</p>
      ) : (
        <>
          <section className="documents-panel">
            <h2>{document.title}</h2>
            <p>{scopeText}</p>
            <p>{copyText}</p>
            <p>
              Cambiar o retirar tu usuario conserva los permisos documentales.
              Puedes revocarlos aquí por separado.
            </p>
            <Link to={`/informes/recibidos?documento=${documentId}`}>
              Informes de este documento
            </Link>
            <Link to={`/documentos/${documentId}`}>Volver al documento</Link>
          </section>
          {blocked ? (
            <Notice error="El cambio no quedó confirmado o el acceso cambió. Recupera el estado antes de continuar.">
              <button disabled={working || access.busy} onClick={recover}>
                Recuperar estado guardado
              </button>
            </Notice>
          ) : (
            <section className="documents-panel">
              <h2>Elegir destinatario</h2>
              {username === null ? (
                <p>
                  Para conceder un acceso necesitas un usuario vigente.{' '}
                  <Link to="/perfil/usuario">Elegir mi usuario</Link>. Puedes
                  revocar los accesos anteriores sin usuario.
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    find();
                  }}
                >
                  <fieldset disabled={disabled}>
                    <label htmlFor="sharing-mode">Buscar por</label>
                    <select
                      id="sharing-mode"
                      value={search.mode}
                      onChange={(e) => {
                        setSearch({
                          ...search,
                          mode: e.target.value as Search['mode'],
                        });
                        clearSelection();
                        setResult(null);
                      }}
                    >
                      <option value="username">Usuario exacto</option>
                      <option value="name">Nombre para mostrar</option>
                    </select>
                    <label htmlFor="sharing-criterion">Usuario o nombre</label>
                    <input
                      id="sharing-criterion"
                      value={search.criterion}
                      maxLength={80}
                      required
                      onChange={(e) => {
                        setSearch({ ...search, criterion: e.target.value });
                        clearSelection();
                        setResult(null);
                      }}
                      autoComplete="off"
                    />
                    <button className="documents-action" type="submit">
                      Buscar destinatario
                    </button>
                  </fieldset>
                </form>
              )}
              {result && (
                <>
                  <p>{result.count} coincidencias</p>
                  <ul className="sharing-list">
                    {result.results.map((candidate) => (
                      <li key={candidate.username}>
                        <Reference value={candidate} />
                        <button
                          disabled={disabled || candidate.username === username}
                          onClick={() => choose(candidate)}
                        >
                          Seleccionar @{candidate.username}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Pages
                    page={result.page}
                    next={result.next_page}
                    disabled={disabled}
                    go={find}
                  />
                </>
              )}
              {selection && (
                <Confirmation>
                  <h3>Confirmar acceso a «{document.title}»</h3>
                  <p>
                    <Reference value={selection.recipient} />
                  </p>
                  <p>{scopeText}</p>
                  <p>{copyText}</p>
                  <div className="sharing-actions">
                    <button
                      className="documents-action"
                      disabled={disabled}
                      onClick={() => change('grant')}
                    >
                      Conceder acceso
                    </button>
                    {selection.access?.state === 'granted' && (
                      <button
                        disabled={disabled}
                        onClick={() => {
                          setContribution({
                            action: 'contribution_grant',
                            item: selection.access!,
                          });
                        }}
                      >
                        Revisar habilitación de aporte
                      </button>
                    )}
                    <button
                      disabled={disabled}
                      onClick={() => clearSelection()}
                    >
                      Cancelar selección
                    </button>
                  </div>
                </Confirmation>
              )}
            </section>
          )}
          <section className="documents-panel">
            <h2>Accesos de este documento</h2>
            <p>
              Identificación usada al conceder; puede diferir del usuario
              actual. Estas referencias no enlazan perfiles.
            </p>
            {!list ? (
              <p role="status">Cargando accesos…</p>
            ) : (
              <>
                {list.count === 0 && (
                  <p>Aún no has compartido este documento.</p>
                )}
                <ul className="sharing-list">
                  {list.results.map((item) => (
                    <li key={item.id}>
                      <Reference value={item.recipient_reference} />
                      <p>
                        Estado:{' '}
                        {item.state === 'granted' ? 'Vigente' : 'Revocado'}
                      </p>
                      <p>
                        Aporte:{' '}
                        {item.contribution_enabled
                          ? 'Habilitado'
                          : 'No habilitado'}
                      </p>
                      {item.state === 'granted' &&
                        (item.contribution_enabled ? (
                          <button
                            disabled={disabled}
                            onClick={() => {
                              clearSelection();
                              setContribution({
                                action: 'contribution_revoke',
                                item,
                              });
                            }}
                          >
                            Retirar aporte de @
                            {item.recipient_reference.username}
                          </button>
                        ) : (
                          <button
                            disabled={disabled}
                            onClick={() => {
                              setContribution(null);
                              choose(item.recipient_reference);
                            }}
                          >
                            Seleccionar para habilitar aporte a @
                            {item.recipient_reference.username}
                          </button>
                        ))}
                      <p>Concesión: {moment(item.granted_at)}</p>
                      {item.revoked_at && (
                        <p>Revocación: {moment(item.revoked_at)}</p>
                      )}
                      {item.state === 'granted' && (
                        <button
                          disabled={disabled}
                          onClick={() => {
                            setRevoking(item);
                            clearSelection();
                          }}
                        >
                          Revocar acceso a @{item.recipient_reference.username}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <Pages
                  page={page}
                  next={list.next}
                  disabled={disabled}
                  go={(n) => {
                    setList(null);
                    setPage(n);
                    setRevoking(null);
                    clearSelection();
                  }}
                />
              </>
            )}
            {contribution && (
              <Confirmation>
                <p>
                  {contribution.action === 'contribution_grant'
                    ? 'Habilitar'
                    : 'Retirar'}{' '}
                  aporte para @
                  {selection?.recipient.username ??
                    contribution.item.recipient_reference.username}{' '}
                  sobre «{document.title}».
                </p>
                <p>
                  Permite presentar informes de texto para tu decisión. Retirar
                  aporte conserva consulta; revocar consulta retira ambas
                  facultades. No modifica propuestas anteriores.
                </p>
                <button
                  disabled={disabled}
                  onClick={() => change(contribution.action)}
                >
                  Confirmar{' '}
                  {contribution.action === 'contribution_grant'
                    ? 'habilitación de aporte'
                    : 'retirada de aporte'}
                </button>
                <button
                  disabled={disabled}
                  onClick={() => setContribution(null)}
                >
                  Cancelar cambio de aporte
                </button>
              </Confirmation>
            )}
            {revoking && (
              <Confirmation>
                <p>
                  ¿Revocar el acceso de @{revoking.recipient_reference.username}{' '}
                  a «{document.title}»?
                </p>
                <p>{copyText}</p>
                <div className="sharing-actions">
                  <button disabled={disabled} onClick={() => change('revoke')}>
                    Confirmar revocación
                  </button>
                  <button disabled={disabled} onClick={() => setRevoking(null)}>
                    Cancelar revocación
                  </button>
                </div>
              </Confirmation>
            )}
          </section>
        </>
      )}
      {working && <p role="status">Consultando o guardando…</p>}
    </>
  );
}
function ReceivedContent({
  access,
  detail,
}: {
  access: Access;
  detail: boolean;
}) {
  const { accessId = '' } = useParams();
  const scope = useScope(access);
  const [list, setList] = useState<Page<Received> | null>(null);
  const [value, setValue] = useState<Received | null>(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [notice, setNotice] = useState('');
  const download = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    let current = true;
    const valid = scope.capture();
    void (
      detail
        ? readReceivedDetail(accessId).then((value) => {
            if (current && valid()) setValue(value);
          })
        : readReceived(page).then((list) => {
            if (current && valid()) setList(list);
          })
    ).catch((failure: unknown) => {
      if (current && valid()) setError(scope.failure(failure));
    });
    return () => {
      current = false;
      download.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessId, detail, page, reload]);
  async function save() {
    if (!value || access.busy || !scope.begin()) return;
    setDownloading(true);
    setError('');
    setNotice('');
    const valid = scope.capture();
    download.current = new AbortController();
    try {
      const blob = await downloadReceived(value, download.current.signal);
      if (!valid()) return;
      const url = URL.createObjectURL(blob);
      try {
        const link = window.document.createElement('a');
        link.href = url;
        link.download = value.document.original_name;
        link.click();
      } finally {
        URL.revokeObjectURL(url);
      }
      setNotice('Descarga entregada al navegador.');
    } catch (failure) {
      if (valid()) {
        setError(scope.failure(failure));
        if (failure instanceof AccessError && failure.code === 'not_found')
          setValue(null);
      }
    } finally {
      scope.end();
      if (valid()) setDownloading(false);
    }
  }
  return (
    <section className="documents-panel">
      {error ? (
        <Notice error={error}>
          <button
            disabled={access.busy || downloading}
            onClick={() => {
              setError('');
              setValue(null);
              setList(null);
              setPage(1);
              setReload((n) => n + 1);
            }}
          >
            Consultar de nuevo
          </button>
        </Notice>
      ) : detail ? (
        value ? (
          <>
            <h2>{value.document.title}</h2>
            <p>
              Compartido por <Reference value={value.owner_reference} />
            </p>
            <p>
              Identificación usada al conceder el {moment(value.granted_at)}.
            </p>
            <dl className="sharing-metadata">
              <dt>Categoría</dt>
              <dd>{CATEGORIES[value.document.category]}</dd>
              <dt>Fecha documental</dt>
              <dd>{value.document.document_date ?? 'Sin fecha'}</dd>
              <dt>Original</dt>
              <dd>{value.document.original_name}</dd>
              <dt>Formato</dt>
              <dd>{value.document.format}</dd>
              <dt>Tamaño</dt>
              <dd>{value.document.size.toLocaleString('es-CL')} bytes</dd>
              <dt>Carga</dt>
              <dd>{moment(value.document.uploaded_at)}</dd>
            </dl>
            <p>
              Este acceso permite consultar y descargar el original. No permite
              editar, procesar ni volver a compartir. El aporte se habilita por
              separado.
            </p>
            <p>
              Aporte:{' '}
              {value.contribution_enabled ? 'Habilitado' : 'No habilitado'}
            </p>
            {value.contribution_enabled && (
              <Link to={`/informes/nuevo?acceso=${value.id}`}>
                Redactar informe sobre este documento
              </Link>
            )}
            <p>{copyText}</p>
            <button
              className="documents-action"
              disabled={access.busy || downloading}
              onClick={() => {
                void save();
              }}
            >
              {downloading ? 'Descargando…' : 'Descargar original'}
            </button>
          </>
        ) : (
          <p role="status">Cargando documento recibido…</p>
        )
      ) : list ? (
        <>
          <p>{list.count} documentos disponibles</p>
          {list.count === 0 && (
            <p>Aún no tienes documentos recibidos disponibles.</p>
          )}
          <ul className="sharing-list">
            {list.results.map((item) => (
              <li key={item.id}>
                <h2>
                  <Link to={`/documentos/recibidos/${item.id}`}>
                    {item.document.title}
                  </Link>
                </h2>
                <p>
                  Compartido por <Reference value={item.owner_reference} />
                </p>
                <p>
                  Identificación usada al conceder.{' '}
                  {CATEGORIES[item.document.category]} · {item.document.format}
                </p>
                <Link to={`/documentos/recibidos/${item.id}`}>
                  Abrir documento recibido
                </Link>
              </li>
            ))}
          </ul>
          <Pages
            page={page}
            next={list.next}
            disabled={access.busy}
            go={(n) => {
              setList(null);
              setPage(n);
            }}
          />
        </>
      ) : (
        <p role="status">Cargando documentos recibidos…</p>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
