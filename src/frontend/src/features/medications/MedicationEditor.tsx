import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { isHistoryName, trimHistoryName } from '@/features/history/historyName';
import {
  PAGE_SIZE,
  readTreatments,
  type TreatmentReference,
} from '@/features/history/treatmentsApi';
import {
  useTreatmentCollection,
  useTreatmentMutation,
  type HistoryAccess,
} from '@/features/history/useTreatments';
import {
  createMedication,
  editMedication,
  readMedication,
  recoverMedication,
  type Medication,
  type MedicationFields,
} from './api';

function TreatmentOptions({
  access,
  page,
  onPage,
  focusOnLoad,
  selected,
  onSelect,
  disabled,
  error,
}: {
  access: HistoryAccess;
  page: number;
  onPage: (page: number) => void;
  focusOnLoad: boolean;
  selected: TreatmentReference | null;
  onSelect: (selection: TreatmentReference | null) => void;
  disabled: boolean;
  error?: string;
}) {
  const id = useId();
  const select = useRef<HTMLSelectElement>(null);
  const listing = useTreatmentCollection(readTreatments, page, access);
  const data = listing.error ? undefined : listing.data;
  const options = data?.results ?? [];
  const missingSelection =
    selected && !options.some((item) => item.id === selected.id);
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));
  useLayoutEffect(() => {
    if (focusOnLoad && !listing.loading && !select.current?.disabled)
      select.current?.focus();
  }, [focusOnLoad, listing.loading]);

  return (
    <div className="medication-options">
      <label htmlFor={id}>Tratamiento (opcional)</label>
      <select
        id={id}
        ref={select}
        value={selected?.id ?? ''}
        onChange={(event) =>
          onSelect(
            options.find((item) => item.id === event.target.value) ?? null,
          )
        }
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <option value="">Sin tratamiento</option>
        {missingSelection && (
          <option value={selected.id}>{selected.name}</option>
        )}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      {error && (
        <p className="documents-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {listing.loading ? (
        <p role="status">Consultando tratamientos…</p>
      ) : listing.invalidPage || listing.error ? (
        <div className="treatment-actions">
          <p role="alert">
            {listing.invalidPage
              ? 'Esta página de tratamientos ya no está disponible.'
              : 'No se pudieron consultar tus tratamientos.'}
          </p>
          <button
            type="button"
            onClick={() =>
              listing.invalidPage ? onPage(1) : listing.refresh()
            }
          >
            {listing.invalidPage
              ? 'Volver a la primera página de tratamientos'
              : 'Consultar tratamientos de nuevo'}
          </button>
        </div>
      ) : data?.count === 0 ? (
        <p>
          Puedes crear un tratamiento en <Link to="/historial">Historial</Link>.
        </p>
      ) : null}
      {data && pages > 1 && (
        <nav
          className="history-pagination"
          aria-label="Páginas de tratamientos"
        >
          <button
            type="button"
            disabled={disabled || page === 1}
            onClick={() => onPage(page - 1)}
          >
            Tratamientos anteriores
          </button>
          <span>
            Página {page} de {pages}
          </span>
          <button
            type="button"
            disabled={disabled || page === pages}
            onClick={() => onPage(page + 1)}
          >
            Tratamientos siguientes
          </button>
        </nav>
      )}
    </div>
  );
}

