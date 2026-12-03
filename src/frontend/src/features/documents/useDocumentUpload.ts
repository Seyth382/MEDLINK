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
  dropError: string;
};
type UploadScope = { owner: number; location: string };
type Draft = Fields & UploadScope;
type Selection = UploadScope & { release: () => void };
type Drop = Selection & {
  zone: HTMLElement;
  phase: 'dragging' | 'dropped';
  checking: boolean;
  complete: (files: FileList) => void;
};
const EMPTY: Fields = {
  title: '',
  category: '',
  documentDate: '',
  file: null,
  dropError: '',
};
const DROP_FOCUS_GRACE_MS = 500;

// La selección del sistema puede coincidir con la comprobación de sesión.
// El borrador queda en memoria y la vista privada sigue retirada.
export function useDocumentUpload(access: Access) {
  const location = useLocation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const scope = useRef<{
    access: Access;
    location: string;
    mounted: boolean;
    picker: Selection | null;
    drop: Drop | null;
  }>({
    access,
    location: location.key,
    mounted: false,
    picker: null,
    drop: null,
  });
  useLayoutEffect(() => {
    scope.current.access = access;
  });
  useLayoutEffect(() => {
    const current = scope.current;
    const session = access.session;
    const changed = current.location !== location.key;
    current.location = location.key;
    if (access.busy) current.drop?.release();
    const selection = current.picker ?? current.drop;
    const preserveSelection =
      !changed &&
      location.pathname === '/documentos/nuevo' &&
      selection &&
      (session.kind === 'checking' ||
        (session.kind === 'account' && session.account.id === selection.owner));
    if (preserveSelection) {
      const drop = current.drop;
      if (drop && session.kind === 'checking') drop.checking = true;
      if (drop?.checking && session.kind === 'account') {
        drop.release();
      }
      return;
    }
    current.picker?.release();
    current.picker = null;
    current.drop?.release();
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
  }, [access.busy, access.session, location.key, location.pathname]);
  useLayoutEffect(() => {
    const current = scope.current;
    current.mounted = true;
    const clear = () => {
      current.picker?.release();
      current.picker = null;
      current.drop?.release();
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
  function updateDraft(selection: UploadScope, patch: Partial<Fields>) {
    setDraft((old) => ({
      ...EMPTY,
      ...(old?.owner === selection.owner && old.location === selection.location
        ? old
        : {}),
      ...patch,
      owner: selection.owner,
      location: selection.location,
    }));
  }
  function change(patch: Partial<Fields>) {
    const current = scope.current;
    const session = current.access.session;
    if (
      !current.mounted ||
      session.kind !== 'account' ||
      current.location !== location.key
    )
      return;
    updateDraft({ owner: session.account.id, location: location.key }, patch);
  }
  function openPicker(input: HTMLInputElement) {
    const current = scope.current;
    const session = current.access.session;
    if (session.kind !== 'account') return;
    current.drop?.release();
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
      if (valid) updateDraft(picker, { file, dropError: '' });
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
  function beginDrop(zone: HTMLElement) {
    const current = scope.current;
    const session = current.access.session;
    if (session.kind !== 'account' || current.access.busy || current.picker)
      return;
    if (current.drop?.zone === zone && current.drop.phase === 'dragging')
      return current.drop;
    current.drop?.release();

    let bounds = zone.getBoundingClientRect();
    let timer: number | undefined;
    const drop: Drop = {
      owner: session.account.id,
      location: current.location,
      zone,
      phase: 'dragging',
      checking: false,
      release() {
        window.clearTimeout(timer);
        detach();
        if (current.drop === drop) current.drop = null;
      },
      complete(files) {
        const latest = current.access.session;
        if (
          current.drop !== drop ||
          drop.phase !== 'dragging' ||
          current.access.busy ||
          drop.location !== current.location ||
          (latest.kind !== 'checking' &&
            (latest.kind !== 'account' || latest.account.id !== drop.owner))
        )
          return;

        drop.phase = 'dropped';
        detach();
        const file = files.length === 1 ? files[0] : null;
        updateDraft(drop, {
          file,
          dropError: file ? '' : 'Arrastra un solo archivo por envío.',
        });
        // El sistema puede devolver el foco justo después de entregar el archivo.
        if (latest.kind === 'account') {
          timer = window.setTimeout(() => {
            if (current.access.session.kind !== 'checking') drop.release();
          }, DROP_FOCUS_GRACE_MS);
        }
      },
    };
    function inside(event: DragEvent) {
      return (
        event.clientX >= bounds.left &&
        event.clientX < bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY < bounds.bottom
      );
    }
    function dragOver(event: DragEvent) {
      if (
        drop.phase !== 'dragging' ||
        !event.dataTransfer?.types.includes('Files')
      )
        return;
      if (zone.isConnected) {
        bounds = zone.getBoundingClientRect();
      } else {
        event.preventDefault();
        event.dataTransfer.dropEffect = inside(event) ? 'copy' : 'none';
      }
    }
    function leaveWindow(event: DragEvent) {
      if (!zone.isConnected && event.relatedTarget === null) drop.release();
    }
    function receiveDrop(event: DragEvent) {
      if (
        drop.phase !== 'dragging' ||
        !event.dataTransfer?.types.includes('Files')
      )
        return;
      if (zone.isConnected) {
        if (!(event.target instanceof Node) || !zone.contains(event.target)) {
          drop.release();
        }
        return;
      }
      // Durante la comprobación el recuadro ya no está en el DOM. Solo se
      // admite la entrega en el área que ocupaba el recuadro.
      event.preventDefault();
      if (inside(event)) drop.complete(event.dataTransfer.files);
      else drop.release();
    }
    function detach() {
      window.removeEventListener('dragover', dragOver, true);
      window.removeEventListener('dragleave', leaveWindow, true);
      window.removeEventListener('drop', receiveDrop, true);
    }
    current.drop = drop;
    window.addEventListener('dragover', dragOver, true);
    window.addEventListener('dragleave', leaveWindow, true);
    window.addEventListener('drop', receiveDrop, true);
    return drop;
  }
  function cancelDrop(zone: HTMLElement) {
    const drop = scope.current.drop;
    if (drop?.zone === zone && drop.phase === 'dragging') drop.release();
  }
  function completeDrop(zone: HTMLElement, files: FileList) {
    beginDrop(zone)?.complete(files);
  }
  const fields =
    access.session.kind === 'account' &&
    draft?.owner === access.session.account.id &&
    draft.location === location.key
      ? draft
      : EMPTY;
  return { fields, change, openPicker, beginDrop, cancelDrop, completeDrop };
}
