import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError, type FieldErrors } from '@/shared/http';
import { PAGE_SIZE, type TreatmentPage } from './treatmentsApi';

export type HistoryAccess = ReturnType<typeof useAccess>;
type Load<T> = (page: number, signal: AbortSignal) => Promise<T>;

export function pageUrl(path: string, page: number) {
  return page > 1 ? `${path}?pagina=${page}` : path;
}

export function collectionPage(search: string) {
  const pages = new URLSearchParams(search).getAll('pagina');
  if (!pages.length) return 1;
  const number = Number(pages[0]);
  return pages.length === 1 &&
    /^[0-9]+$/.test(pages[0]) &&
    Number.isSafeInteger(number) &&
    number >= 1
    ? number
    : null;
}

function hasCode(error: unknown, code: string) {
  return error instanceof AccessError && error.code === code;
}

export function useTreatmentCollection<T extends TreatmentPage<unknown>>(
  load: Load<T>,
  page: number | null,
  access: HistoryAccess,
  recoverUrl?: string,
  recoveryState?: () => Record<string, unknown> | undefined,
) {
  const [state, setState] = useState<{
    loading: boolean;
    data?: T;
    error?: unknown;
  }>({ loading: true });
  const [request, setRequest] = useState({ revision: 0, afterWrite: false });
  const sessionRetry = useRef(access.retry);
  const navigate = useNavigate();
  const location = useLocation();
  const arrivingAfterRecovery = location.state?.historyPageRecovery === true;
  const validPage = useRef<number | null>(null);

  useLayoutEffect(() => {
    sessionRetry.current = access.retry;
  });

  useLayoutEffect(() => {
    if (page === null) return;
    const currentPage = page;
    const controller = new AbortController();
    const { signal } = controller;

    async function read() {
      try {
        const data = await load(currentPage, signal);
        if (!signal.aborted) {
          validPage.current = currentPage;
          setState({ loading: false, data });
        }
      } catch (error) {
        if (signal.aborted) return;
        let failure = error;
        const continuation = recoveryState?.();
        const unresolvedArrival =
          arrivingAfterRecovery &&
          validPage.current !== currentPage &&
          (!recoveryState || !!continuation);
        if (
          currentPage > 1 &&
          recoverUrl &&
          hasCode(error, 'invalid_page') &&
          (request.afterWrite || unresolvedArrival || continuation)
        ) {
          try {
            const first = await load(1, signal);
            if (signal.aborted) return;
            const last = unresolvedArrival
              ? 1
              : Math.max(1, Math.ceil(first.count / PAGE_SIZE));
            void navigate(pageUrl(recoverUrl, last), {
              replace: true,
              state: { ...continuation, historyPageRecovery: last > 1 },
            });
            return;
          } catch (recoveryError) {
            if (signal.aborted) return;
            failure = recoveryError;
          }
        }
        if (hasCode(failure, 'session_required')) sessionRetry.current();
        setState((previous) => ({
          loading: false,
          data: previous.data,
          error: failure,
        }));
      }
    }

    const hide = () => controller.abort();
    window.addEventListener('pagehide', hide);
    void read();
    return () => {
      controller.abort();
      window.removeEventListener('pagehide', hide);
    };
  }, [
    load,
    page,
    request,
    recoverUrl,
    navigate,
    arrivingAfterRecovery,
    recoveryState,
  ]);

  function refresh(afterWrite = false, update?: (data: T) => T) {
    setState((previous) => ({
      loading: true,
      data: previous.data && update ? update(previous.data) : previous.data,
    }));
    setRequest((previous) => ({ revision: previous.revision + 1, afterWrite }));
  }

  return {
    ...state,
    invalidPage: page === null || hasCode(state.error, 'invalid_page'),
    refresh,
  };
}

