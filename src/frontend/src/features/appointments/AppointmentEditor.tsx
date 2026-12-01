import { useLayoutEffect, useRef, type FormEvent } from 'react';
import type { FieldErrors } from '@/shared/http';
import type { Appointment, AppointmentFields } from './api';

const fields = [
  { name: 'title', label: 'Título', type: 'text', required: true },
  { name: 'local_date', label: 'Fecha', type: 'date', required: true },
  {
    name: 'local_time',
    label: 'Hora (opcional)',
    type: 'time',
    required: false,
  },
  {
    name: 'professional',
    label: 'Profesional (opcional)',
    type: 'text',
    required: false,
  },
  {
    name: 'location',
    label: 'Centro o lugar (opcional)',
    type: 'text',
    required: false,
  },
] as const;

export function AppointmentEditor({
  item,
  locked,
  errors,
  onSave,
  onClose,
}: {
  item: Appointment | null;
  locked: boolean;
  errors: FieldErrors;
  onSave: (fields: AppointmentFields, zone: string) => void;
  onClose: () => void;
}) {
  const title = useRef<HTMLInputElement>(null);
  const zone =
    item?.time_zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

  useLayoutEffect(() => {
    title.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!locked && Object.keys(errors).length) {
      const first = fields.find(({ name }) => errors[name]?.length);
      if (first) document.getElementById(`appointment-${first.name}`)?.focus();
    }
  }, [errors, locked]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || !zone) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '');
    onSave(
      {
        title: read('title'),
        local_date: read('local_date'),
        local_time: read('local_time') || null,
        professional: read('professional'),
        location: read('location'),
      },
      zone,
    );
  }

  return (
    <form
      className="documents-panel appointment-editor"
      onSubmit={submit}
      aria-labelledby="appointment-editor-title"
    >
      <h2 id="appointment-editor-title">
        {item ? 'Editar consulta' : 'Anotar consulta'}
      </h2>
      <fieldset disabled={locked}>
        {fields.map(({ name, label, type, required }) => {
          const id = `appointment-${name}`;
          const error = errors[name]?.join(' ');
          const dateField = type === 'date' || type === 'time';
          const describedBy = [
            dateField ? 'appointment-zone' : '',
            error ? `${id}-error` : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div key={name} className="appointment-field">
              <label htmlFor={id}>{label}</label>
              <input
                ref={name === 'title' ? title : undefined}
                id={id}
                name={name}
                type={type}
                required={required}
                defaultValue={item?.[name] ?? ''}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy || undefined}
              />
              {error && (
                <p id={`${id}-error`} className="documents-error">
                  {error}
                </p>
              )}
            </div>
          );
        })}
        <p
          id="appointment-zone"
          className={zone && !errors.time_zone ? undefined : 'documents-error'}
        >
          {zone
            ? `Zona horaria · ${zone}`
            : 'No se pudo detectar la zona horaria del dispositivo.'}
          {errors.time_zone && ` ${errors.time_zone.join(' ')}`}
        </p>
        <div className="treatment-actions">
          <button type="submit" disabled={!zone}>
            Guardar consulta
          </button>
          <button type="button" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function AppointmentWithdrawDialog({
  item,
  onClose,
  onConfirm,
}: {
  item: Appointment;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const dialog = element.current;
    dialog?.showModal();
    cancel.current?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={element}
      className="documents-panel appointment-dialog"
      aria-labelledby="appointment-withdraw-title"
      aria-describedby="appointment-withdraw-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id="appointment-withdraw-title">¿Retirar esta consulta?</h2>
      <p id="appointment-withdraw-description">
        «{item.title}» se quitará de tu agenda de MEDLINK.
      </p>
      <div className="treatment-actions">
        <button type="button" ref={cancel} onClick={onClose}>
          Cancelar
        </button>
        <button type="button" onClick={onConfirm}>
          Retirar consulta
        </button>
      </div>
    </dialog>
  );
}
