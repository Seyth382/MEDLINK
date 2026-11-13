import { useLocation, useNavigate } from 'react-router';
import { useLayoutEffect, useRef, useState } from 'react';
import type { useAccess } from '@/features/auth/useAccess';
import { readReceivedDetail, type Received } from '@/features/sharing/api';
import { AccessError, object } from '@/shared/http';
import { guardUnsavedReview } from '@/shared/unsavedNavigation';
import {
  readReport,
  readReports,
  recoverReportOperation,
  writeReport,
  type Action,
  type Content,
  type Group,
  type ReportDetail,
  type ReportPage,
} from './api';

export function useReports(
  access: ReturnType<typeof useAccess>,
  group: Group,
  reportId: string | null,
  creating: boolean,
  page: number | null,
  accessId: string | null,
  correctionId: string | null,
  documentId: string | null,
) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState: unknown = location.state;
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [list, setList] = useState<ReportPage | null>(null);
  const [source, setSource] = useState<Received | null>(null);
  const [form, setForm] = useState<Content>({
    title: '',
    content: '',
    report_date: null,
  });
  const [saved, setSaved] = useState<Content>(form);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [invalidPage, setInvalidPage] = useState(false);
  const [notice, setNotice] = useState(() =>
    object(routeState) && typeof routeState.reportNotice === 'string'
      ? routeState.reportNotice
      : '',
  );
  const [blocked, setBlocked] = useState(false);
  const [reload, setReload] = useState(0);
  const scope = useRef({ mounted: false, epoch: 0, pending: false });
  const attempt = useRef<{
    id: string;
    reportId: string | null;
    action: Action;
    accessId: string | null;
    version: number;
  } | null>(null);
  const latest = useRef(access);
  useLayoutEffect(() => {
    latest.current = access;
  });
  useLayoutEffect(() => {
    scope.current.mounted = true;
    const invalidate = () => {
      scope.current.mounted = false;
      scope.current.epoch++;
    };
    window.addEventListener('pagehide', invalidate);
    return () => {
      invalidate();
      window.removeEventListener('pagehide', invalidate);
    };
  }, []);
  const editable =
    group === 'own' && (report ? report.state === 'draft' : creating);
  const dirty = editable && JSON.stringify(form) !== JSON.stringify(saved);
  useLayoutEffect(() => {
    if (!dirty) return;
    const confirm = () =>
      window.confirm(
        'Tienes cambios sin guardar. ¿Quieres salir y descartarlos?',
      );
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const click = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href]') &&
        !confirm()
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const release = guardUnsavedReview(confirm);
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', click, true);
    return () => {
      release();
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);
  function failure(error: unknown) {
    if (error instanceof AccessError && error.code === 'session_required')
      latest.current.retry();
    return error instanceof AccessError && Object.keys(error.errors).length
      ? Object.values(error.errors).flat().join(' ')
      : error instanceof Error
        ? error.message
        : 'No se pudo completar la operación.';
  }
  function apply(value: ReportDetail) {
    setReport(value);
    const content = {
      title: value.title,
      content: value.content,
      report_date: value.report_date,
    };
    setForm(content);
    setSaved(content);
  }
  useLayoutEffect(() => {
    let current = true;
    const epoch = scope.current.epoch;
    const valid = () =>
      current && scope.current.mounted && scope.current.epoch === epoch;
    async function load() {
      try {
        if (reportId) {
          const value = await readReport(group, reportId);
          if (valid()) apply(value);
        } else if (creating) {
          if (!accessId && !correctionId)
            throw new Error(
              'Selecciona un documento recibido con permiso de aporte para empezar.',
            );
          const previous = correctionId
            ? await readReport('own', correctionId)
            : null;
          if (previous?.state === 'draft')
            throw new Error('Una corrección requiere un informe enviado.');
          const received = await readReceivedDetail(
            accessId ?? previous!.access_id,
          );
          if (!received.contribution_enabled)
            throw new Error(
              'El aporte no está disponible para este documento.',
            );
          if (valid()) {
            setSource(received);
            if (previous) {
              const content = {
                title: previous.title,
                content: previous.content,
                report_date: previous.report_date,
              };
              setForm(content);
              setSaved(content);
            }
          }
        } else if (page !== null) {
          const result = await readReports(
            group,
            page,
            documentId ?? undefined,
          );
          if (valid()) setList(result);
        }
      } catch (error) {
        if (valid()) {
          setError(failure(error));
          setInvalidPage(
            error instanceof AccessError && error.code === 'invalid_page',
          );
        }
      } finally {
        if (valid()) setLoading(false);
      }
    }
    void load();
    return () => {
      current = false;
    };
    // Las claves de ruta/sesión delimitan el controlador; reintentar relee lo guardado.
  }, [
    group,
    reportId,
    creating,
    page,
    accessId,
    correctionId,
    documentId,
    reload,
  ]);
  async function run(work: (valid: () => boolean) => Promise<void>) {
    if (access.busy || scope.current.pending) return;
    scope.current.pending = true;
    const epoch = scope.current.epoch;
    const valid = () => scope.current.mounted && scope.current.epoch === epoch;
    setWorking(true);
    setError('');
    setNotice('');
    try {
      await work(valid);
    } catch (error) {
      if (valid()) setError(failure(error));
    } finally {
      scope.current.pending = false;
      if (valid()) setWorking(false);
    }
  }
  function command(action: Action) {
    if (blocked || loading || working || access.busy) return;
    const operation_id = crypto.randomUUID();
    const id = report?.id ?? null;
    const version = report?.version ?? 0;
    const body =
      action === 'save' || action === 'submit'
        ? { ...form, version, operation_id }
        : { version, operation_id };
    const creation = {
      ...form,
      version,
      operation_id,
      access_id: source?.id ?? '',
      correction_of: correctionId,
      action: action === 'submit' ? ('submit' as const) : ('save' as const),
    };
    attempt.current = {
      id: operation_id,
      reportId: id,
      action,
      accessId: source?.id ?? report?.access_id ?? null,
      version,
    };
    void run(async (valid) => {
      try {
        const response = await access.privateWrite((csrf) =>
          writeReport(group, id, action, id ? body : creation, csrf),
        );
        if (!valid() || !response.current) return;
        apply(response.value.report);
        attempt.current = null;
        const message =
          action === 'save'
            ? 'Borrador guardado.'
            : action === 'submit'
              ? 'Informe enviado. Pendiente de decisión del titular.'
              : action === 'accept'
                ? 'Informe aceptado e incorporado al historial.'
                : action === 'reject'
                  ? 'Informe rechazado.'
                  : 'Informe retirado.';
        setNotice(message);
        if (!id)
          void navigate(`/informes/propios/${response.value.report.id}`, {
            replace: true,
            state: { reportNotice: message },
          });
      } catch (error) {
        if (valid()) {
          const definite =
            error instanceof AccessError &&
            ['validation_error', 'csrf_failed', 'busy'].includes(error.code);
          if (definite) attempt.current = null;
          else setBlocked(true);
        }
        throw error;
      }
    });
  }
  function recover() {
    void run(async (valid) => {
      const pending = attempt.current;
      if (!pending) return;
      let found = false;
      let recoveredId: string | null = null;
      try {
        const result = await recoverReportOperation(pending.id);
        if (
          result.action !==
            (pending.reportId ? pending.action : `create_${pending.action}`) ||
          result.expected_version !== pending.version ||
          (pending.reportId && result.report.id !== pending.reportId) ||
          result.report.access_id !== pending.accessId
        )
          throw new AccessError(
            'La recuperación no corresponde al informe.',
            'invalid_response',
          );
        if (valid()) apply(result.report);
        recoveredId = result.report.id;
        found = true;
      } catch (error) {
        if (!(error instanceof AccessError && error.code === 'not_found'))
          throw error;
        if (pending.reportId) {
          const value = await readReport(group, pending.reportId);
          if (valid()) apply(value);
        }
      }
      if (!valid()) return;
      attempt.current = null;
      setBlocked(false);
      const message = found
        ? 'Operación registrada. Estado actual recuperado; revisa antes de otro cambio.'
        : 'No se encontró confirmación. Se consultó el estado actual; revisa antes de confirmar una operación nueva.';
      setNotice(message);
      if (!pending.reportId && recoveredId)
        void navigate(`/informes/propios/${recoveredId}`, {
          replace: true,
          state: { reportNotice: message },
        });
    });
  }
  return {
    report,
    list,
    source,
    form,
    setForm,
    loading,
    working,
    error,
    invalidPage,
    notice,
    blocked,
    editable,
    dirty,
    command,
    recover,
    retry: () => {
      setLoading(true);
      setError('');
      setReload((n) => n + 1);
    },
  };
}
