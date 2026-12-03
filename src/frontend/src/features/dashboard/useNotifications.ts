import { useLayoutEffect, useRef, useState } from 'react';
import { AccessError } from '@/shared/http';
import { readNotifications, type Notifications } from './notificationsApi';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; data: Notifications }
  | { kind: 'error' };

const timeoutMs = 10_000;
const retryMs = 30_000;
const minimumDelayMs = 250;

export function useNotifications(owner: number, revalidateSession: () => void) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const refresh = useRef<() => void>(() => {});
  const revalidate = useRef(revalidateSession);

  useLayoutEffect(() => {
    revalidate.current = revalidateSession;
  }, [revalidateSession]);

  useLayoutEffect(() => {
    let active: AbortController | null = null;
    let next: number | undefined;
    let timeout: number | undefined;
    let stopped = false;

    function load() {
      if (stopped || active || document.visibilityState === 'hidden') return;
      window.clearTimeout(next);
      const controller = new AbortController();
      const startedAt = performance.now();
      active = controller;

      function finish() {
        if (stopped || active !== controller) return false;
        window.clearTimeout(timeout);
        active = null;
        return true;
      }

      function fail(error?: unknown) {
        if (!finish()) return;
        setState({ kind: 'error' });
        if (
          error instanceof AccessError &&
          ['session_required', 'account_changed'].includes(error.code)
        ) {
          revalidate.current();
        } else {
          next = window.setTimeout(load, retryMs);
        }
      }

      timeout = window.setTimeout(() => {
        controller.abort();
        fail();
      }, timeoutMs);
      void readNotifications(owner, controller.signal).then((data) => {
        if (!finish()) return;
        setState({ kind: 'ready', data });
        const delay = data.refreshAfter - (performance.now() - startedAt);
        next = window.setTimeout(load, Math.max(minimumDelayMs, delay));
      }, fail);
    }

    function stop() {
      stopped = true;
      window.clearTimeout(next);
      window.clearTimeout(timeout);
      active?.abort();
    }

    refresh.current = load;
    load();
    window.addEventListener('pagehide', stop);
    return () => {
      stop();
      window.removeEventListener('pagehide', stop);
    };
  }, [owner]);

  return { state, refresh: () => refresh.current() };
}
