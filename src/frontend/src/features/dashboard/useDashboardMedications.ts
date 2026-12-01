import { useLayoutEffect, useRef, useState } from 'react';
import {
  readMedicationSummary,
  type MedicationSummary,
} from '@/features/medications/api';
import { AccessError } from '@/shared/http';

export type MedicationSummaryState =
  | { kind: 'loading' }
  | { kind: 'ready'; data: MedicationSummary }
  | { kind: 'error' };

export function useDashboardMedications(revalidateSession: () => void) {
  const [summary, setSummary] = useState<MedicationSummaryState>({
    kind: 'loading',
  });
  const [revision, setRevision] = useState(0);
  const sessionRetry = useRef(revalidateSession);

  useLayoutEffect(() => {
    sessionRetry.current = revalidateSession;
  }, [revalidateSession]);

  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const hide = () => controller.abort();
    window.addEventListener('pagehide', hide);

    void readMedicationSummary(signal).then(
      (data) => {
        if (!signal.aborted) setSummary({ kind: 'ready', data });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        if (error instanceof AccessError && error.code === 'session_required')
          sessionRetry.current();
        setSummary({ kind: 'error' });
      },
    );

    return () => {
      controller.abort();
      window.removeEventListener('pagehide', hide);
    };
  }, [revision]);

  function retry() {
    setSummary({ kind: 'loading' });
    setRevision((current) => current + 1);
  }

  return { summary, retry };
}