type Change<T> = {
  write: (csrf: string, signal: AbortSignal) => Promise<T>;
  renewCsrf?: (signal: AbortSignal) => Promise<string>;
  read: (signal: AbortSignal) => Promise<T>;
  matches: (state: T) => boolean;
  saved: (state: T) => void;
  reloaded?: (state?: T) => void;
  different?: (state: T) => string;
  absentMessage?: string;
  retryMessage?: string;
  terminalError?: (error: AccessError) => string | undefined;
};

export function useTreatmentMutation(access: HistoryAccess) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    error: boolean;
    fields?: FieldErrors;
  } | null>(null);
  const [needsRecovery, setNeedsRecovery] = useState(false);
  const recovery = useRef<(() => Promise<void>) | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const currentAccess = useRef(access);

  useLayoutEffect(() => {
    currentAccess.current = access;
  });
  useLayoutEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    const hide = () => controller.abort();
    window.addEventListener('pagehide', hide);
    return () => {
      controller.abort();
      window.removeEventListener('pagehide', hide);
    };
  }, []);

  async function run(work: (signal: AbortSignal) => Promise<void>) {
    const signal = lifetime.current?.signal;
    if (!signal || signal.aborted || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    try {
      await work(signal);
    } finally {
      inFlight.current = false;
      if (!signal.aborted) setPending(false);
    }
  }

  function start<T>(change: Change<T>) {
    if (recovery.current) return;
    return run(async (signal) => {
      setMessage(null);

      function reportTerminal(error: unknown) {
        if (!(error instanceof AccessError)) return false;
        const text = change.terminalError?.(error);
        if (!text) return false;
        recovery.current = null;
        setNeedsRecovery(false);
        setMessage({ text, error: true });
        return true;
      }

      function accept(value: T, savedMessage: string) {
        if (change.matches(value)) {
          change.saved(value);
          setMessage({ text: savedMessage, error: false });
        } else {
          change.reloaded?.(value);
          setMessage({
            text:
              change.different?.(value) ??
              'Se comprobó el estado actual. Revisa el cambio antes de volver a guardar.',
            error: true,
          });
        }
      }

      async function recover(activeSignal: AbortSignal) {
        try {
          const value = await change.read(activeSignal);
          if (activeSignal.aborted) return;
          recovery.current = null;
          setNeedsRecovery(false);
          accept(value, 'El cambio está guardado.');
        } catch (error) {
          if (activeSignal.aborted) return;
          if (reportTerminal(error)) return;
          if (hasCode(error, 'session_required')) currentAccess.current.retry();
          if (hasCode(error, 'not_found')) {
            recovery.current = null;
            setNeedsRecovery(false);
            change.reloaded?.();
            setMessage({
              text: change.absentMessage ?? 'El recurso ya no está disponible.',
              error: true,
            });
          } else {
            setMessage({
              text:
                change.retryMessage ??
                'No se pudo comprobar el cambio. Consulta el estado antes de volver a guardar.',
              error: true,
            });
          }
        }
      }

      try {
        const renewCsrf = change.renewCsrf;
        const { current, value } = await currentAccess.current.privateWrite(
          (csrf) => change.write(csrf, signal),
          renewCsrf ? () => renewCsrf(signal) : undefined,
        );
        if (!current || signal.aborted) return;
        accept(value, 'Cambio guardado.');
      } catch (error) {
        if (signal.aborted) return;
        if (reportTerminal(error)) return;
        if (
          !(error instanceof AccessError) ||
          [
            'version_conflict',
            'connection_error',
            'invalid_response',
            'unavailable',
            'unexpected_error',
          ].includes(error.code)
        ) {
          recovery.current = () => run(recover);
          setNeedsRecovery(true);
          await recover(signal);
        } else {
          setMessage({
            text: Object.values(error.errors).flat()[0] ?? error.message,
            error: true,
            fields: error.errors,
          });
        }
      }
    });
  }

  return {
    start,
    message,
    pending,
    needsRecovery,
    retry: () => recovery.current?.(),
    blocked: pending || access.busy || needsRecovery,
  };
}

export type TreatmentMutation = ReturnType<typeof useTreatmentMutation>;
