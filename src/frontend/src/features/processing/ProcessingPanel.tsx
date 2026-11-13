import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError } from '@/shared/http';
import {
  processingCommand,
  readProcessing,
  type Processing,
  type Review,
  type ReviewRow,
} from './api';
import { guardUnsavedReview } from '@/shared/unsavedNavigation';
import './processing.css';

type Access = ReturnType<typeof useAccess>;
const failure = (e: unknown) =>
  e instanceof Error ? e.message : 'No se pudo completar la operación.';
const labels = {
  analyte: 'Determinación',
  result: 'Resultado',
  unit: 'Unidad',
  reference: 'Referencia informada',
} as const;
const contentStates: Record<string, string> = {
  no_content: 'Sin contenido de laboratorio identificado.',
  unreadable: 'No se obtuvieron datos legibles para el alcance admitido.',
  out_of_scope: 'El contenido está fuera del alcance de laboratorio.',
  date_conflict:
    'Hay fechas de emisión contradictorias. Las filas siguen disponibles para revisión.',
  readable: 'Datos extraídos pendientes de revisión.',
};
const errors: Record<string, string> = {
  timeout: 'Se alcanzó el máximo de 30 segundos de extracción.',
  exchange_timeout: 'Se agotó el tiempo de comunicación con el extractor.',
  limit_exceeded: 'El documento excede los recursos de procesamiento.',
  infrastructure: 'El extractor o el almacenamiento no están disponibles.',
  invalid_output:
    'La salida del extractor no es válida; no se publicó como resultado.',
  engine_failed: 'Falló la extracción del documento.',
  abandoned: 'El intento interrumpido venció y se recuperó sin repetirlo.',
};

