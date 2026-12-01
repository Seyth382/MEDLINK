import {
  type ReactNode,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { CATEGORIES } from '@/features/documents/api';
import logo from '@/shared/assets/5328d.svg';
import {
  createTreatment,
  PAGE_SIZE,
  processingLabels,
  readAcceptedReports,
  readHistoryDocuments,
  readMembership,
  readTreatment,
  readTreatments,
  recolorTreatment,
  recoverCreation,
  renameTreatment,
  treatmentPath,
  unassignedPath,
  writeMembership,
  type HistoryDocument,
  type Treatment,
  type TreatmentSummary,
} from './treatmentsApi';
import { TreatmentColorPicker } from './TreatmentColorPicker';
import { treatmentColorLabels, type TreatmentColor } from './treatmentColors';
import {
  collectionPage,
  pageUrl,
  useTreatmentCollection,
  useTreatmentMutation,
  type HistoryAccess,
  type TreatmentMutation,
} from './useTreatments';
import '@/features/documents/documents.css';
import './history.css';

const indexPath = '/historial';
const unassignedUrl = '/historial/sin-tratamiento';
const chronologyUrl = '/historial/cronologia';
const groupUrl = (id: string) =>
  `/historial/tratamientos/${encodeURIComponent(id)}`;
const reportsUrl = (id: string) =>
  `/historial/documentos/${encodeURIComponent(id)}/informes`;

export function TreatmentHistoryPage({ access }: { access: HistoryAccess }) {
  const { pathname, search } = useLocation();
  const { treatmentId, documentId } = useParams();
  const page = collectionPage(search);
  if (treatmentId)
    return <TreatmentDetail access={access} id={treatmentId} page={page} />;
  if (documentId)
    return <AcceptedReports access={access} id={documentId} page={page} />;
  if (pathname.replace(/\/$/, '').toLowerCase() === unassignedUrl)
    return <Unassigned access={access} page={page} />;
  return <TreatmentIndex access={access} page={page} />;
}

type CollectionProps = { page: number | null; access: HistoryAccess };

function useReturnFocus(waiting: boolean) {
  const target = useRef<(() => HTMLElement | null) | null>(null);
  useLayoutEffect(() => {
    if (waiting || !target.current) return;
    target.current()?.focus();
    target.current = null;
  });
  return (resolve: () => HTMLElement | null) => {
    target.current = resolve;
  };
}

function PickerHeading({ children }: { children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <h2 tabIndex={-1} ref={heading}>
      {children}
    </h2>
  );
}

function Frame({
  title,
  description,
  index = false,
  headingRef,
  children,
}: {
  title: string;
  description?: string;
  index?: boolean;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
}) {
  const localHeading = useRef<HTMLHeadingElement>(null);
  const heading = headingRef ?? localHeading;
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [heading]);
  useLayoutEffect(() => {
    document.title = index
      ? 'Mi historial | MEDLINK'
      : 'Tratamientos | MEDLINK';
  }, [index]);

  return (
    <div className="documents history medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main treatment-main">
        <nav aria-label="Historial">
          <Link to="/inicio">Inicio</Link>
          <Link to="/documentos">Mis documentos</Link>
          {!index && <Link to={indexPath}>Tratamientos</Link>}
          <Link to={chronologyUrl}>Cronología</Link>
        </nav>
        <div className="documents-heading">
          <div>
            <h1 tabIndex={-1} ref={heading}>
              {title}
            </h1>
            {description && <p>{description}</p>}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

function CollectionNotice({
  state,
  firstPath,
  retry,
  retryRef,
  loadingText = 'Consultando…',
}: {
  state: { loading: boolean; invalidPage: boolean; error?: unknown };
  firstPath?: string;
  retry: () => void;
  retryRef?: RefObject<HTMLButtonElement | null>;
  loadingText?: string;
}) {
  if (state.invalidPage)
    return (
      <div className="documents-panel documents-error">
        <p role="alert">Esta página no está disponible.</p>
        {firstPath ? (
          <Link to={firstPath}>Volver a la primera página</Link>
        ) : (
          <button type="button" onClick={retry}>
            Volver a la primera página
          </button>
        )}
      </div>
    );
  if (state.loading) return <p role="status">{loadingText}</p>;
  if (state.error)
    return (
      <div className="documents-panel documents-error">
        <p role="alert">
          {state.error instanceof Error
            ? state.error.message
            : 'No se pudo completar la consulta.'}
        </p>
        <button ref={retryRef} type="button" onClick={retry}>
          Consultar de nuevo
        </button>
      </div>
    );
  return null;
}

function Pagination({
  page,
  count,
  path,
  choose,
  disabled = false,
}: {
  page: number;
  count: number;
  path?: string;
  choose?: (page: number) => void;
  disabled?: boolean;
}) {
  const last = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (last === 1) return null;
  const action = (number: number, label: string) =>
    path && !disabled ? (
      <Link to={pageUrl(path, number)}>{label}</Link>
    ) : (
      <button
        type="button"
        disabled={disabled}
        onClick={() => choose?.(number)}
      >
        {label}
      </button>
    );

  return (
    <nav className="history-pagination" aria-label="Paginación">
      {page > 1 && action(page - 1, 'Página anterior')}
      <span>
        Página {page} de {last}
      </span>
      {page < last && action(page + 1, 'Página siguiente')}
    </nav>
  );
}

function ChangeNotice({ mutation }: { mutation: TreatmentMutation }) {
  const retry = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (mutation.needsRecovery && !mutation.pending) retry.current?.focus();
  }, [mutation.needsRecovery, mutation.pending]);
  return (
    <>
      {mutation.pending && (
        <p role="status">Guardando o comprobando el cambio…</p>
      )}
      {mutation.message && (
        <p
          role={mutation.message.error ? 'alert' : 'status'}
          className={mutation.message.error ? 'documents-error' : ''}
        >
          {mutation.message.text}
        </p>
      )}
      {mutation.needsRecovery && (
        <button
          ref={retry}
          type="button"
          disabled={mutation.pending}
          onClick={() => void mutation.retry()}
        >
          Comprobar el cambio
        </button>
      )}
    </>
  );
}

