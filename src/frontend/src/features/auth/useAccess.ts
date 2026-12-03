import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import {
  AccessError,
  prepareCsrf,
  readAccount,
  request,
  type Account,
} from './api';

type Session =
  | { kind: 'checking' }
  | { kind: 'guest' }
  | { kind: 'account'; account: Account }
  | { kind: 'error'; message: string };
type Operation = 'login' | 'register' | 'logout';
type Location = ReturnType<typeof useLocation>;
const CHECKING: Session = { kind: 'checking' };
const SESSION_CHANGED = 'session-changed';

// Este coordinador permanece montado al cambiar las pantallas del router.
export function useAccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<{
    location: Location | null;
    session: Session;
  }>({
    location: null,
    session: CHECKING,
  });
  const [busy, setBusy] = useState(false);
  const activeSnapshot = useRef(snapshot);
  useLayoutEffect(() => {
    activeSnapshot.current = snapshot;
  }, [snapshot]);
  const [notice, setNotice] = useState({ location, message: '' });
  const current = useRef({ location, epoch: 0, hidden: false, mounted: false });
  const generation = useRef(0);
  const token = useRef('');
  const pending = useRef(false);
  const sessionChannel = useRef<BroadcastChannel | null>(null);
  const recovering = useRef<{ epoch: number } | null>(null);
  const transfer = useRef<{ path: string; message: string } | null>(null);
  const deferredCheck = useRef<{ location: Location; message: string } | null>(
    null,
  );

  const go = useCallback(
    (path: string, message = '') => {
      transfer.current = { path, message };
      void navigate(path, { replace: true });
    },
    [navigate],
  );

  const check = useCallback(
    async (message = '', operation?: Operation, origin?: number) => {
      const scope = { ...current.current };
      if (!scope.mounted || scope.hidden) return true;
      deferredCheck.current = null;
      const query = ++generation.current;
      setSnapshot({ location: scope.location, session: CHECKING });
      setNotice({ location: scope.location, message: '' });
      const valid = () =>
        current.current.mounted &&
        !current.current.hidden &&
        current.current.epoch === scope.epoch &&
        generation.current === query;
      try {
        const csrf = await prepareCsrf();
        const account = await readAccount();
        if (!valid()) return false;
        token.current = csrf;
        const sameOrigin =
          origin === undefined || origin === current.current.epoch;
        if (
          sameOrigin &&
          ((operation === 'login' && account) ||
            (operation === 'logout' && !account))
        ) {
          go(account ? '/inicio' : '/ingresar', message);
        } else {
          setNotice({
            location: scope.location,
            message: sameOrigin ? message : '',
          });
          setSnapshot({
            location: scope.location,
            session: account ? { kind: 'account', account } : { kind: 'guest' },
          });
        }
      } catch {
        if (!valid()) return false;
        setSnapshot({
          location: scope.location,
          session: {
            kind: 'error',
            message:
              'No se pudo comprobar la sesión. Tu estado de acceso es incierto; vuelve a comprobarlo.',
          },
        });
      }
      return true;
    },
    [go],
  );

  const reconcile = useCallback(
    async (message = '', operation?: Operation, origin?: number) => {
      // Una navegación durante la consulta exige resolver la ubicación nueva.
      while (!(await check(message, operation, origin))) {
        if (!current.current.mounted || current.current.hidden) return;
      }
    },
    [check],
  );

  useLayoutEffect(() => {
    current.current = {
      location,
      epoch: current.current.epoch + 1,
      hidden: document.visibilityState === 'hidden',
      mounted: true,
    };
    ++generation.current;
    const message =
      transfer.current?.path === location.pathname
        ? transfer.current.message
        : '';
    transfer.current = null;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (pending.current) deferredCheck.current = { location, message };
      else void check(message);
    });
    return () => {
      cancelled = true;
      current.current.mounted = false;
    };
  }, [location, check]);

  useLayoutEffect(() => {
    const invalidate = () => {
      ++current.current.epoch;
      ++generation.current;
      // Retirar el DOM privado antes de que el navegador conserve su instantánea.
      flushSync(() => setSnapshot({ location: null, session: CHECKING }));
    };
    const hide = () => {
      current.current.hidden = true;
      invalidate();
    };
    const recover = (remoteChange = false) => {
      if (document.visibilityState === 'hidden') return;
      current.current.hidden = false;
      if (!remoteChange && recovering.current?.epoch === current.current.epoch)
        return;
      invalidate();
      if (pending.current) return; // La escritura terminará con reconciliación.
      const recovery = { epoch: current.current.epoch };
      recovering.current = recovery;
      queueMicrotask(() => {
        const run = async () => {
          try {
            if (
              !current.current.mounted ||
              current.current.hidden ||
              current.current.epoch !== recovery.epoch ||
              pending.current
            )
              return;
            // Una lectura obsoleta termina aquí; solo las escrituras reconcilian
            // sucesivas ubicaciones, manteniendo su bloqueo hasta resolverlas.
            await check();
          } finally {
            if (recovering.current === recovery) recovering.current = null;
          }
        };
        void run();
      });
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') hide();
      else recover();
    };
    const restore = () => recover();
    const channel =
      typeof BroadcastChannel === 'function'
        ? new BroadcastChannel('medlink-session')
        : null;
    sessionChannel.current = channel;
    if (channel)
      channel.onmessage = (event) => {
        if (event.data === SESSION_CHANGED) recover(true);
      };
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', restore);
    window.addEventListener('focus', restore);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      sessionChannel.current = null;
      channel?.close();
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('focus', restore);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [check]);

  async function mutate(operation: Operation, body: Record<string, string>) {
    if (pending.current) return;
    const origin = current.current.epoch;
    const valid = () =>
      current.current.mounted &&
      !current.current.hidden &&
      current.current.epoch === origin;
    pending.current = true;
    setBusy(true);
    setNotice({ location, message: '' });
    ++generation.current;
    try {
      let failure: unknown;
      try {
        await request(operation, body, token.current);
      } catch (error) {
        failure = error;
      }
      const uncertain =
        !(failure instanceof AccessError) ||
        [
          'connection_error',
          'invalid_response',
          'unexpected_error',
          'unavailable',
        ].includes(failure.code);
      if (operation !== 'register' && (!failure || uncertain))
        sessionChannel.current?.postMessage(SESSION_CHANGED);
      if (!valid()) {
        await reconcile();
        return;
      }
      if (!failure) {
        if (operation === 'register')
          go('/ingresar', 'Cuenta creada. Ya puedes iniciar sesión.');
        else
          await reconcile(
            operation === 'logout' ? 'Sesión cerrada.' : '',
            operation,
            origin,
          );
        return;
      }
      if (failure instanceof AccessError && failure.code === 'csrf_failed') {
        let renewed = false;
        try {
          token.current = await prepareCsrf();
          renewed = true;
        } catch {
          /* Se informa sin reenviar. */
        }
        if (!valid()) {
          await reconcile();
          return;
        }
        throw new AccessError(
          renewed
            ? 'Protección renovada. Vuelve a enviar el formulario para continuar.'
            : 'No se pudo preparar la protección. Comprueba la conexión y vuelve a intentar.',
          renewed ? 'csrf_failed' : 'connection_error',
        );
      }
      if (
        failure instanceof AccessError &&
        ['already_authenticated', 'session_required'].includes(failure.code)
      ) {
        await reconcile();
        return;
      }
      if (uncertain) {
        if (operation !== 'register') {
          await reconcile(
            'Se perdió la confirmación de la operación. Se muestra el estado actual comprobado.',
            operation,
            origin,
          );
          return;
        }
        throw new AccessError(
          'No se pudo confirmar el registro. Intenta iniciar sesión antes de volver a registrar ese correo.',
          'registration_uncertain',
        );
      }
      throw failure;
    } finally {
      pending.current = false;
      setBusy(false);
      const deferred = deferredCheck.current;
      if (deferred && deferred.location === current.current.location)
        void check(deferred.message);
    }
  }

  async function privateWrite<T>(
    work: (csrf: string) => Promise<T>,
    renewCsrf: () => Promise<string> = prepareCsrf,
  ) {
    if (pending.current)
      throw new AccessError('Espera la operación pendiente.', 'busy');
    const origin = current.current.epoch;
    const valid = () =>
      current.current.mounted &&
      !current.current.hidden &&
      current.current.epoch === origin;
    pending.current = true;
    setBusy(true);
    ++generation.current;
    try {
      const value = await work(token.current);
      if (!valid()) await reconcile();
      return { value, current: valid() };
    } catch (error) {
      if (error instanceof AccessError && error.code === 'csrf_failed') {
        try {
          token.current = await renewCsrf();
        } catch {
          /* Sin reenvío. */
        }
      }
      if (
        !valid() ||
        (error instanceof AccessError && error.code === 'session_required')
      )
        await reconcile();
      throw error;
    } finally {
      pending.current = false;
      setBusy(false);
      const deferred = deferredCheck.current;
      if (deferred && deferred.location === current.current.location)
        void check(deferred.message);
    }
  }

  // Las consultas POST no mutan: no ocupan el bloqueo ni reconcilian rutas abandonadas.
  async function privateQuery<T>(
    work: (csrf: string) => Promise<T>,
    isCurrent: () => boolean = () => true,
  ) {
    const session = snapshot.session;
    if (
      pending.current ||
      snapshot !== activeSnapshot.current ||
      !isCurrent() ||
      snapshot.location !== current.current.location ||
      session.kind !== 'account' ||
      !current.current.mounted ||
      current.current.hidden
    )
      throw new AccessError('Espera a comprobar la sesión.', 'busy');
    const epoch = current.current.epoch;
    const query = generation.current;
    const valid = () =>
      current.current.mounted &&
      !current.current.hidden &&
      !pending.current &&
      activeSnapshot.current === snapshot &&
      current.current.epoch === epoch &&
      generation.current === query &&
      isCurrent();
    try {
      const value = await work(token.current);
      return { value, current: valid() };
    } catch (error) {
      if (!valid()) return { current: false } as const;
      if (error instanceof AccessError && error.code === 'csrf_failed') {
        try {
          const csrf = await prepareCsrf();
          if (valid()) token.current = csrf;
        } catch {
          /* Sin reenvío. */
        }
      }
      if (!valid()) return { current: false } as const;
      if (error instanceof AccessError && error.code === 'session_required')
        await check();
      throw error;
    }
  }

  return {
    session: snapshot.location === location ? snapshot.session : CHECKING,
    busy,
    notice: notice.location === location ? notice.message : '',
    mutate,
    privateWrite,
    privateQuery,
    retry: () => {
      if (!pending.current) void check();
    },
  };
}