export function ProcessingPanel({
  documentId,
  access,
  review = false,
}: {
  documentId: string;
  access: Access;
  review?: boolean;
}) {
  const [search] = useSearchParams();
  const draftId = review ? (search.get('borrador') ?? undefined) : undefined;
  const [state, setState] = useState<Processing | null>(null);
  const [edit, setEdit] = useState<Review | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [reload, setReload] = useState(0);
  const [reviewed, setReviewed] = useState(false);
  const [pending, setPending] = useState(false);
  const scope = useRef({ mounted: false, pending: false, generation: 0 });
  const retrySession = useRef(access.retry);
  const summary = useRef<HTMLParagraphElement>(null);
  const dirty =
    !!edit &&
    !!state?.draft &&
    JSON.stringify(edit) !== JSON.stringify(state.draft.data);
  useLayoutEffect(() => {
    retrySession.current = access.retry;
  });
  const withdrawPrivateData = useCallback(() => {
    setState(null);
    setEdit(null);
    setNotice('');
    setError('');
    retrySession.current();
  }, []);
  useLayoutEffect(() => {
    const s = scope.current;
    s.mounted = true;
    const generation = ++s.generation;
    async function load() {
      try {
        const value = await readProcessing(documentId, draftId);
        if (!s.mounted || s.generation !== generation) return;
        setState(value);
        setEdit(value.draft?.data ?? null);
        setUncertain(false);
      } catch (e) {
        if (!s.mounted || s.generation !== generation) return;
        if (e instanceof AccessError && e.code === 'session_required') {
          withdrawPrivateData();
          return;
        }
        setError(failure(e));
      }
    }
    void load();
    return () => {
      s.mounted = false;
      ++s.generation;
    };
  }, [documentId, draftId, reload, withdrawPrivateData]);
  useLayoutEffect(() => {
    if (
      state?.attempt?.state !== 'running' ||
      pending ||
      uncertain ||
      access.busy
    )
      return;
    // Se rearma después de cada lectura resuelta, incluso si procede de una
    // escritura perdida. Esperar su respuesta evita consultas solapadas.
    const timer = setTimeout(() => setReload((value) => value + 1), 2000);
    return () => clearTimeout(timer);
  }, [state, pending, uncertain, access.busy]);
  useLayoutEffect(() => {
    if (error || notice) summary.current?.focus();
  }, [error, notice]);
  useLayoutEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const click = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest('a[href]')
          : null;
      if (
        link &&
        !window.confirm(
          'Tienes cambios sin guardar. ¿Quieres salir y descartarlos?',
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const releaseNavigation = guardUnsavedReview(() =>
      window.confirm(
        'Tienes cambios sin guardar. ¿Quieres salir y descartarlos?',
      ),
    );
    window.addEventListener('beforeunload', unload);
    window.document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', unload);
      window.document.removeEventListener('click', click, true);
      releaseNavigation();
    };
  }, [dirty]);
  async function command(action: 'start' | 'save' | 'discard' | 'confirm') {
    const s = scope.current;
    if (
      action === 'start' &&
      dirty &&
      !window.confirm(
        'Se descartarán los cambios locales sin guardar. ¿Continuar?',
      )
    )
      return;
    if (!state || s.pending || access.busy || uncertain) return;
    if (
      action === 'start' &&
      state.draft?.state === 'pending' &&
      !window.confirm(
        'Reemplazar el borrador no trasladará sus correcciones al resultado nuevo. Se conservará si el nuevo intento falla o no produce datos revisables. ¿Continuar?',
      )
    )
      return;
    if (
      action === 'discard' &&
      !window.confirm(
        '¿Descartar este borrador? Se conservarán el intento y el original.',
      )
    )
      return;
    if (action === 'confirm' && !reviewed) return;
    const generation = ++s.generation;
    const valid = () => s.mounted && s.generation === generation;
    const body =
      action === 'start'
        ? {
            version: state.version,
            operation_id: crypto.randomUUID(),
            replace_draft: state.draft?.state === 'pending',
          }
        : {
            version: state.version,
            operation_id: crypto.randomUUID(),
            draft_id: state.draft?.id,
            draft_version: state.draft?.version,
            attempt_id: state.draft?.attempt_id,
            ...(action === 'discard' ? {} : { data: edit }),
          };
    s.pending = true;
    setPending(true);
    setError('');
    setNotice('');
    try {
      const result = await access.privateWrite((csrf) =>
        processingCommand(documentId, action, body, csrf),
      );
      if (!valid() || !result.current) return;
      // La consulta posterior recupera el estado persistido sin repetir la escritura.
      const value = await readProcessing(documentId, draftId);
      if (!valid()) return;
      setState(value);
      setEdit(value.draft?.data ?? null);
      setReviewed(false);
      setNotice(
        action === 'save'
          ? 'Correcciones guardadas.'
          : action === 'confirm'
            ? 'Datos confirmados.'
            : action === 'discard'
              ? 'Borrador descartado.'
              : 'Intento finalizado. Consulta su resultado.',
      );
    } catch (e) {
      if (!valid()) return;
      if (e instanceof AccessError && e.code === 'session_required') {
        withdrawPrivateData();
        return;
      }
      const known =
        e instanceof AccessError &&
        ![
          'connection_error',
          'invalid_response',
          'unexpected_error',
          'unavailable',
        ].includes(e.code);
      if (known && e.code !== 'version_conflict') {
        setError(
          failure(e) +
            (Object.values(e.errors).length
              ? ' ' + Object.values(e.errors).flat().join(' ')
              : ''),
        );
      } else {
        setUncertain(true);
        setNotice(
          'El resultado de la escritura es incierto o cambió en otra vista. Consultando lo persistido; no se repetirá el envío.',
        );
        try {
          const value = await readProcessing(documentId, draftId);
          if (!valid()) return;
          setState(value);
          setEdit(value.draft?.data ?? null);
          setUncertain(false);
          setReviewed(false);
          setNotice(
            'Estado persistido recuperado. Revisa los datos antes de continuar.',
          );
        } catch (recovery) {
          if (!valid()) return;
          if (
            recovery instanceof AccessError &&
            recovery.code === 'session_required'
          ) {
            withdrawPrivateData();
            return;
          }
          setError(failure(recovery));
        }
      }
    } finally {
      s.pending = false;
      if (valid()) setPending(false);
    }
  }
  const busy = access.busy || pending || uncertain;
  const running = state?.attempt?.state === 'running';
  const confirmed =
    state?.draft?.id === state?.confirmed?.draft_id ? state?.confirmed : null;
  const canEdit =
    review &&
    state?.draft?.state === 'pending' &&
    state.draft.current &&
    !confirmed &&
    !running;
  function updateRow(index: number, patch: Partial<ReviewRow>) {
    if (!edit) return;
    setReviewed(false);
    setEdit({
      ...edit,
      rows: edit.rows.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    });
  }
  return (
    <section
      className={`processing${review ? ' processing-review' : ''}${review && !canEdit ? ' processing-readonly' : ''}`}
      aria-label={
        review ? 'Revisión de laboratorio' : 'Extracción de laboratorio'
      }
    >
      <div className="processing-heading">
        <div>
          <p className="documents-eyebrow">DEL ORIGINAL A TUS DATOS</p>
          <h2>
            {confirmed
              ? 'Datos de laboratorio confirmados'
              : review && state?.draft
                ? canEdit
                  ? 'Revisa los resultados'
                  : 'Consulta del borrador'
                : 'Extracción de laboratorio'}
          </h2>
        </div>
        <span className="documents-private">
          {confirmed
            ? 'Confirmado'
            : state?.draft?.state === 'discarded'
              ? 'Descartado'
              : state?.draft && !state.draft.current
                ? 'Antecedente'
                : state?.draft?.state === 'pending'
                  ? 'Pendiente de revisión'
                  : 'Original conservado'}
        </span>
      </div>
      <p className="documents-help processing-intro">
        {confirmed
          ? 'Tu revisión está guardada. Puedes consultar los resultados y sus datos de origen.'
          : canEdit
            ? 'Contrasta los datos con el original. Puedes corregirlos, guardar el borrador y confirmar cuando termines.'
            : review && state?.draft
              ? 'Consulta el borrador conservado y sus datos de origen. Esta vista es de solo consulta.'
              : review
                ? 'Consulta el estado de la extracción. Los resultados revisables aparecerán aquí cuando estén disponibles.'
                : 'Extrae tablas de laboratorio en español y revisa sus datos antes de confirmarlos.'}
      </p>
      {(error || notice) && (
        <p
          ref={summary}
          tabIndex={-1}
          role={error ? 'alert' : 'status'}
          className={error ? 'documents-error' : 'documents-success'}
        >
          {error || notice}
        </p>
      )}
      {!state && !error && <p role="status">Consultando extracción…</p>}
      {(error || uncertain) && (
        <button
          disabled={pending}
          onClick={() => {
            if (
              dirty &&
              !window.confirm(
                'Consultar descartará tus cambios locales sin guardar. ¿Continuar?',
              )
            )
              return;
            setError('');
            setReload(reload + 1);
          }}
        >
          Consultar estado persistido
        </button>
      )}
      {state && (
        <>
          {review && state.history.length > 1 && (
            <details>
              <summary>Borradores conservados</summary>
              <ul>
                {state.history.map((h, i) => (
                  <li key={h.id}>
                    <Link
                      to={`/documentos/${documentId}/revision?borrador=${h.id}`}
                    >
                      Borrador {state.history.length - i} ·{' '}
                      {h.state === 'confirmed'
                        ? 'Confirmado'
                        : h.state === 'discarded'
                          ? 'Descartado'
                          : 'Pendiente'}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to={`/documentos/${documentId}/revision`}>
                Volver al resultado vigente
              </Link>
            </details>
          )}
          {state.draft && !state.draft.current && (
            <p className="documents-help">
              Antecedente conservado, de solo consulta. Las acciones se realizan
              sobre el borrador vigente.
            </p>
          )}
          {state.source_status !== 'available' && (
            <p role="alert" className="documents-error">
              {state.source_status === 'original_integrity'
                ? 'La integridad del original no pudo verificarse.'
                : 'Fuente temporalmente inaccesible.'}{' '}
              Se conservan los datos persistidos. No se puede confirmar ni
              extraer hasta recuperar la fuente.
            </p>
          )}
          {running && (
            <p role="status">
              Extracción en curso. Puede tardar hasta 30 segundos, además del
              intercambio y guardado. No cierres la página si tienes cambios
              locales.
            </p>
          )}
          {pending && (
            <p role="status">
              {review ? 'Guardando operación…' : 'Procesando solicitud…'} Espera
              la consulta del resultado.
            </p>
          )}
          {state.attempt?.state === 'failed' && (
            <p className="documents-error" role="status">
              {errors[state.attempt.error_code] ??
                'El intento no pudo completarse.'}{' '}
              El original y los borradores anteriores se conservan.
            </p>
          )}
          {state.attempt?.content_state &&
            !confirmed &&
            (!review || state.attempt.content_state !== 'readable') && (
              <p className="processing-state">
                {contentStates[state.attempt.content_state] ??
                  'Procesamiento finalizado.'}
              </p>
            )}
          {state.draft?.state === 'discarded' && (
            <p role="status">
              Borrador descartado. Puedes iniciar otro intento manualmente.
            </p>
          )}
          {!state.confirmed && state.draft?.current !== false && (
            <button
              className={
                state.draft?.state === 'pending'
                  ? 'processing-secondary'
                  : 'documents-action'
              }
              disabled={busy || running || state.source_status !== 'available'}
              onClick={() => void command('start')}
            >
              {state.draft?.state === 'pending'
                ? 'Reemplazar borrador'
                : state.attempt
                  ? 'Reintentar extracción'
                  : 'Extraer datos'}
            </button>
          )}
          {!review && state.draft && (
            <Link
              className="processing-review-link"
              aria-disabled={busy}
              onClick={(e) => {
                if (busy) e.preventDefault();
              }}
              to={`/documentos/${documentId}/revision`}
            >
              {confirmed
                ? 'Consultar datos confirmados'
                : 'Abrir revisión de datos'}
            </Link>
          )}
          {review && state.draft && edit && (
            <>
              {confirmed && (
                <p className="documents-success">
                  Confirmado por ti el{' '}
                  {new Date(confirmed.confirmed_at).toLocaleString('es-CL')}. Se
                  conserva sin edición ni reprocesamiento.
                </p>
              )}
              <section
                className="processing-date"
                aria-label="Fecha del laboratorio"
              >
                <div className="processing-section-title">
                  <span className="processing-section-mark" aria-hidden="true">
                    01
                  </span>
                  <h3>Fecha de emisión</h3>
                </div>
                <p>
                  Extraída:{' '}
                  {state.draft.proposal.emission_date.text ??
                    'Sin fecha elegida por el motor'}
                </p>
                {state.draft.proposal.emission_date.locations.length > 0 && (
                  <details className="processing-date-source">
                    <summary>Ver ubicación de la fecha</summary>
                    {state.draft.proposal.emission_date.locations.map(
                      (location, index) => (
                        <p className="processing-source" key={index}>
                          Página {location.page}, región{' '}
                          {location.box
                            .map((value) => value.toFixed(1))
                            .join(', ')}
                        </p>
                      ),
                    )}
                  </details>
                )}
                {state.draft.proposal.emission_date.candidates.map(
                  (candidate, index) => (
                    <div key={index} className="processing-date-candidate">
                      <p>Candidato: {candidate.text}</p>
                      <details className="processing-date-source">
                        <summary>Ver ubicación del candidato</summary>
                        {candidate.locations.map((location, position) => (
                          <p className="processing-source" key={position}>
                            Página {location.page}, región{' '}
                            {location.box
                              .map((value) => value.toFixed(1))
                              .join(', ')}
                          </p>
                        ))}
                      </details>
                    </div>
                  ),
                )}
                {canEdit && (
                  <fieldset disabled={busy}>
                    <label htmlFor="review-date-mode">
                      Tratamiento de la fecha
                    </label>
                    <select
                      id="review-date-mode"
                      value={edit.emission_date.mode}
                      onChange={(e) => {
                        const mode = e.target
                          .value as Review['emission_date']['mode'];
                        setReviewed(false);
                        setEdit({
                          ...edit,
                          emission_date:
                            mode === 'extracted'
                              ? {
                                  mode: 'extracted',
                                  value:
                                    state.draft!.proposal.emission_date
                                      .normalized,
                                  page: null,
                                  location: '',
                                }
                              : { mode, value: null, page: null, location: '' },
                        });
                      }}
                    >
                      {state.draft.proposal.emission_date.state ===
                        'present' && (
                        <option value="extracted">
                          Conservar fecha extraída
                        </option>
                      )}
                      <option value="absent">Dejar sin fecha</option>
                      {state.draft.proposal.state === 'date_conflict' && (
                        <option value="unresolved">
                          Dejar conflicto sin resolver
                        </option>
                      )}
                      <option value="corrected">
                        Indicar fecha según el original
                      </option>
                    </select>
                    {edit.emission_date.mode === 'corrected' && (
                      <div className="processing-grid">
                        {(['value', 'page', 'location'] as const).map((k) => (
                          <label key={k}>
                            {k === 'value'
                              ? 'Fecha corregida'
                              : k === 'page'
                                ? 'Página de la fecha'
                                : 'Ubicación de la fecha'}
                            <input
                              type={
                                k === 'value'
                                  ? 'date'
                                  : k === 'page'
                                    ? 'number'
                                    : 'text'
                              }
                              min={k === 'page' ? 1 : undefined}
                              max={
                                k === 'page'
                                  ? state.draft!.proposal.page_count
                                  : undefined
                              }
                              maxLength={240}
                              value={edit.emission_date[k] ?? ''}
                              onChange={(e) => {
                                setReviewed(false);
                                setEdit({
                                  ...edit,
                                  emission_date: {
                                    ...edit.emission_date,
                                    [k]:
                                      k === 'page'
                                        ? e.target.value
                                          ? Number(e.target.value)
                                          : null
                                        : k === 'location'
                                          ? e.target.value
                                          : e.target.value || null,
                                  },
                                });
                              }}
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </fieldset>
                )}
                <p className="documents-help processing-date-value">
                  Fecha revisada:{' '}
                  {edit.emission_date.value ??
                    (edit.emission_date.mode === 'unresolved'
                      ? 'Conflicto sin resolver'
                      : 'Sin fecha')}
                  . No cambia la fecha del documento.
                </p>
                {edit.emission_date.mode === 'corrected' && (
                  <p className="processing-source">
                    Fecha indicada por ti · Página{' '}
                    {edit.emission_date.page ?? 'sin indicar'} ·{' '}
                    {edit.emission_date.location || 'Ubicación pendiente'}
                  </p>
                )}
              </section>
              <div className="processing-results-heading">
                <div className="processing-section-title">
                  <span className="processing-section-mark" aria-hidden="true">
                    02
                  </span>
                  <h3>Resultados</h3>
                </div>
                <span className="processing-count">
                  {edit.rows.filter((r) => r.included).length} filas incluidas
                </span>
              </div>
              <p className="documents-help">
                {confirmed
                  ? 'Resultados guardados con tu revisión. Puedes consultar los valores extraídos en cada fila.'
                  : canEdit
                    ? 'Revisa los valores de cada fila. Las correcciones y los datos añadidos se identificarán como tuyos.'
                    : 'Valores del borrador conservado. Puedes contrastarlos con los datos del original.'}
              </p>
              {edit.rows.map((row, index) => {
                const source = state.draft!.proposal.rows.find(
                  (r) => r.id === row.source_id,
                );
                return (
                  <fieldset
                    className={`processing-row${!row.included ? ' processing-row-excluded' : ''}`}
                    key={row.id}
                    disabled={!canEdit || busy}
                  >
                    <legend className="sr-only">
                      Fila {index + 1} ·{' '}
                      {row.source_id
                        ? 'Extraída del original'
                        : 'Añadida por el titular'}
                    </legend>
                    <div className="processing-row-heading">
                      <div className="processing-row-identity">
                        <span
                          className="processing-row-number"
                          aria-hidden="true"
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div>
                          <h4>{row.analyte || 'Nueva determinación'}</h4>
                          <p>
                            Página {row.page} ·{' '}
                            {row.source_id
                              ? 'Extraída del original'
                              : 'Añadida por ti'}
                          </p>
                        </div>
                      </div>
                      {canEdit ? (
                        <label className="processing-checkbox processing-include">
                          <input
                            type="checkbox"
                            checked={row.included}
                            onChange={(event) =>
                              updateRow(index, {
                                included: event.target.checked,
                              })
                            }
                          />
                          Incluir
                          <span className="sr-only"> fila {index + 1}</span>
                        </label>
                      ) : (
                        <span className="processing-inclusion">
                          {row.included ? 'Incluida' : 'Excluida'}
                        </span>
                      )}
                    </div>
                    {!row.source_id && canEdit && (
                      <div className="processing-grid">
                        <label>
                          Página de la fila {index + 1}
                          <input
                            type="number"
                            min={1}
                            max={state.draft!.proposal.page_count}
                            value={row.page}
                            onChange={(e) =>
                              updateRow(index, { page: Number(e.target.value) })
                            }
                          />
                        </label>
                        <label>
                          Ubicación de la fila {index + 1}
                          <input
                            maxLength={240}
                            value={row.location}
                            onChange={(e) =>
                              updateRow(index, { location: e.target.value })
                            }
                          />
                        </label>
                      </div>
                    )}
                    {!row.source_id && !canEdit && (
                      <p className="processing-manual-location">
                        Ubicación declarada: {row.location}
                      </p>
                    )}
                    <div className="processing-grid processing-row-grid">
                      {Object.entries(labels).map(([key, label]) => {
                        const k = key as keyof typeof labels;
                        const extracted = source?.fields[k].text ?? null;
                        const changed = !source || row[k] !== extracted;
                        return (
                          <div key={k}>
                            {canEdit ? (
                              <>
                                <label htmlFor={`row-${index}-${k}`}>
                                  {label}
                                  <span className="sr-only">
                                    {' '}
                                    · fila {index + 1}
                                  </span>
                                </label>
                                <input
                                  id={`row-${index}-${k}`}
                                  maxLength={1000}
                                  value={row[k] ?? ''}
                                  placeholder="Ausente"
                                  disabled={!canEdit || busy || row[k] === null}
                                  onChange={(e) =>
                                    updateRow(index, { [k]: e.target.value })
                                  }
                                />
                              </>
                            ) : (
                              <>
                                <p
                                  id={`row-${index}-${k}-label`}
                                  className="processing-field-label"
                                >
                                  {label}
                                  <span className="sr-only">
                                    {' '}
                                    · fila {index + 1}
                                  </span>
                                </p>
                                <p
                                  className="processing-value"
                                  aria-labelledby={`row-${index}-${k}-label`}
                                >
                                  {row[k] ?? 'Ausente'}
                                </p>
                              </>
                            )}
                            {canEdit && (k === 'unit' || k === 'reference') && (
                              <label className="processing-checkbox">
                                <input
                                  type="checkbox"
                                  aria-label={`Ausente · ${label.toLowerCase()} · fila ${index + 1}`}
                                  checked={row[k] === null}
                                  onChange={(e) =>
                                    updateRow(index, {
                                      [k]: e.target.checked ? null : '',
                                    })
                                  }
                                />
                                No informado
                              </label>
                            )}
                            {changed && source && (
                              <p className="processing-change">
                                Editado por ti
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {source && (
                      <details className="processing-provenance">
                        <summary>
                          Ver datos del original
                          <span className="processing-source-page">
                            Página {row.page}
                          </span>
                        </summary>
                        <p className="processing-source">
                          Ubicación de la fila: {row.location}
                        </p>
                        <dl className="processing-provenance-grid">
                          {Object.entries(labels).map(([key, label]) => {
                            const k = key as keyof typeof labels;
                            return (
                              <div key={k}>
                                <dt>{label}</dt>
                                <dd>{source.fields[k].text ?? 'Ausente'}</dd>
                                {source.fields[k].locations.map(
                                  (location, index) => (
                                    <p
                                      key={index}
                                      className="processing-source"
                                    >
                                      Página {location.page}, región{' '}
                                      {location.box
                                        .map((value) => value.toFixed(1))
                                        .join(', ')}
                                    </p>
                                  ),
                                )}
                              </div>
                            );
                          })}
                        </dl>
                      </details>
                    )}
                  </fieldset>
                );
              })}
              {canEdit && (
                <>
                  <button
                    className="processing-add-row"
                    disabled={busy}
                    onClick={() => {
                      setReviewed(false);
                      setEdit({
                        ...edit,
                        rows: [
                          ...edit.rows,
                          {
                            id: crypto.randomUUID(),
                            source_id: null,
                            included: true,
                            page: 1,
                            location: '',
                            analyte: '',
                            result: '',
                            unit: null,
                            reference: null,
                          },
                        ],
                      });
                    }}
                  >
                    Añadir fila omitida
                  </button>
                  <p
                    role="status"
                    className={`processing-save-status${dirty ? ' processing-unsaved' : ''}`}
                  >
                    {dirty
                      ? 'Tienes cambios locales sin guardar.'
                      : 'Se muestra el último borrador guardado.'}
                  </p>
                  <div className="processing-actions">
                    <button
                      className="documents-action"
                      disabled={busy || !dirty}
                      onClick={() => void command('save')}
                    >
                      Guardar correcciones
                    </button>
                    <button
                      className="processing-discard"
                      disabled={busy}
                      onClick={() => void command('discard')}
                    >
                      Descartar borrador
                    </button>
                  </div>
                  <div className="processing-confirm">
                    <p className="documents-eyebrow">AL TERMINAR TU REVISIÓN</p>
                    <h3>Confirmar el conjunto revisado</h3>
                    <p>
                      Se guardarán las filas incluidas y la fecha mostradas
                      arriba. Confirmar expresa tu revisión; no certifica
                      exhaustividad ni validez clínica. El resultado quedará sin
                      edición ni reprocesamiento en esta versión.
                    </p>
                    <label className="processing-checkbox">
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={reviewed}
                        onChange={(e) => setReviewed(e.target.checked)}
                      />
                      He contrastado los datos con el original y revisado el
                      conjunto a guardar.
                    </label>
                    <button
                      className="documents-action"
                      disabled={
                        busy ||
                        !reviewed ||
                        !edit.rows.some((r) => r.included) ||
                        state.source_status !== 'available'
                      }
                      onClick={() => void command('confirm')}
                    >
                      Confirmar datos
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
