import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router';
import { PAGE_SIZE } from '@/features/history/treatmentsApi';
import {
  collectionPage,
  pageUrl,
  useTreatmentCollection,
  type HistoryAccess,
} from '@/features/history/useTreatments';
import logo from '@/shared/assets/5328d.svg';
import { readMedications, type Medication } from './api';
import { MedicationEditor } from './MedicationEditor';
import { MedicationDeletionDialog } from './MedicationDeletionDialog';
import '@/features/documents/documents.css';
import '@/features/history/history.css';
import './medications.css';

const path = '/medicamentos';
const createdMessage = 'Medicamento registrado.';
const deletedMessage = 'Medicamento eliminado.';
// La revalidación de sesión puede volver a montar la vista en la misma ubicación.
const announcedNotices = new WeakSet<object>();
const pendingDeletionRefreshes = new WeakMap<object, number>();

export function MedicationsPage({ access }: { access: HistoryAccess }) {
  const location = useLocation();
  const page = collectionPage(location.search);
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const accountId =
    access.session.kind === 'account' ? access.session.account.id : null;
  const returnedFromDeletion =
    navigationType === 'REPLACE' &&
    accountId !== null &&
    location.state?.medicationDeletedFor === accountId;
  const recoverDeletion = useCallback(() => {
    if (
      accountId !== null &&
      (pendingDeletionRefreshes.get(location) === accountId ||
        (returnedFromDeletion && !announcedNotices.has(location)))
    ) {
      return { medicationDeletedFor: accountId };
    }
    return undefined;
  }, [accountId, location, returnedFromDeletion]);
  const listing = useTreatmentCollection(
    readMedications,
    page,
    access,
    path,
    recoverDeletion,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const restoreFocus = useRef(false);
  const [editor, setEditor] = useState<{ initial: Medication | null } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<Medication | null>(null);
  const hasCreationNotice =
    navigationType === 'PUSH' &&
    accountId !== null &&
    location.state?.medicationCreatedFor === accountId &&
    !announcedNotices.has(location);
  const [confirmation, setConfirmation] = useState(
    hasCreationNotice
      ? createdMessage
      : recoverDeletion()
        ? deletedMessage
        : '',
  );
  const confirmationMessage =
    listing.loading && confirmation !== deletedMessage ? '' : confirmation;
  const data =
    !listing.loading && !listing.error && !listing.invalidPage
      ? listing.data
      : undefined;

  useLayoutEffect(() => {
    document.title = 'Medicamentos | MEDLINK';
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  useLayoutEffect(() => {
    if (hasCreationNotice && confirmationMessage === createdMessage)
      announcedNotices.add(location);
  }, [hasCreationNotice, confirmationMessage, location]);

  useLayoutEffect(() => {
    if (data && recoverDeletion()) {
      pendingDeletionRefreshes.delete(location);
      announcedNotices.add(location);
    }
  }, [data, location, recoverDeletion]);

  useLayoutEffect(() => {
    if (editor || deleting || listing.loading || !restoreFocus.current) return;
    const element = returnTo.current;
    const replacement = element?.id
      ? document.getElementById(element.id)
      : null;
    (element?.isConnected
      ? element
      : (replacement ?? heading.current)
    )?.focus();
    restoreFocus.current = false;
    returnTo.current = null;
  }, [editor, deleting, listing.loading]);

  function open(initial: Medication | null, trigger: HTMLButtonElement) {
    returnTo.current = trigger;
    setConfirmation('');
    setEditor({ initial });
  }

  function close() {
    restoreFocus.current = true;
    setEditor(null);
  }

  function saved(created: boolean) {
    close();
    if (created && page !== 1) {
      void navigate(path, { state: { medicationCreatedFor: accountId } });
      return;
    }
    setConfirmation(created ? createdMessage : 'Medicamento actualizado.');
    listing.refresh();
  }

  function confirmDeletion(item: Medication, trigger: HTMLButtonElement) {
    returnTo.current = trigger;
    setConfirmation('');
    setDeleting(item);
  }

  function closeDeletion() {
    restoreFocus.current = true;
    setDeleting(null);
  }

  function deleted() {
    closeDeletion();
    if (accountId !== null) pendingDeletionRefreshes.set(location, accountId);
    setConfirmation(deletedMessage);
    listing.refresh(true);
  }

  return (
    <div className="documents history medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main treatment-main medications-main">
        <nav aria-label="Medicamentos">
          <Link to="/inicio">Inicio</Link>
          <Link to="/examenes">Exámenes</Link>
          <Link to="/historial">Tratamientos</Link>
        </nav>
        <div className="documents-heading">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              Medicamentos
            </h1>
            <p>Consulta los medicamentos que registraste y sus tratamientos.</p>
          </div>
          <button
            type="button"
            className="documents-action"
            disabled={!!editor || !!deleting || access.busy}
            onClick={(event) => open(null, event.currentTarget)}
          >
            Registrar medicamento
          </button>
        </div>
        {editor && (
          <MedicationEditor
            access={access}
            initial={editor.initial}
            onClose={close}
            onSaved={saved}
            onReloaded={() => listing.refresh()}
          />
        )}
        {deleting && (
          <MedicationDeletionDialog
            access={access}
            initial={deleting}
            onClose={closeDeletion}
            onDeleted={deleted}
          />
        )}
        <p
          className={
            confirmationMessage ? 'medication-confirmation' : undefined
          }
          role="status"
        >
          {confirmationMessage}
        </p>
        {listing.invalidPage ? (
          <div className="documents-panel documents-error">
            <p role="alert">Esta página no está disponible.</p>
            <Link to={path}>Volver a la primera página</Link>
          </div>
        ) : listing.loading ? (
          <p role="status">Consultando medicamentos…</p>
        ) : listing.error ? (
          <div className="documents-panel documents-error">
            <p role="alert">No se pudieron consultar tus medicamentos.</p>
            <button
              type="button"
              onClick={() => {
                listing.refresh(!!recoverDeletion());
                heading.current?.focus();
              }}
            >
              Consultar de nuevo
            </button>
          </div>
        ) : null}
        {data && (
          <section aria-label="Medicamentos registrados">
            <p className="history-count">
              {data.count}{' '}
              {data.count === 1
                ? 'medicamento registrado'
                : 'medicamentos registrados'}
            </p>
            {data.count === 0 ? (
              <div className="documents-panel">
                <h2>Todavía no tienes medicamentos registrados</h2>
                <p>Puedes registrar un medicamento con o sin tratamiento.</p>
              </div>
            ) : (
              <ul className="treatment-list">
                {data.results.map((item) => (
                  <li
                    key={item.id}
                    className="documents-panel treatment-document"
                  >
                    <h2 id={`medication-${item.id}`}>{item.name}</h2>
                    <div className="medication-treatment">
                      <h3>Tratamiento</h3>
                      {item.treatment ? (
                        <Link
                          to={`/historial/tratamientos/${item.treatment.id}`}
                        >
                          {item.treatment.name}
                        </Link>
                      ) : (
                        <p>Sin tratamiento</p>
                      )}
                    </div>
                    <div className="treatment-actions">
                      <button
                        id={`edit-medication-${item.id}`}
                        type="button"
                        aria-describedby={`medication-${item.id}`}
                        disabled={!!editor || !!deleting || access.busy}
                        onClick={(event) => open(item, event.currentTarget)}
                      >
                        Editar medicamento
                      </button>
                      <button
                        id={`delete-medication-${item.id}`}
                        type="button"
                        className="medication-delete-action"
                        aria-describedby={`medication-${item.id}`}
                        disabled={!!editor || !!deleting || access.busy}
                        onClick={(event) =>
                          confirmDeletion(item, event.currentTarget)
                        }
                      >
                        Eliminar medicamento
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {page && data.count > PAGE_SIZE && (
              <nav className="history-pagination" aria-label="Paginación">
                {page > 1 && (
                  <Link to={pageUrl(path, page - 1)}>Página anterior</Link>
                )}
                <span>
                  Página {page} de {Math.ceil(data.count / PAGE_SIZE)}
                </span>
                {page * PAGE_SIZE < data.count && (
                  <Link to={pageUrl(path, page + 1)}>Página siguiente</Link>
                )}
              </nav>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
