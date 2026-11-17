import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { searchPartialUsername, type SearchResult } from './discoveryApi';

type Access = ReturnType<typeof useAccess>;
type Draft = {
  owner: number | null;
  location: string;
  criterion: string;
  page: number;
  open: boolean;
  composing: boolean;
  immediate: boolean;
};
const empty: Draft = {
  owner: null,
  location: '',
  criterion: '',
  page: 1,
  open: false,
  composing: false,
  immediate: false,
};
type Result = {
  draft: Draft;
  session: Access['session'];
  location: string;
  data: SearchResult | null;
  error: string;
};

export function useHeaderSearch(access: Access) {
  const location = useLocation();
  const navigate = useNavigate();
  const home = location.pathname.replace(/\/+$/, '') === '/inicio';
  const owner =
    access.session.kind === 'account' ? access.session.account.id : null;
  const [draft, setDraft] = useState<Draft>(empty);
  const [result, setResult] = useState<Result | null>(null);
  const generation = useRef(0);
  const latest = useRef(access);
  const memory = useRef<{
    owner: number;
    criterion: string;
    page: number;
    path: string;
    atHome: boolean;
  } | null>(null);
  const [returnPath, setReturnPath] = useState<{
    owner: number;
    path: string;
  } | null>(null);
  useLayoutEffect(() => {
    latest.current = access;
  });

  useLayoutEffect(() => {
    const session = access.session;
    const saved = memory.current;
    const path = location.pathname.replace(/\/+$/, '');
    const detail = saved?.path === path;
    if (
      session.kind === 'guest' ||
      (owner !== null && saved && saved.owner !== owner) ||
      (!home && !detail)
    ) {
      memory.current = null;
    }
    if (detail && saved) saved.atHome = false;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (!memory.current) setReturnPath(null);
      if (session.kind === 'guest' || (!home && !detail)) {
        setDraft(empty);
        setReturnPath(null);
      } else if (home && owner !== null) {
        if (saved?.owner === owner && !saved.atHome) {
          saved.atHome = true;
          setDraft({
            ...empty,
            owner,
            location: location.key,
            criterion: saved.criterion,
            page: saved.page,
            open: true,
            immediate: true,
          });
        } else
          setDraft((old) =>
            old.owner === owner
              ? old.location === location.key
                ? old
                : { ...old, location: location.key }
              : { ...empty, owner, location: location.key },
          );
      } else if (detail) {
        // El retorno se reconstruye desde memoria, también si Atrás reutiliza la key.
        setDraft(empty);
        if (saved?.owner === owner && owner !== null)
          setReturnPath({ owner, path });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [access.session, home, location, owner]);

  useLayoutEffect(() => {
    const clear = () => {
      ++generation.current;
      memory.current = null;
      setDraft(empty);
      setResult(null);
      setReturnPath(null);
    };
    window.addEventListener('pagehide', clear);
    return () => window.removeEventListener('pagehide', clear);
  }, []);

  const criterion = draft.criterion.replace(/^@/, '');
  const validCriterion = /^[a-zA-Z0-9_]{2,30}$/.test(criterion);
  const enabled = home && owner !== null && !access.busy;
  const available =
    enabled && draft.owner === owner && draft.location === location.key;
  useLayoutEffect(() => {
    const query = ++generation.current;
    queueMicrotask(() => {
      if (generation.current === query) setResult(null);
    });
    if (!available || !draft.open || draft.composing || !validCriterion) return;
    const controller = new AbortController();
    let cancelled = false;
    const valid = () =>
      !cancelled && !controller.signal.aborted && generation.current === query;
    const session = access.session;
    const timer = window.setTimeout(
      () => {
        void (async () => {
          try {
            const response = await latest.current.privateQuery(
              (csrf) =>
                searchPartialUsername(
                  draft.criterion,
                  draft.page,
                  csrf,
                  controller.signal,
                ),
              valid,
            );
            if (!valid() || !response.current || !response.value) return;
            setResult({
              draft,
              session,
              location: location.key,
              data: response.value,
              error: '',
            });
          } catch (error) {
            if (!valid()) return;
            setResult({
              draft,
              session,
              location: location.key,
              data: null,
              error:
                error instanceof Error
                  ? error.message
                  : 'No se pudo buscar el usuario.',
            });
          }
        })();
      },
      draft.immediate ? 0 : 300,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [access.session, available, draft, location.key, validCriterion]);

  const current =
    available &&
    result?.draft === draft &&
    result.session === access.session &&
    result.location === location.key
      ? result
      : null;
  function update(changes: Partial<Draft>) {
    if (!enabled) return;
    ++generation.current;
    setDraft({
      ...(available ? draft : { ...empty, owner, location: location.key }),
      ...changes,
    });
  }
  return {
    criterion: available ? draft.criterion : '',
    open: available && draft.open,
    data: current?.data ?? null,
    error: current?.error ?? '',
    loading:
      available && draft.open && validCriterion && !draft.composing && !current,
    help:
      !criterion || /^[a-zA-Z0-9_]$/.test(criterion)
        ? 'Escribe al menos 2 caracteres del usuario. Puedes usar @.'
        : !validCriterion
          ? 'Usa de 2 a 30 caracteres: a–z, números y guion bajo; @ solo al inicio.'
          : '',
    edit: (value: string) =>
      update({ criterion: value, page: 1, open: true, immediate: false }),
    compose: (value: boolean) => update({ composing: value, immediate: false }),
    show: () => {
      if (!available || !draft.open) update({ open: true, immediate: false });
    },
    close: () => update({ open: false }),
    clear: () => {
      memory.current = null;
      setReturnPath(null);
      update({ criterion: '', page: 1, open: false });
    },
    search: (page = available ? draft.page : 1) =>
      update({ page, open: true, immediate: true }),
    select: (username: string) => {
      if (available && owner !== null) {
        // Disponible antes de renderizar el detalle, también al usar Adelante.
        setReturnPath({ owner, path: `/perfiles/${username}` });
        memory.current = {
          owner,
          criterion: draft.criterion,
          page: draft.page,
          path: `/perfiles/${username}`,
          atHome: false,
        };
      }
    },
    returnToHeader:
      owner !== null &&
      returnPath?.owner === owner &&
      returnPath.path === location.pathname
        ? () => {
            const saved = memory.current;
            void navigate(
              saved?.owner === owner && saved.path === location.pathname
                ? '/inicio'
                : '/perfiles',
            );
          }
        : undefined,
  };
}