function NameForm({
  group,
  mutation,
  disabled,
  finished,
  found,
  reload,
  cancel,
}: {
  group?: Treatment;
  mutation: TreatmentMutation;
  disabled: boolean;
  finished: () => void;
  found?: (group: Treatment) => void;
  reload: () => void;
  cancel: () => void;
}) {
  const [name, setName] = useState(group?.name ?? '');
  const [color, setColor] = useState<TreatmentColor>('neutral');
  const [choosingColor, setChoosingColor] = useState(false);
  const colorButton = useRef<HTMLButtonElement>(null);
  const returnColorFocus = useReturnFocus(disabled);
  function closeColors() {
    returnColorFocus(() => colorButton.current);
    setChoosingColor(false);
  }
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => input.current?.focus(), []);
  const returnFromRecovery = useRef(false);
  useLayoutEffect(() => {
    if (mutation.needsRecovery) returnFromRecovery.current = true;
    else if (!disabled && returnFromRecovery.current) {
      input.current?.focus();
      returnFromRecovery.current = false;
    }
  }, [disabled, mutation.needsRecovery]);
  const operation = useRef<{
    name: string;
    color: TreatmentColor;
    id: string;
  } | null>(null);
  return (
    <form
      className="documents-panel treatment-form"
      onSubmit={(event) => {
        event.preventDefault();
        const submitted = name.trim();
        if (!submitted || [...submitted].length > 100 || disabled) return;
        if (group) {
          void mutation.start({
            write: (csrf) => renameTreatment(group, submitted, csrf),
            read: (signal) =>
              readTreatment(group.id, 1, signal).then((data) => data.treatment),
            matches: (saved) => saved.name === submitted,
            saved: finished,
            reloaded: reload,
          });
        } else {
          if (
            operation.current?.name !== submitted ||
            operation.current.color !== color
          )
            operation.current = {
              name: submitted,
              color,
              id: crypto.randomUUID(),
            };
          const { id } = operation.current;
          void mutation.start({
            write: (csrf) => createTreatment(submitted, color, id, csrf),
            read: (signal) => recoverCreation(id, signal),
            matches: (saved) =>
              saved.name === submitted && saved.color === color,
            saved: finished,
            different: (saved) => {
              found?.(saved);
              return `Se encontró el tratamiento. Su color guardado es ${treatmentColorLabels[saved.color]}.`;
            },
            absentMessage:
              'Aún no se encontró el tratamiento guardado. Puedes volver a intentar la creación.',
          });
        }
      }}
    >
      <label htmlFor="treatment-name">Nombre del tratamiento</label>
      <input
        id="treatment-name"
        ref={input}
        value={name}
        disabled={disabled}
        required
        onChange={(event) => setName(event.target.value)}
      />
      {!group && (
        <TreatmentColorPicker
          color={color}
          disabled={disabled}
          label="Elegir color"
          open={choosingColor}
          triggerRef={colorButton}
          onToggle={() =>
            choosingColor ? closeColors() : setChoosingColor(true)
          }
          onSelect={(value) => {
            setColor(value);
            closeColors();
          }}
        />
      )}
      <div className="treatment-actions">
        <button
          className="documents-action"
          type="submit"
          disabled={disabled || !name.trim() || [...name.trim()].length > 100}
        >
          {group ? 'Guardar nombre' : 'Crear tratamiento'}
        </button>
        <button type="button" disabled={mutation.blocked} onClick={cancel}>
          Cancelar
        </button>
      </div>
      {[...name.trim()].length > 100 && <p>Usa 100 caracteres o menos.</p>}
    </form>
  );
}