export function MedicationEditor({
  access,
  initial,
  onClose,
  onSaved,
  onReloaded,
}: {
  access: HistoryAccess;
  initial: Medication | null;
  onClose: () => void;
  onSaved: (created: boolean) => void;
  onReloaded: () => void;
}) {
  const id = useId();
  const [record, setRecord] = useState(initial);
  const [name, setName] = useState(initial?.name ?? '');
  const [selected, setSelected] = useState<TreatmentReference | null>(
    initial?.treatment ?? null,
  );
  const [page, setPage] = useState(1);
  const [focusOptions, setFocusOptions] = useState(false);
  const [invalidName, setInvalidName] = useState(false);
  const [retryCreation, setRetryCreation] = useState(false);
  const [deletedCreation, setDeletedCreation] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const check = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const creation = useRef<{ id: string; fields: MedicationFields } | null>(
    null,
  );
  const mutation = useTreatmentMutation(access);
  const fields = mutation.message?.fields;
  const nameError = invalidName
    ? 'Introduce un nombre válido de 1 a 100 caracteres.'
    : fields?.name?.[0];
  const treatmentError = fields?.treatment_id?.[0];

  useLayoutEffect(() => nameInput.current?.focus(), []);
  useLayoutEffect(() => {
    if (mutation.pending || access.busy) return;
    if (deletedCreation) close.current?.focus();
    else if (mutation.needsRecovery) check.current?.focus();
  }, [access.busy, deletedCreation, mutation.needsRecovery, mutation.pending]);

  function reload(saved?: Medication) {
    if (saved) {
      setRecord(saved);
      setName(saved.name);
      setSelected(saved.treatment);
      setRetryCreation(false);
      onReloaded();
    } else if (!record) {
      setRetryCreation(true);
    }
  }

  function submit() {
    if (mutation.blocked || deletedCreation) return;
    const normalizedName = trimHistoryName(name);
    if (!isHistoryName(normalizedName)) {
      setInvalidName(true);
      nameInput.current?.focus();
      return;
    }
    const values = { name: normalizedName, treatment_id: selected?.id ?? null };
    const matches = (saved: Medication) =>
      saved.name === values.name &&
      (saved.treatment?.id ?? null) === values.treatment_id;
    if (record) {
      void mutation.start({
        write: (csrf, signal) => editMedication(record, values, csrf, signal),
        read: (signal) => readMedication(record.id, signal),
        matches,
        saved: () => onSaved(false),
        reloaded: reload,
      });
      return;
    }

    if (
      !creation.current ||
      creation.current.fields.name !== values.name ||
      creation.current.fields.treatment_id !== values.treatment_id
    ) {
      creation.current = { id: crypto.randomUUID(), fields: values };
    }
    const operation = creation.current;
    setRetryCreation(false);
    void mutation.start({
      write: (csrf, signal) =>
        createMedication(operation.fields, operation.id, csrf, signal),
      read: (signal) => recoverMedication(operation.id, signal),
      matches,
      saved: () => onSaved(true),
      reloaded: reload,
      different: () =>
        'Se encontró el medicamento guardado. Revisa los datos de la ficha.',
      absentMessage:
        'Aún no se encontró el medicamento. Puedes volver a intentar el mismo registro.',
      terminalError: (error) => {
        if (error.code !== 'medication_deleted') return undefined;
        setDeletedCreation(true);
        return 'Este medicamento se eliminó. Cierra el formulario para registrar uno nuevo.';
      },
    });
  }

  return (
    <form
      className="documents-panel treatment-form medication-editor"
      aria-labelledby={`${id}-title`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h2 id={`${id}-title`}>
        {record ? 'Editar medicamento' : 'Registrar medicamento'}
      </h2>
      <label htmlFor={`${id}-name`}>Nombre del medicamento</label>
      <input
        id={`${id}-name`}
        ref={nameInput}
        required
        value={name}
        disabled={mutation.blocked || retryCreation || deletedCreation}
        aria-invalid={nameError ? true : undefined}
        aria-describedby={nameError ? `${id}-name-error` : undefined}
        onChange={(event) => {
          setName(event.target.value);
          setInvalidName(false);
        }}
      />
      {nameError && (
        <p className="documents-error" id={`${id}-name-error`} role="alert">
          {nameError}
        </p>
      )}
      <TreatmentOptions
        key={page}
        access={access}
        page={page}
        onPage={(nextPage) => {
          setFocusOptions(true);
          setPage(nextPage);
        }}
        focusOnLoad={focusOptions}
        selected={selected}
        onSelect={setSelected}
        disabled={mutation.blocked || retryCreation || deletedCreation}
        error={treatmentError}
      />
      {mutation.pending && (
        <p role="status">Guardando o comprobando el medicamento…</p>
      )}
      {mutation.message &&
        (!fields || (!fields.name && !fields.treatment_id)) && (
          <p
            className={mutation.message.error ? 'documents-error' : undefined}
            role={mutation.message.error ? 'alert' : 'status'}
          >
            {mutation.message.text}
          </p>
        )}
      <div className="treatment-actions">
        {mutation.needsRecovery ? (
          <button
            ref={check}
            type="button"
            disabled={mutation.pending}
            onClick={() => void mutation.retry()}
          >
            Comprobar guardado
          </button>
        ) : (
          !deletedCreation && (
            <button type="submit" disabled={mutation.blocked}>
              Guardar medicamento
            </button>
          )
        )}
        <button
          ref={close}
          type="button"
          disabled={mutation.pending || access.busy}
          onClick={onClose}
        >
          {deletedCreation ? 'Cerrar formulario' : 'Cancelar'}
        </button>
      </div>
    </form>
  );
}
