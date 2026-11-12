import { useLayoutEffect, useRef, useState } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError } from '@/shared/http';
import {
  readVisibleProfile,
  searchProfiles,
  type Search,
  type SearchResult,
  type VisibleProfile,
} from './discoveryApi';

type Access = ReturnType<typeof useAccess>;
type View = {
  owner: number;
  location: string;
  session: Access['session'];
  result: SearchResult | null;
  detail: VisibleProfile | null;
  error: string;
  unavailable: boolean;
};
export function useDiscovery(access: Access) {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/+$/, '');
  const match = matchPath('/perfiles/:username', path);
  const mode = path === '/perfiles' ? 'search' : match ? 'detail' : null;
  const name = match?.params.username ?? '';
  const owner =
    access.session.kind === 'account' ? access.session.account.id : null;
  const [view, setView] = useState<View | null>(null);
  const [draft, setDraft] = useState<{
    owner: number | null;
    mode: Search['mode'];
    criterion: string;
  }>({ owner: null, mode: 'username', criterion: '' });
  const [refresh, setRefresh] = useState(0);
  const memory = useRef<{ owner: number; search: Search } | null>(null);
  const generation = useRef(0);
  const latest = useRef(access);
  useLayoutEffect(() => {
    latest.current = access;
  });
  useLayoutEffect(() => {
    const query = ++generation.current;
    let cancelled = false;
    const valid = () => !cancelled && generation.current === query;
    const session = access.session;
    queueMicrotask(() => {
      if (!valid()) return;
      if (
        session.kind === 'guest' ||
        !mode ||
        (owner !== null && memory.current?.owner !== owner)
      ) {
        memory.current = null;
        setDraft((old) =>
          old.owner === owner && mode
            ? old
            : { owner, mode: 'username', criterion: '' },
        );
      }
      setView(null);
      if (owner === null || !mode) return;
      const search = memory.current?.search;
      if (mode === 'search' && !search) {
        setView({
          owner,
          location: location.key,
          session,
          result: null,
          detail: null,
          error: '',
          unavailable: false,
        });
        return;
      }
      void (async () => {
        try {
          let result: SearchResult | null = null;
          let detail: VisibleProfile | null = null;
          if (mode === 'search' && search) {
            const response = await latest.current.privateWrite((csrf) =>
              searchProfiles(search, csrf),
            );
            if (!response.current || !valid()) return;
            result = response.value;
          } else detail = await readVisibleProfile(name);
          if (!valid()) return;
          setView({
            owner,
            location: location.key,
            session,
            result,
            detail,
            error: '',
            unavailable: false,
          });
        } catch (failure) {
          if (!valid()) return;
          const unavailable =
            failure instanceof AccessError && failure.code === 'not_found';
          setView({
            owner,
            location: location.key,
            session,
            result: null,
            detail: null,
            error: unavailable
              ? ''
              : failure instanceof AccessError &&
                  Object.keys(failure.errors).length
                ? Object.values(failure.errors).flat().join(' ')
                : failure instanceof Error
                  ? failure.message
                  : 'No se pudo consultar el perfil.',
            unavailable,
          });
          if (
            failure instanceof AccessError &&
            failure.code === 'session_required'
          )
            latest.current.retry();
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [owner, access.session, location, mode, name, refresh]);
  useLayoutEffect(() => {
    const clear = () => {
      ++generation.current;
      memory.current = null;
      setView(null);
      setDraft({ owner: null, mode: 'username', criterion: '' });
    };
    window.addEventListener('pagehide', clear);
    return () => window.removeEventListener('pagehide', clear);
  }, []);
  const current =
    view?.owner === owner &&
    owner !== null &&
    view.location === location.key &&
    view.session === access.session
      ? view
      : null;
  const currentDraft =
    draft.owner === owner
      ? draft
      : { owner, mode: 'username' as const, criterion: '' };
  return {
    mode,
    view: current,
    loading: current === null,
    draft: currentDraft,
    busy: access.busy,
    edit: (changes: Partial<Pick<Search, 'mode' | 'criterion'>>) => {
      if (!access.busy) setDraft({ ...currentDraft, ...changes });
    },
    search: (page?: number) => {
      if (access.busy || owner === null) return;
      const search =
        page === undefined
          ? {
              mode: currentDraft.mode,
              criterion: currentDraft.criterion,
              page: 1,
            }
          : memory.current
            ? { ...memory.current.search, page }
            : null;
      if (!search) return;
      memory.current = { owner, search };
      setView(null);
      setRefresh((n) => n + 1);
    },
    retry: () => {
      if (!access.busy) {
        setView(null);
        setRefresh((n) => n + 1);
      }
    },
    go: (to: string) => {
      if (!access.busy) void navigate(to);
    },
    logout: () => {
      if (!access.busy)
        void access.mutate('logout', {}).catch(() => latest.current.retry());
    },
  };
}
