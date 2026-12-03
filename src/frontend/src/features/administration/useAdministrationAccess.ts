import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError } from '@/shared/http';

export type Access = ReturnType<typeof useAccess>;

const accessErrors = new Set([
  'session_required',
  'administration_required',
  'account_changed',
]);

export function useAdministrationAccess(access: Access) {
  const contextRef = useRef<AbortController | null>(null);
  const accessRef = useRef(access);
  const [invalidated, setInvalidated] = useState(false);
  const { busy, retry } = access;

  useLayoutEffect(() => {
    accessRef.current = access;
  }, [access]);

  useLayoutEffect(() => {
    const context = new AbortController();
    contextRef.current = context;
    return () => context.abort();
  }, []);

  useEffect(() => {
    if (invalidated && !busy) retry();
  }, [invalidated, busy, retry]);

  const run = useCallback(
    async <T>(
      work: (current: Access, signal: AbortSignal) => Promise<T>,
      signal?: AbortSignal,
    ): Promise<T | undefined> => {
      const context = contextRef.current;
      if (!context || context.signal.aborted || signal?.aborted)
        return undefined;
      const combined = signal
        ? AbortSignal.any([context.signal, signal])
        : context.signal;
      try {
        const result = await work(accessRef.current, combined);
        return combined.aborted ? undefined : result;
      } catch (error) {
        if (combined.aborted) return undefined;
        if (error instanceof AccessError && accessErrors.has(error.code)) {
          context.abort();
          setInvalidated(true);
          return undefined;
        }
        throw error;
      }
    },
    [],
  );

  return { run, invalidated };
}

type Result<T> =
  | { kind: 'loading' }
  | { kind: 'ready'; data: T }
  | { kind: 'error'; error: unknown };
type Load<T> = (signal: AbortSignal) => Promise<T | undefined>;

export function useAdministrationRead<T>(
  load: Load<T>,
  active = true,
  revision = 0,
): Result<T> {
  const [snapshot, setSnapshot] = useState<{
    load: Load<T>;
    revision: number;
    result: Result<T>;
  } | null>(null);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted && data !== undefined)
          setSnapshot({ load, revision, result: { kind: 'ready', data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setSnapshot({ load, revision, result: { kind: 'error', error } });
      },
    );
    return () => controller.abort();
  }, [active, load, revision]);

  return active && snapshot?.load === load && snapshot.revision === revision
    ? snapshot.result
    : { kind: 'loading' };
}
