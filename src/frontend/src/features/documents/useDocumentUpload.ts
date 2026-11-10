import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import type { Category } from './api';

type Access = ReturnType<typeof useAccess>;
type Fields = {
  title: string;
  category: Category | '';
  documentDate: string;
  file: File | null;
};
type Draft = Fields & { owner: number; location: string };
type Picker = { owner: number; location: string; release: () => void };
const EMPTY: Fields = { title: '', category: '', documentDate: '', file: null };

// Permanece junto al coordinador de sesión. Solo la vuelta del selector nativo
// conserva una selección en memoria; la vista sigue retirada durante la consulta.
export function useDocumentUpload(access: Access) {
  const location = useLocation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const scope = useRef<{
    access: Access;
    location: string;
    mounted: boolean;
    picker: Picker | null;
  }>({
    access,
    location: location.key,
    mounted: false,
    picker: null,
  });
  useLayoutEffect(() => {
    scope.current.access = access;
  });
  useLayoutEffect(() => {
    const current = scope.current;
    const session = access.session;
    const changed = current.location !== location.key;
    current.location = location.key;
    const preservePicker =
      !changed &&
      location.pathname === '/documentos/nuevo' &&
      current.picker &&
      (session.kind === 'checking' ||
        (session.kind === 'account' &&
          session.account.id === current.picker.owner));
    if (preservePicker) return;
    current.picker?.release();
    current.picker = null;
    if (
      session.kind !== 'account' ||
      changed ||
      location.pathname !== '/documentos/nuevo'
    ) {
      setDraft(null);
    } else {
      setDraft((old) =>
        old?.owner === session.account.id && old.location === location.key
          ? old
          : null,
      );
    }
  }, [access.session, location.key, location.pathname]);
  useLayoutEffect(() => {
    const current = scope.current;
    current.mounted = true;
    const clear = () => {
      current.picker?.release();
      current.picker = null;
      setDraft(null);
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') clear();
    };
    window.addEventListener('pagehide', clear);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      current.mounted = false;
      clear();
      window.removeEventListener('pagehide', clear);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  function change(patch: Partial<Fields>) {
    const current = scope.current;
    const session = current.access.session;
    if (
      !current.mounted ||
      session.kind !== 'account' ||
      current.location !== location.key
    )
      return;
    setDraft((old) => ({
      ...EMPTY,
      ...(old?.owner === session.account.id && old.location === location.key
        ? old
        : {}),
      ...patch,
      owner: session.account.id,
      location: location.key,
    }));
  }
  function openPicker(input: HTMLInputElement) {
    const current = scope.current;
    const session = current.access.session;
    if (session.kind !== 'account') return;
    current.picker?.release();
    const picker = {
      owner: session.account.id,
      location: location.key,
      release: () => {
        input.removeEventListener('change', selected);
        input.removeEventListener('cancel', cancelled);
      },
    };
    function selected() {
      const latest = scope.current;
      const session = latest.access.session;
      const valid =
        latest.mounted &&
        latest.picker === picker &&
        latest.location === picker.location &&
        (session.kind === 'checking' ||
          (session.kind === 'account' && session.account.id === picker.owner));
      const file = input.files?.[0] ?? null;
      picker.release();
      if (latest.picker === picker) latest.picker = null;
      if (valid)
        setDraft((old) => ({
          ...EMPTY,
          ...(old?.owner === picker.owner && old.location === picker.location
            ? old
            : {}),
          file,
          owner: picker.owner,
          location: picker.location,
        }));
    }
    function cancelled() {
      picker.release();
      if (scope.current.picker === picker) scope.current.picker = null;
    }
    current.picker = picker;
    // El selector puede devolver change después de que la revalidación retire
    // el formulario. Escuchar el nodo directamente conserva ese resultado tardío.
    input.addEventListener('change', selected);
    input.addEventListener('cancel', cancelled);
  }
  const fields =
    access.session.kind === 'account' &&
    draft?.owner === access.session.account.id &&
    draft.location === location.key
      ? draft
      : EMPTY;
  return { fields, change, openPicker };
}