function documentCount(count: number) {
  return `${count} ${count === 1 ? 'documento' : 'documentos'}`;
}

function TreatmentIndex({ access, page }: CollectionProps) {
  const listing = useTreatmentCollection(
    readTreatments,
    page,
    access,
    indexPath,
  );
  const mutation = useTreatmentMutation(access);
  const [creating, setCreating] = useState(false);
  const [foundGroup, setFoundGroup] = useState<Treatment | null>(null);
  const newButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useReturnFocus(mutation.blocked);
  const data = listing.data;

  function closeForm() {
    returnFocus(() => newButton.current);
    setCreating(false);
  }
  function finished() {
    closeForm();
    listing.refresh(true);
  }

  return (
    <Frame
      index
      title="Mi historial"
      description="Organiza tus documentos por tratamiento y consulta sus resultados."
    >
      <div className="treatment-actions">
        {!creating && (
          <button
            ref={newButton}
            className="documents-action"
            type="button"
            disabled={mutation.blocked}
            onClick={() => {
              setFoundGroup(null);
              setCreating(true);
            }}
          >
            Nuevo tratamiento
          </button>
        )}
        <Link to={unassignedUrl}>
          Sin tratamiento
          {data ? ` · ${documentCount(data.unassignedCount)}` : ''}
        </Link>
      </div>
      {creating && (
        <NameForm
          mutation={mutation}
          disabled={mutation.blocked}
          finished={finished}
          found={(group) => {
            setFoundGroup(group);
            finished();
          }}
          reload={() => listing.refresh(true)}
          cancel={closeForm}
        />
      )}
      <ChangeNotice mutation={mutation} />
      {foundGroup && (
        <Link to={groupUrl(foundGroup.id)}>
          Abrir {foundGroup.name} para cambiar su color
        </Link>
      )}
      <CollectionNotice
        state={listing}
        firstPath={indexPath}
        retry={listing.refresh}
      />
      {data && !listing.error && !listing.invalidPage && (
        <section aria-label="Tratamientos">
          {data.count ? (
            <ul className="treatment-grid">
              {data.results.map((group) => (
                <li key={group.id}>
                  <Link
                    className="treatment-tile"
                    data-treatment-color={group.color}
                    to={groupUrl(group.id)}
                    aria-labelledby={`treatment-title-${group.id}`}
                    aria-describedby={`treatment-count-${group.id}`}
                    title={group.name}
                  >
                    <span aria-hidden="true" className="treatment-tile-arrow">
                      →
                    </span>
                    <span className="treatment-tile-copy">
                      <span
                        className="treatment-tile-title"
                        id={`treatment-title-${group.id}`}
                      >
                        {group.name}
                      </span>
                      <span
                        className="treatment-tile-count"
                        id={`treatment-count-${group.id}`}
                      >
                        {documentCount(group.document_count)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Todavía no tienes tratamientos. Crea uno para agrupar tus
              documentos.
            </p>
          )}
          {page && (
            <Pagination page={page} count={data.count} path={indexPath} />
          )}
        </section>
      )}
    </Frame>
  );
}

function calendarDate(date: string | null) {
  return date === null
    ? 'Fecha no indicada'
    : new Intl.DateTimeFormat('es-CL', {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(new Date(`${date}T12:00:00Z`));
}

function DocumentCards({
  documents,
  action,
}: {
  documents: HistoryDocument[];
  action: (document: HistoryDocument) => ReactNode;
}) {
  return (
    <ul className="treatment-list">
      {documents.map((document) => (
        <li className="documents-panel treatment-document" key={document.id}>
          <span className="documents-category">
            {CATEGORIES[document.category]}
          </span>
          <h2>{document.title}</h2>
          <p>
            {document.document_date
              ? `Fecha del documento: ${calendarDate(document.document_date)}`
              : 'Fecha del documento no indicada'}{' '}
            · {processingLabels[document.processing]}
          </p>
          <div className="treatment-actions">
            <Link to={`/documentos/${document.id}`}>
              Ver documento y descarga
            </Link>
            {document.processing === 'confirmed' && (
              <Link to={`/documentos/${document.id}/revision`}>
                Ver resultados
              </Link>
            )}
            {document.accepted_report_count > 0 && (
              <Link to={reportsUrl(document.id)}>
                {document.accepted_report_count === 1
                  ? 'Ver informe aceptado'
                  : `Ver ${document.accepted_report_count} informes aceptados`}
              </Link>
            )}
            {action(document)}
          </div>
        </li>
      ))}
    </ul>
  );
}

function CandidatePicker({
  group,
  access,
  disabled,
  choose,
  close,
}: {
  group: Treatment;
  access: HistoryAccess;
  disabled: boolean;
  choose: (document: HistoryDocument) => void;
  close: () => void;
}) {
  const [page, setPage] = useState(1);
  const path = `${treatmentPath(group.id)}candidates/`;
  const read = useCallback(
    (number: number, signal: AbortSignal) =>
      readHistoryDocuments(path, number, signal),
    [path],
  );
  const listing = useTreatmentCollection(read, page, access);
  const data = listing.data;

  function changePage(number: number) {
    listing.refresh();
    setPage(number);
  }

  return (
    <section
      className="documents-panel treatment-form"
      aria-label="Agregar documentos"
    >
      <PickerHeading>Elige un documento para agregar</PickerHeading>
      <CollectionNotice
        state={listing}
        retry={() => (listing.invalidPage ? changePage(1) : listing.refresh())}
      />
      {data && !listing.loading && !listing.error && (
        <>
          {data.count ? (
            <ul className="treatment-picker">
              {data.results.map((document) => (
                <li key={document.id}>
                  <span>
                    {document.title} · {calendarDate(document.document_date)}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Agregar ${document.title}`}
                    onClick={() => choose(document)}
                  >
                    Agregar
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No hay documentos disponibles para agregar.</p>
          )}
          <Pagination
            page={page}
            count={data.count}
            choose={changePage}
            disabled={disabled}
          />
        </>
      )}
      <button type="button" disabled={disabled} onClick={close}>
        Cerrar selector
      </button>
    </section>
  );
}

function TreatmentDetail({
  access,
  id,
  page,
}: CollectionProps & { id: string }) {
  const path = groupUrl(id);
  const load = useCallback(
    (number: number, signal: AbortSignal) => readTreatment(id, number, signal),
    [id],
  );
  const listing = useTreatmentCollection(load, page, access, path);
  const mutation = useTreatmentMutation(access);
  const [editor, setEditor] = useState<'name' | 'documents' | 'color' | null>(
    null,
  );
  const addButton = useRef<HTMLButtonElement>(null);
  const renameButton = useRef<HTMLButtonElement>(null);
  const colorButton = useRef<HTMLButtonElement>(null);
  const retryListing = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useReturnFocus(mutation.blocked || listing.loading);
  const data = listing.data;
  const disabled =
    mutation.blocked || listing.loading || Boolean(listing.error);

  useLayoutEffect(() => {
    if (editor === 'color' && listing.error) retryListing.current?.focus();
  }, [editor, listing.error]);

  function refresh() {
    listing.refresh(true);
  }
  function closeEditor() {
    const trigger =
      editor === 'name'
        ? renameButton
        : editor === 'color'
          ? colorButton
          : addButton;
    returnFocus(() =>
      trigger.current && !trigger.current.disabled
        ? trigger.current
        : heading.current,
    );
    setEditor(null);
  }
  function finished() {
    closeEditor();
    refresh();
  }
  function refreshColor(treatment?: Treatment) {
    listing.refresh(
      true,
      treatment && ((current) => ({ ...current, treatment })),
    );
  }
  function changeColor(color: TreatmentColor) {
    if (!data || disabled || color === data.treatment.color) return;
    const group = data.treatment;
    void mutation.start({
      write: (csrf) => recolorTreatment(group, color, csrf),
      read: (signal) =>
        readTreatment(group.id, 1, signal).then((result) => result.treatment),
      matches: (saved) => saved.color === color,
      saved: (treatment) => {
        closeEditor();
        refreshColor(treatment);
      },
      different: () =>
        'Se comprobó el color guardado. Si quieres cambiarlo, elige otro color.',
      reloaded: refreshColor,
    });
  }
  function change(document: HistoryDocument, included: boolean) {
    if (!data || disabled) return;
    void mutation.start({
      write: (token) =>
        writeMembership(data.treatment, document.id, included, token),
      read: (signal) => readMembership(id, document.id, signal),
      matches: (saved) => saved.included === included,
      saved: finished,
      reloaded: () => {
        if (editor === 'documents') closeEditor();
        refresh();
      },
    });
  }

  return (
    <Frame title={data?.treatment.name ?? 'Tratamiento'} headingRef={heading}>
      <ChangeNotice mutation={mutation} />
      <CollectionNotice
        state={listing}
        firstPath={path}
        retry={listing.refresh}
        retryRef={retryListing}
      />
      {data && !listing.invalidPage && (
        <>
          <div className="treatment-actions">
            <p>{documentCount(data.count)}</p>
            {editor !== 'documents' && (
              <button
                ref={addButton}
                type="button"
                className="documents-action"
                disabled={disabled}
                onClick={() => setEditor('documents')}
              >
                Agregar documento
              </button>
            )}
            {editor !== 'name' && (
              <button
                ref={renameButton}
                type="button"
                disabled={disabled}
                onClick={() => setEditor('name')}
              >
                Cambiar nombre
              </button>
            )}
            <TreatmentColorPicker
              color={data.treatment.color}
              disabled={disabled}
              label="Cambiar color"
              open={editor === 'color'}
              triggerRef={colorButton}
              onToggle={() =>
                editor === 'color' ? closeEditor() : setEditor('color')
              }
              onSelect={changeColor}
            />
          </div>
          {editor === 'name' && (
            <NameForm
              group={data.treatment}
              mutation={mutation}
              disabled={disabled}
              reload={refresh}
              finished={finished}
              cancel={closeEditor}
            />
          )}
          {editor === 'documents' && (
            <CandidatePicker
              group={data.treatment}
              access={access}
              disabled={disabled}
              choose={(document) => change(document, true)}
              close={closeEditor}
            />
          )}
          {!listing.error && (
            <>
              {data.count ? (
                <DocumentCards
                  documents={data.results}
                  action={(document) => (
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={`Quitar ${document.title} del tratamiento`}
                      onClick={() => change(document, false)}
                    >
                      Quitar del tratamiento
                    </button>
                  )}
                />
              ) : (
                <p>Aún no hay documentos en este tratamiento.</p>
              )}
              {page && (
                <Pagination
                  page={page}
                  count={data.count}
                  path={path}
                  disabled={disabled}
                />
              )}
            </>
          )}
        </>
      )}
    </Frame>
  );
}

function GroupPicker({
  access,
  document,
  disabled,
  choose,
  close,
}: {
  access: HistoryAccess;
  document: HistoryDocument;
  disabled: boolean;
  choose: (group: TreatmentSummary) => void;
  close: () => void;
}) {
  const [page, setPage] = useState(1);
  const listing = useTreatmentCollection(readTreatments, page, access);
  const data = listing.data;

  function changePage(number: number) {
    listing.refresh();
    setPage(number);
  }

  return (
    <section
      className="documents-panel treatment-form"
      aria-label="Elegir tratamiento"
    >
      <PickerHeading>Elige un tratamiento para {document.title}</PickerHeading>
      <CollectionNotice
        state={listing}
        retry={() => (listing.invalidPage ? changePage(1) : listing.refresh())}
      />
      {data && !listing.loading && !listing.error && (
        <>
          {data.count ? (
            <ul className="treatment-picker">
              {data.results.map((group) => (
                <li key={group.id}>
                  <span>{group.name}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Asociar a ${group.name}`}
                    onClick={() => choose(group)}
                  >
                    Asociar
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Crea un tratamiento en <Link to={indexPath}>Mi historial</Link>{' '}
              para organizar este documento.
            </p>
          )}
          <Pagination
            page={page}
            count={data.count}
            choose={changePage}
            disabled={disabled}
          />
        </>
      )}
      <button type="button" disabled={disabled} onClick={close}>
        Cerrar selector
      </button>
    </section>
  );
}

const readUnassigned = (page: number, signal: AbortSignal) =>
  readHistoryDocuments(unassignedPath, page, signal);

function Unassigned({ access, page }: CollectionProps) {
  const listing = useTreatmentCollection(
    readUnassigned,
    page,
    access,
    unassignedUrl,
  );
  const mutation = useTreatmentMutation(access);
  const [selected, setSelected] = useState<HistoryDocument | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useReturnFocus(mutation.blocked || listing.loading);
  const data = listing.data;
  const disabled =
    mutation.blocked || listing.loading || Boolean(listing.error);

  function closePicker() {
    returnFocus(() =>
      trigger.current?.isConnected && !trigger.current.disabled
        ? trigger.current
        : heading.current,
    );
    setSelected(null);
  }

  function associate(group: Treatment) {
    if (!selected || disabled) return;
    const document = selected.id;
    void mutation.start({
      write: async (token, signal) => {
        const current = await readMembership(group.id, document, signal);
        if (signal.aborted) return current;
        return writeMembership(current, document, true, token);
      },
      read: (signal) => readMembership(group.id, document, signal),
      matches: (saved) => saved.included,
      saved: () => {
        closePicker();
        listing.refresh(true);
      },
      reloaded: () => {
        closePicker();
        listing.refresh(true);
      },
    });
  }

  return (
    <Frame
      title="Sin tratamiento"
      description="Documentos guardados que aún no has asociado a un tratamiento."
      headingRef={heading}
    >
      <ChangeNotice mutation={mutation} />
      <CollectionNotice
        state={listing}
        firstPath={unassignedUrl}
        retry={listing.refresh}
      />
      {selected && (
        <GroupPicker
          access={access}
          document={selected}
          disabled={disabled}
          choose={associate}
          close={closePicker}
        />
      )}
      {data && !listing.error && !listing.invalidPage && (
        <>
          {data.count ? (
            <DocumentCards
              documents={data.results}
              action={(document) => (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Elegir tratamiento para ${document.title}`}
                  onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setSelected(document);
                  }}
                >
                  Elegir tratamiento
                </button>
              )}
            />
          ) : (
            <p>No hay documentos sin tratamiento.</p>
          )}
          {page && (
            <Pagination
              page={page}
              count={data.count}
              path={unassignedUrl}
              disabled={disabled}
            />
          )}
        </>
      )}
    </Frame>
  );
}

function AcceptedReports({
  access,
  id,
  page,
}: CollectionProps & { id: string }) {
  const path = reportsUrl(id);
  const read = useCallback(
    (number: number, signal: AbortSignal) =>
      readAcceptedReports(id, number, signal),
    [id],
  );
  const listing = useTreatmentCollection(read, page, access);
  const data = listing.data;
  return (
    <Frame title="Informes aceptados">
      <p>
        <Link to={`/documentos/${encodeURIComponent(id)}`}>
          Ver documento de origen
        </Link>
      </p>
      <CollectionNotice
        state={listing}
        firstPath={path}
        retry={listing.refresh}
      />
      {data && !listing.error && !listing.invalidPage && (
        <>
          {data.count ? (
            <ul className="treatment-list">
              {data.results.map((report) => (
                <li
                  className="documents-panel treatment-document"
                  key={report.id}
                >
                  <h2>{report.title}</h2>
                  <p>
                    Por {report.author_reference.display_name} (@
                    {report.author_reference.username}) ·{' '}
                    {calendarDate(report.report_date)}
                  </p>
                  <Link to={`/informes/recibidos/${report.id}`}>
                    Ver informe
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Este documento no tiene informes aceptados.</p>
          )}
          {page && <Pagination page={page} count={data.count} path={path} />}
        </>
      )}
    </Frame>
  );
}
