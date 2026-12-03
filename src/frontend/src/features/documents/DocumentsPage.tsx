import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { ProcessingPanel } from '@/features/processing/ProcessingPanel';
import type { useAccess } from '@/features/auth/useAccess';
import logo from '@/shared/assets/5328d.svg';
import { AccessError, type FieldErrors } from '@/shared/http';
import {
  CATEGORIES,
  MAX_BYTES,
  downloadDocument,
  readDocument,
  readDocuments,
  uploadDocument,
  type MedicalDocument,
} from './api';
import type { useDocumentUpload } from './useDocumentUpload';
import './documents.css';

type Access = ReturnType<typeof useAccess>;
type Mode = 'list' | 'upload' | 'detail' | 'review';
const REVIEW_FIELDS = 'Revisa los campos indicados.';
function failureMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'No se pudo completar la operación. Vuelve a intentar.';
}
function date(value: string | null) {
  if (!value) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}
function uploaded(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
function size(bytes: number) {
  if (bytes < 1024) return `${bytes} bytes`;
  const unit = bytes < 1024 * 1024 ? 'KiB' : 'MiB';
  const divisor = unit === 'KiB' ? 1024 : 1024 * 1024;
  return `${(bytes / divisor).toLocaleString('es-CL', { maximumFractionDigits: 2 })} ${unit}`;
}

export function DocumentsPage({
  access,
  mode,
  upload,
}: {
  access: Access;
  mode: Mode;
  upload: ReturnType<typeof useDocumentUpload>;
}) {
  const title =
    mode === 'upload'
      ? 'Cargar documento'
      : mode === 'review'
        ? 'Revisión de laboratorio'
        : mode === 'detail'
          ? 'Detalle del documento'
          : 'Mis documentos';
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus({ preventScroll: true });
  }, [title]);
  function navigation(to: string, text: string) {
    return access.busy ? (
      <span aria-disabled="true">{text}</span>
    ) : (
      <Link to={to}>{text}</Link>
    );
  }
  return (
    <div className="documents medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        {navigation('/inicio', 'Volver al inicio')}
      </header>
      <main className="documents-main">
        <nav aria-label="Documentos">
          {navigation('/documentos', 'Mis documentos')}
          {navigation('/documentos/recibidos', 'Documentos recibidos')}
          {mode !== 'list' &&
            navigation('/documentos/nuevo', 'Cargar documento')}
        </nav>
        <div className="documents-heading">
          <div>
            <p className="documents-eyebrow">TU ESPACIO PERSONAL</p>
            <h1 tabIndex={-1} ref={heading}>
              {title}
            </h1>
            <p>
              {mode === 'review'
                ? 'Revisa cada resultado y conserva su vínculo con el original.'
                : 'Guarda tus originales y encuéntralos cuando los necesites.'}
            </p>
          </div>
          <span className="documents-private">Acceso privado</span>
        </div>
        {mode === 'list' ? (
          <DocumentList access={access} />
        ) : mode === 'upload' ? (
          <UploadForm access={access} upload={upload} />
        ) : (
          <DetailLoader access={access} review={mode === 'review'} />
        )}
      </main>
    </div>
  );
}
function ErrorNotice({
  message,
  children,
}: {
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="documents-error">
      <p role="alert">{message}</p>
      {children}
    </div>
  );
}
function DocumentList({ access }: { access: Access }) {
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [page, setPage] = useState(1);
  const [next, setNext] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const retrySession = useRef(access.retry);
  useLayoutEffect(() => {
    retrySession.current = access.retry;
  });
  useLayoutEffect(() => {
    const controller = new AbortController();
    let current = true;
    void readDocuments(page, controller.signal)
      .then((result) => {
        if (!current) return;
        setDocuments((old) =>
          page === 1 ? result.documents : [...old, ...result.documents],
        );
        setNext(result.next);
      })
      .catch((failure: unknown) => {
        if (!current) return;
        if (
          failure instanceof AccessError &&
          failure.code === 'session_required'
        )
          retrySession.current();
        setError(failureMessage(failure));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [page, retry]);
  return (
    <section className="documents-panel" aria-label="Documentos guardados">
      {error && (
        <ErrorNotice message={error}>
          <button
            onClick={() => {
              setError('');
              setLoading(true);
              setRetry(retry + 1);
            }}
          >
            Consultar de nuevo
          </button>
        </ErrorNotice>
      )}
      {loading && <p role="status">Cargando documentos…</p>}
      {!loading && !error && documents.length === 0 && (
        <div className="documents-empty">
          <span aria-hidden="true">＋</span>
          <h2>Aquí comienza tu archivo personal</h2>
          <p>
            Aún no tienes documentos guardados. Puedes cargar un examen, una
            receta o un informe.
          </p>
          <Link className="documents-action" to="/documentos/nuevo">
            Cargar mi primer documento
          </Link>
        </div>
      )}
      {documents.length > 0 && (
        <ul className="documents-list">
          {documents.map((document) => (
            <li key={document.id}>
              <span className="documents-file-icon" aria-hidden="true">
                {document.format}
              </span>
              <div>
                <span className="documents-category">
                  {CATEGORIES[document.category]}
                </span>
                <h2>
                  <Link to={`/documentos/${document.id}`}>
                    {document.title}
                  </Link>
                </h2>
                <p>Fecha del documento: {date(document.document_date)}</p>
                <p className="documents-muted">
                  Cargado el {uploaded(document.uploaded_at)}
                </p>
              </div>
              <Link
                className="documents-open"
                to={`/documentos/${document.id}`}
              >
                Ver detalle <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {next !== null && !error && (
        <button
          disabled={loading || access.busy}
          onClick={() => {
            setLoading(true);
            setPage(next);
          }}
        >
          Ver documentos anteriores
        </button>
      )}
      {(documents.length > 0 || error) && (
        <div className="documents-add-footer">
          {access.busy ? (
            <span
              className="documents-add"
              aria-disabled="true"
              aria-label="Cargar documento"
            >
              <span aria-hidden="true">+</span>
            </span>
          ) : (
            <Link
              className="documents-add"
              to="/documentos/nuevo"
              aria-label="Cargar documento"
              title="Cargar documento"
            >
              <span aria-hidden="true">+</span>
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
function UploadForm({
  access,
  upload,
}: {
  access: Access;
  upload: ReturnType<typeof useDocumentUpload>;
}) {
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [uncertain, setUncertain] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof uploadDocument>
  > | null>(null);
  const mounted = useRef(false);
  const pending = useRef(false);
  const summary = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const disabled = access.busy || uncertain;
  const fileMessages = upload.fields.dropError
    ? [upload.fields.dropError]
    : errors.file;
  useLayoutEffect(() => {
    const input = fileInput.current;
    const file = upload.fields.file;
    if (!input || input.files?.[0] === file) return;
    if (!file) input.value = '';
    else if (typeof DataTransfer !== 'undefined') {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
    }
  }, [upload.fields.file]);

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useLayoutEffect(() => {
    if (error || result) summary.current?.focus();
  }, [error, result]);
  const fieldError = (name: string, messages = errors[name]) =>
    messages?.length ? (
      <p id={`${name}-error`} className="documents-field-error">
        {messages.join(' ')}
      </p>
    ) : null;
  function clearFileError() {
    if (
      error === REVIEW_FIELDS &&
      errors.file?.length &&
      Object.keys(errors).length === 1
    ) {
      setError('');
    }
    setErrors((previous) => {
      if (!previous.file) return previous;
      const next = { ...previous };
      delete next.file;
      return next;
    });
  }
  async function submit(form: HTMLFormElement) {
    if (pending.current || access.busy || uncertain) return;
    const body = new FormData(form);
    const file = upload.fields.file;
    if (!file) {
      setErrors({ file: ['Selecciona un archivo.'] });
      setError(REVIEW_FIELDS);
      return;
    }
    body.set('file', file);
    if (file instanceof File && (file.size === 0 || file.size > MAX_BYTES)) {
      setErrors({ file: ['Selecciona un archivo no vacío de hasta 10 MiB.'] });
      setError(REVIEW_FIELDS);
      return;
    }
    if (!body.get('document_date')) body.delete('document_date');
    pending.current = true;
    setError('');
    setErrors({});
    try {
      const saved = await access.privateWrite((csrf) =>
        uploadDocument(body, csrf),
      );
      if (mounted.current && saved.current) setResult(saved.value);
    } catch (failure) {
      if (!mounted.current) return;
      if (failure instanceof AccessError && failure.code === 'csrf_failed') {
        setError(
          'La protección se renovó. Vuelve a enviar el formulario para continuar.',
        );
      } else {
        const unknown =
          !(failure instanceof AccessError) ||
          [
            'connection_error',
            'invalid_response',
            'unexpected_error',
            'unavailable',
          ].includes(failure.code);
        setUncertain(unknown);
        setError(
          unknown
            ? 'No se pudo confirmar el guardado. Consulta el listado antes de volver a cargar el archivo.'
            : failureMessage(failure),
        );
        if (failure instanceof AccessError) setErrors(failure.errors);
      }
    } finally {
      pending.current = false;
    }
  }
  if (result)
    return (
      <>
        <div
          className="documents-success"
          role="status"
          tabIndex={-1}
          ref={summary}
        >
          {result.reused
            ? 'Este archivo ya está guardado. Se conservan sus datos originales.'
            : 'Documento guardado.'}
        </div>
        <DocumentDetail document={result.document} access={access} />
        <Link to={`/documentos/${result.document.id}`}>Abrir este detalle</Link>
      </>
    );
  return (
    <section className="documents-panel documents-upload">
      <div className="documents-form-intro">
        <h2>Conserva un original</h2>
        <p>PDF, JPG/JPEG o PNG · Un archivo por envío · Hasta 10 MiB</p>
      </div>
      {error && (
        <div ref={summary} tabIndex={-1}>
          <ErrorNotice message={error}>
            <Link to="/documentos">Consultar mis documentos</Link>
          </ErrorNotice>
        </div>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(event.currentTarget);
        }}
      >
        <fieldset disabled={disabled}>
          <label htmlFor="document-file">
            Archivo <span>(obligatorio)</span>
          </label>
          <div
            className="documents-file-input"
            data-dragging={draggingFile && !disabled}
            onDragEnter={(event) => {
              if (!event.dataTransfer.types.includes('Files')) return;
              event.preventDefault();
              if (disabled || pending.current) return;
              upload.beginDrop(event.currentTarget);
              // Pasar entre los hijos del recuadro no termina el arrastre.
              dragDepth.current += 1;
              setDraggingFile(true);
            }}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes('Files')) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
            }}
            onDragLeave={(event) => {
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (dragDepth.current === 0) {
                upload.cancelDrop(event.currentTarget);
                setDraggingFile(false);
              }
            }}
            onDrop={(event) => {
              if (!event.dataTransfer.types.includes('Files')) return;
              event.preventDefault();
              dragDepth.current = 0;
              setDraggingFile(false);
              if (disabled || pending.current) return;

              clearFileError();
              upload.completeDrop(
                event.currentTarget,
                event.dataTransfer.files,
              );
            }}
          >
            <p className="documents-drop-prompt">
              {draggingFile && !disabled
                ? 'Suelta el archivo aquí'
                : 'Arrastra un archivo hasta aquí'}
            </p>
            <input
              ref={fileInput}
              id="document-file"
              name="file"
              type="file"
              onClick={(event) => upload.openPicker(event.currentTarget)}
              onChange={(event) => {
                clearFileError();
                upload.change({
                  file: event.currentTarget.files?.[0] ?? null,
                  dropError: '',
                });
              }}
              required={!upload.fields.file}
              accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
              aria-describedby={`file-help${fileMessages ? ' file-error' : ''}`}
              aria-invalid={!!fileMessages}
            />
            <p id="file-help">
              No se admiten PDF cifrados o protegidos por contraseña.
            </p>
            <p className="documents-file-name" role="status">
              {upload.fields.file &&
                `Archivo seleccionado: ${upload.fields.file.name}`}
            </p>
            <div aria-live="polite">{fieldError('file', fileMessages)}</div>
          </div>
          <label htmlFor="document-title">
            Título <span>(obligatorio)</span>
          </label>
          <input
            id="document-title"
            value={upload.fields.title}
            onChange={(event) => upload.change({ title: event.target.value })}
            name="title"
            required
            maxLength={160}
            placeholder="Por ejemplo, examen de control"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {fieldError('title')}
          <div className="documents-form-row">
            <div>
              <label htmlFor="document-category">
                Categoría <span>(obligatoria)</span>
              </label>
              <select
                id="document-category"
                name="category"
                required
                value={upload.fields.category}
                onChange={(event) =>
                  upload.change({
                    category: event.target
                      .value as typeof upload.fields.category,
                  })
                }
                aria-invalid={!!errors.category}
                aria-describedby={
                  errors.category ? 'category-error' : undefined
                }
              >
                <option value="" disabled>
                  Selecciona una categoría
                </option>
                {Object.entries(CATEGORIES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {fieldError('category')}
            </div>
            <div>
              <label htmlFor="document-date">
                Fecha del documento <span>(opcional)</span>
              </label>
              <input
                id="document-date"
                value={upload.fields.documentDate}
                onChange={(event) =>
                  upload.change({ documentDate: event.target.value })
                }
                name="document_date"
                type="date"
                aria-invalid={!!errors.document_date}
                aria-describedby={`date-help${errors.document_date ? ' document_date-error' : ''}`}
              />
              <p id="date-help" className="documents-muted">
                Si no la conoces, déjala vacía.
              </p>
              {fieldError('document_date')}
            </div>
          </div>
          <p className="documents-help">
            Se conserva el archivo original. Esta carga no extrae datos ni añade
            antecedentes al historial.
          </p>
          <button type="submit" className="documents-action">
            {access.busy ? 'Guardando…' : 'Guardar documento'}
          </button>
        </fieldset>
      </form>
      {access.busy && (
        <p role="status">
          Guardando… Puedes consultar el resultado en el listado si abandonas
          esta pantalla.
        </p>
      )}
    </section>
  );
}
function DetailLoader({
  access,
  review = false,
}: {
  access: Access;
  review?: boolean;
}) {
  const { documentId = '' } = useParams();
  const [document, setDocument] = useState<MedicalDocument | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const retrySession = useRef(access.retry);
  useLayoutEffect(() => {
    retrySession.current = access.retry;
  });
  useLayoutEffect(() => {
    let current = true;
    const controller = new AbortController();
    void readDocument(documentId, controller.signal)
      .then((value) => {
        if (current) setDocument(value);
      })
      .catch((failure: unknown) => {
        if (!current) return;
        if (
          failure instanceof AccessError &&
          failure.code === 'session_required'
        )
          retrySession.current();
        setError(failureMessage(failure));
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [documentId, retry]);
  if (error)
    return (
      <ErrorNotice message={error}>
        <button
          onClick={() => {
            setError('');
            setRetry(retry + 1);
          }}
        >
          Consultar de nuevo
        </button>
        <Link to="/documentos">Volver a mis documentos</Link>
      </ErrorNotice>
    );
  return document ? (
    <DocumentDetail document={document} access={access} review={review} />
  ) : (
    <p role="status">Cargando documento…</p>
  );
}
function DocumentDetail({
  document,
  access,
  review = false,
}: {
  document: MedicalDocument;
  access: Access;
  review?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const scope = useRef<{
    current: boolean;
    pending: boolean;
    url: string | null;
    controller: AbortController | null;
  }>({ current: false, pending: false, url: null, controller: null });
  useLayoutEffect(() => {
    const current = scope.current;
    current.current = true;
    return () => {
      current.current = false;
      current.controller?.abort();
      if (current.url) URL.revokeObjectURL(current.url);
    };
  }, []);
  async function download() {
    const current = scope.current;
    if (current.pending) return;
    current.pending = true;
    current.controller = new AbortController();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const blob = await downloadDocument(document, current.controller.signal);
      if (!current.current) return;
      current.url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = current.url;
      link.download = document.original_name;
      link.click();
      const url = current.url;
      setTimeout(() => {
        URL.revokeObjectURL(url);
        if (current.url === url) current.url = null;
      }, 0);
      setMessage('Original recibido. La descarga se ha enviado al navegador.');
    } catch (failure) {
      if (!current.current) return;
      if (failure instanceof AccessError && failure.code === 'session_required')
        access.retry();
      setError(failureMessage(failure));
    } finally {
      current.pending = false;
      if (current.current) setBusy(false);
    }
  }
  const metadata = (
    <dl>
      {[
        ['Fecha del documento', date(document.document_date)],
        ['Nombre original', document.original_name],
        ['Formato', document.format],
        ['Tamaño', size(document.size)],
        ['Fecha de carga', uploaded(document.uploaded_at)],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  const downloadAction = (
    <button
      className="documents-action"
      disabled={busy || access.busy}
      onClick={() => void download()}
    >
      {busy ? 'Descargando…' : 'Descargar original'}
    </button>
  );
  return (
    <article
      className={`documents-panel documents-detail${review ? ' documents-review' : ''}`}
    >
      {review ? (
        <>
          <header className="documents-review-source">
            <div>
              <p className="documents-eyebrow">DOCUMENTO DE ORIGEN</p>
              <h2>{document.title}</h2>
              <p className="documents-muted">
                {CATEGORIES[document.category]} · {document.format} ·{' '}
                {size(document.size)}
              </p>
            </div>
            {downloadAction}
          </header>
          <details className="documents-source-details">
            <summary>Información del documento</summary>
            {metadata}
          </details>
        </>
      ) : (
        <>
          <span className="documents-category">
            {CATEGORIES[document.category]}
          </span>
          <h2>{document.title}</h2>
          {metadata}
          {downloadAction}
        </>
      )}
      {busy && <p role="status">Descargando original…</p>}
      {message && <p role="status">{message}</p>}
      {error && <ErrorNotice message={error} />}
      {!review && !access.busy && (
        <Link
          className="documents-action"
          to={`/documentos/${document.id}/compartir`}
        >
          Compartir documento
        </Link>
      )}
      <ProcessingPanel
        key={document.id}
        documentId={document.id}
        access={access}
        review={review}
      />
    </article>
  );
}
