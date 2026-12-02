import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { HistoryAccess } from '@/features/history/useTreatments';
import { AccessError } from '@/shared/http';
import {
  recoverCalendar,
  renewCalendarCsrf,
  submitCalendar,
  type CalendarCommand,
  type CalendarReceipt,
} from './api';

export function usePendingCalendar(session: HistoryAccess['session']) {
  const [pending, setPending] = useState<CalendarCommand | null>(null);
  const owner = session.kind === 'account' ? session.account.id : null;
  if (
    pending &&
    (session.kind === 'guest' || (owner !== null && pending.owner !== owner))
  ) {
    setPending(null);
  }
  return {
    command: pending?.owner === owner ? pending : null,
    begin(command: CalendarCommand) {
      if (command.owner === owner) setPending(command);
    },
    finish(command: CalendarCommand) {
      setPending((current) => (current === command ? null : current));
    },
  };
}

export type PendingCalendar = ReturnType<typeof usePendingCalendar>;

function calendarSessionError(error: unknown) {
  return (
    error instanceof AccessError &&
    (error.code === 'account_changed' || error.code === 'session_required')
  );
}

type Resource<T> =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: T };

export function useCalendarRead<T>(
  key: string,
  revision: number,
  load: (key: string, signal: AbortSignal) => Promise<T>,
  recheckSession: () => void,
) {
  const [state, setState] = useState<{
    key: string;
    revision: number;
    load: typeof load;
    result: Resource<T>;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const abort = () => controller.abort();
    window.addEventListener('pagehide', abort);
    function finish(result: Resource<T>) {
      if (!signal.aborted) setState({ key, revision, load, result });
    }
    void load(key, signal).then(
      (data) => finish({ kind: 'ready', data }),
      (error: unknown) => {
        if (signal.aborted) return;
        if (calendarSessionError(error)) recheckSession();
        else finish({ kind: 'error' });
      },
    );
    return () => {
      abort();
      window.removeEventListener('pagehide', abort);
    };
  }, [key, revision, load, recheckSession]);

  return state?.key === key &&
    state.revision === revision &&
    state.load === load
    ? state.result
    : { kind: 'loading' as const };
}

type Progress = 'idle' | 'saving' | 'checking' | 'missing' | 'uncertain';
const transient = new Set([
  'connection_error',
  'invalid_response',
  'unexpected_error',
  'unavailable',
]);

export function useCalendarCommand(
  access: HistoryAccess,
  pending: PendingCalendar,
  recheckSession: () => void,
  onSaved: (command: CalendarCommand, receipt: CalendarReceipt) => void,
) {
  const [progress, setProgress] = useState<Progress>('idle');
  const [issue, setIssue] = useState<AccessError | null>(null);
  const lifetime = useRef<AbortSignal | null>(null);
  const working = useRef(false);

  function finish(command: CalendarCommand, receipt: CalendarReceipt) {
    pending.finish(command);
    setProgress('idle');
    onSaved(command, receipt);
  }

  async function check(command: CalendarCommand, signal: AbortSignal) {
    setProgress('checking');
    try {
      const receipt = await recoverCalendar(command, signal);
      if (!signal.aborted) finish(command, receipt);
    } catch (error) {
      if (signal.aborted) return;
      const missing =
        error instanceof AccessError && error.code === 'not_found';
      setProgress(missing ? 'missing' : 'uncertain');
      if (calendarSessionError(error)) recheckSession();
    }
  }

  async function recover(command = pending.command) {
    const signal = lifetime.current;
    if (!command || !signal || signal.aborted || access.busy || working.current)
      return;
    working.current = true;
    try {
      await check(command, signal);
    } finally {
      working.current = false;
    }
  }

  const recoverPending = useEffectEvent(() => {
    if (progress === 'idle') void recover();
  });
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller.signal;
    const abort = () => controller.abort();
    window.addEventListener('pagehide', abort);
    return () => {
      abort();
      window.removeEventListener('pagehide', abort);
    };
  }, []);

  useEffect(() => {
    if (access.busy || !pending.command) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) recoverPending();
    });
    return () => {
      cancelled = true;
    };
  }, [access.busy, pending.command]);

  async function submit(command: CalendarCommand) {
    const signal = lifetime.current;
    if (!signal || signal.aborted || access.busy || working.current) return;
    working.current = true;
    const resend = pending.command === command;
    pending.begin(command);
    setIssue(null);
    setProgress('saving');
    try {
      const result = await access.privateWrite(
        (csrf) => submitCalendar(command, csrf, signal),
        () => renewCalendarCsrf(signal),
      );
      if (result.current && !signal.aborted) finish(command, result.value);
    } catch (error) {
      if (signal.aborted) return;
      if (calendarSessionError(error)) {
        recheckSession();
      } else if (
        resend ||
        !(error instanceof AccessError) ||
        transient.has(error.code)
      ) {
        // Un rechazo del reenvío no confirma el resultado del primer intento.
        await check(command, signal);
      } else {
        pending.finish(command);
        setProgress('idle');
        setIssue(error);
      }
    } finally {
      working.current = false;
    }
  }

  return {
    issue,
    clearIssue: () => setIssue(null),
    progress,
    locked: access.busy || !!pending.command || progress !== 'idle',
    recover,
    submit,
  };
}
