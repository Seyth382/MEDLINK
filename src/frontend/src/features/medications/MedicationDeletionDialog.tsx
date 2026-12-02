import { useId, useLayoutEffect, useRef, useState } from 'react';
import {
  useTreatmentMutation,
  type HistoryAccess,
} from '@/features/history/useTreatments';
import {
  deleteMedication,
  readMedicationDeletion,
  renewMedicationDeletionCsrf,
  type Medication,
} from './api';

export function MedicationDeletionDialog({
  access,
  initial,
  onClose,
  onDeleted,
}: {
  access: HistoryAccess;
  initial: Medication;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const check = useRef<HTMLButtonElement>(null);
  const [record, setRecord] = useState<Medication | null>(initial);
  const mutation = useTreatmentMutation(access);
  const busy = mutation.pending || access.busy;

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);

  useLayoutEffect(() => {
    if (!busy && mutation.needsRecovery) check.current?.focus();
    else if (!busy && mutation.message?.error) cancel.current?.focus();
  }, [busy, mutation.needsRecovery, mutation.message]);

  function confirm() {
    if (!record || mutation.blocked) return;
    void mutation.start({
      write: (csrf, signal) => deleteMedication(record, csrf, signal),
      renewCsrf: renewMedicationDeletionCsrf,
      read: (signal) => readMedicationDeletion(record.id, signal),
      matches: (state) => state.deleted,
      saved: onDeleted,
      reloaded: (state) =>
        setRecord(state && !state.deleted ? state.medication : null),
      different: () =>
        'La ficha sigue disponible. Revisa sus datos antes de volver a confirmar.',
      terminalError: (error) => {
        if (error.code !== 'not_found') return undefined;
        setRecord(null);
        return 'La ficha ya no está disponible. No se pudo confirmar su eliminación.';
      },
      retryMessage:
        'No se pudo comprobar la eliminación. Consulta el estado antes de volver a confirmar.',
    });
  }

  return (
    <dialog
      ref={dialog}
      className="documents-panel medication-deletion"
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id={`${id}-title`}>Eliminar medicamento</h2>
      <p id={`${id}-description`}>
        {record ? (
          <>
            Se eliminará la ficha de <strong>{record.name}</strong>
            {record.treatment && (
              <>
                {' '}
                del tratamiento <strong>{record.treatment.name}</strong>
              </>
            )}
            . Su programación se retirará de Calendario. Las tomas registradas
            seguirán disponibles. Esta acción es definitiva.
          </>
        ) : (
          'La ficha ya no está disponible.'
        )}
      </p>
      {mutation.pending && <p role="status">Comprobando la eliminación…</p>}
      {mutation.message?.error && (
        <p className="documents-error" role="alert">
          {mutation.message.text}
        </p>
      )}
      <div className="treatment-actions">
        <button ref={cancel} type="button" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        {mutation.needsRecovery ? (
          <button
            ref={check}
            type="button"
            onClick={() => void mutation.retry()}
            disabled={busy}
          >
            Comprobar eliminación
          </button>
        ) : (
          record && (
            <button
              type="button"
              className="medication-delete-action"
              onClick={confirm}
              disabled={mutation.blocked}
            >
              Eliminar
            </button>
          )
        )}
      </div>
    </dialog>
  );
}
