import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useBeforeUnload, useLocation, useNavigate } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError } from '@/shared/http';
import {
  readUsername,
  writeUsername,
  type Username,
  type UsernameCommand,
} from './discoveryApi';

type Access = ReturnType<typeof useAccess>;
type Destination =
  '/inicio' | '/perfil' | '/perfil/visibilidad' | '/perfiles' | 'logout';
type View = {
  owner: number;
  location: string;
  session: Access['session'];
  saved: Username | null;
  draft: string | null;
  conflict: boolean;
  decision: Destination | null;
};
type Attempt = { owner: number; body: UsernameCommand };
const uncertain = (failure: unknown) =>
  !(failure instanceof AccessError) ||
  [
    'connection_error',
    'invalid_response',
    'unexpected_error',
    'unavailable',
  ].includes(failure.code);
function matches(saved: Username, body: UsernameCommand) {
  return (
    saved.operation_id === body.operation_id &&
    saved.version === body.version + 1 &&
    saved.username === body.username
  );
}
function dirty(view: View | null) {
  return (
    !!view?.saved &&
    view.draft !== null &&
    view.draft !== (view.saved.username ?? '')
  );
}
function errorMessage(failure: unknown) {
  if (failure instanceof AccessError && failure.code === 'csrf_failed')
    return 'La protección se renovó. Vuelve a guardar cuando quieras continuar.';
  if (failure instanceof AccessError && Object.keys(failure.errors).length)
    return Object.values(failure.errors).flat().join(' ');
  return failure instanceof Error
    ? failure.message
    : 'No se pudo confirmar el guardado.';
}

// Montado junto a useAccess: conserva un intento incierto hasta consultar su resultado.
export function useUsername(access: Access) {
  const location = useLocation();
  const navigate = useNavigate();
  const mode = location.pathname.replace(/\/+$/, '') === '/perfil/usuario';
  const account =
    access.session.kind === 'account' ? access.session.account.id : null;
  const [view, setView] = useState<View | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [unresolved, setUnresolved] = useState(false);
  const attempt = useRef<Attempt | null>(null);
  const generation = useRef(0);
  const latest = useRef({ access, view, location });
  useLayoutEffect(() => {
    latest.current = { access, view, location };
  });
  const remember = useCallback((next: Attempt | null) => {
    attempt.current = next;
    setUnresolved(next !== null);
  }, []);
  useLayoutEffect(() => {
    const query = ++generation.current;
    let cancelled = false;
    const valid = () => !cancelled && generation.current === query;
    const session = access.session;
    queueMicrotask(() => {
      if (!valid()) return;
      if (
        session.kind === 'guest' ||
        (attempt.current &&
          attempt.current.owner !== account &&
          account !== null)
      ) {
        remember(null);
        setView(null);
      }
      if (!mode) {
        setView(null);
        return;
      }
      if (account === null) return;
      setLoading(true);
      setError('');
      setNotice('');
      void (async () => {
        try {
          const pending = attempt.current;
          const saved = await readUsername();
          if (!valid()) return;
          const previous = latest.current.view;
          const preserve =
            previous?.owner === account &&
            previous.location === location.key &&
            dirty(previous);
          const matched = !!pending && !!saved && matches(saved, pending.body);
          if (pending) remember(null);
          setView({
            owner: account,
            location: location.key,
            session,
            saved: preserve && !matched ? previous.saved : saved,
            draft:
              preserve && !matched
                ? previous.draft
                : saved
                  ? (saved.username ?? '')
                  : null,
            conflict: !!(
              preserve &&
              !matched &&
              saved &&
              previous.saved?.version !== saved.version
            ),
            decision: null,
          });
          if (pending)
            setNotice(
              matched
                ? 'Guardado confirmado al consultar el estado persistido.'
                : 'No se confirmó el intento anterior. Revisa la versión vigente.',
            );
        } catch (failure) {
          if (!valid()) return;
          setError(errorMessage(failure));
          if (
            failure instanceof AccessError &&
            failure.code === 'session_required'
          )
            latest.current.access.retry();
        } finally {
          if (valid()) setLoading(false);
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [account, access.session, location, mode, refresh, remember]);
  useLayoutEffect(() => {
    const clear = () => {
      ++generation.current;
      setView(null);
    };
    window.addEventListener('pagehide', clear);
    return () => window.removeEventListener('pagehide', clear);
  }, []);
  const currentView =
    account !== null &&
    view?.owner === account &&
    view.location === location.key &&
    view.session === access.session
      ? view
      : null;
  useBeforeUnload((event) => {
    if (mode && (dirty(currentView) || access.busy || unresolved)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  const blocked = access.busy || unresolved;
  function destination(target: Destination) {
    setView(null);
    if (target === 'logout')
      void access
        .mutate('logout', {})
        .catch((failure: unknown) => setError(errorMessage(failure)));
    else void navigate(target);
  }
  function go(target: Destination) {
    if (blocked) return;
    if (dirty(currentView))
      setView((old) => (old ? { ...old, decision: target } : old));
    else destination(target);
  }
  async function save(target?: Destination) {
    if (
      !currentView?.saved ||
      currentView.draft === null ||
      blocked ||
      attempt.current ||
      currentView.conflict
    )
      return;
    const query = generation.current;
    const command: Attempt = {
      owner: currentView.owner,
      body: {
        version: currentView.saved.version,
        operation_id: crypto.randomUUID(),
        username:
          currentView.draft === '' ? null : currentView.draft.toLowerCase(),
      },
    };
    remember(command);
    setError('');
    setNotice('');
    try {
      const result = await access.privateWrite(async (csrf) => {
        try {
          const saved = await writeUsername(command.body, csrf);
          if (!matches(saved, command.body))
            throw new AccessError(
              'La respuesta no confirma este guardado.',
              'invalid_response',
            );
          return { saved, conflict: false };
        } catch (failure) {
          const conflict =
            failure instanceof AccessError &&
            failure.code === 'version_conflict';
          if (!conflict && !uncertain(failure)) throw failure;
          const saved = await readUsername();
          return { saved, conflict: conflict || !matches(saved, command.body) };
        }
      });
      if (query !== generation.current || !result.current) return;
      remember(null);
      if (result.value.conflict) {
        setView({ ...currentView, conflict: true, decision: null });
        setError(
          'No se confirmó este intento. Recupera la versión vigente antes de guardar.',
        );
      } else {
        setView({
          ...currentView,
          saved: result.value.saved,
          draft: result.value.saved.username ?? '',
          conflict: false,
          decision: null,
        });
        setNotice('Nombre de usuario guardado.');
        if (target) destination(target);
      }
    } catch (failure) {
      if (!uncertain(failure)) remember(null);
      if (query !== generation.current) return;
      setError(errorMessage(failure));
    }
  }
  return {
    mode,
    view: currentView,
    loading,
    error,
    notice,
    blocked,
    dirty: dirty(currentView),
    go,
    save,
    edit: (data: string) => {
      if (!blocked) setView((old) => (old ? { ...old, draft: data } : old));
    },
    retry: () => {
      if (!access.busy) setRefresh((n) => n + 1);
    },
    recover: () => {
      setView(null);
      setRefresh((n) => n + 1);
    },
    cancel: () =>
      setView((old) =>
        old?.saved
          ? { ...old, draft: old.saved.username ?? '', decision: null }
          : old,
      ),
    stay: () => setView((old) => (old ? { ...old, decision: null } : old)),
    discard: () => {
      if (currentView?.decision && !blocked) destination(currentView.decision);
    },
  };
}
