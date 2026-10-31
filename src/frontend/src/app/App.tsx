import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessForm } from '@/features/auth/AccessForm';
import {
  AccessError,
  prepareCsrf,
  readAccount,
  request,
  type Account,
} from '@/features/auth/api';

type Session =
  | { kind: 'checking' }
  | { kind: 'guest' }
  | { kind: 'account'; account: Account }
  | { kind: 'error'; message: string };

export function App() {
  const [session, setSession] = useState<Session>({ kind: 'checking' });
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const token = useRef('');
  const generation = useRef(0);
  const pending = useRef(false);

  const check = useCallback(async (message = '') => {
    const current = ++generation.current;
    setSession({ kind: 'checking' });
    try {
      const csrf = await prepareCsrf();
      const account = await readAccount();
      if (generation.current !== current) return;
      token.current = csrf;
      setSession(account ? { kind: 'account', account } : { kind: 'guest' });
      setNotice(
        message || (account ? '' : 'Inicia sesión para acceder a tu cuenta.'),
      );
    } catch {
      if (generation.current === current)
        setSession({
          kind: 'error',
          message:
            'No se pudo comprobar la sesión. Tu estado de acceso es incierto; vuelve a comprobarlo.',
        });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void check();
    });
    const focus = () => {
      if (!pending.current) void check();
    };
    window.addEventListener('focus', focus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', focus);
    };
  }, [check]);

  async function mutate(
    route: 'login' | 'register' | 'logout',
    body: Record<string, string>,
  ) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice('');
    ++generation.current;
    try {
      await request(route, body, token.current);
      if (route === 'register') {
        setMode('login');
        setNotice('Cuenta creada. Ya puedes iniciar sesión.');
      } else {
        await check(route === 'logout' ? 'Sesión cerrada.' : '');
      }
    } catch (error) {
      if (error instanceof AccessError && error.code === 'csrf_failed') {
        try {
          token.current = await prepareCsrf();
        } catch {
          throw new AccessError(
            'No se pudo preparar la protección. Comprueba la conexión y vuelve a intentar.',
            'connection_error',
          );
        }
        throw new AccessError(
          'Protección renovada. Vuelve a enviar el formulario para continuar.',
          'csrf_failed',
        );
      }
      if (
        error instanceof AccessError &&
        (error.code === 'already_authenticated' ||
          error.code === 'session_required')
      ) {
        await check();
        return;
      }
      const uncertain =
        !(error instanceof AccessError) ||
        [
          'connection_error',
          'invalid_response',
          'unexpected_error',
          'unavailable',
        ].includes(error.code);
      if (uncertain) {
        if (route !== 'register') {
          await check(
            'Se perdió la confirmación de la operación. Se muestra el estado actual comprobado.',
          );
          return;
        }
        throw new AccessError(
          'No se pudo confirmar el registro. Intenta iniciar sesión antes de volver a registrar ese correo.',
          'registration_uncertain',
        );
      }
      throw error;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-5 py-12 text-slate-900 sm:px-8">
      <section
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
        aria-label="Acceso a MEDLINK"
      >
        <p className="text-sm font-medium tracking-wide text-teal-800">
          Historial médico personal
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">MEDLINK</h1>
        {session.kind === 'checking' && (
          <p role="status" className="mt-8">
            Comprobando sesión…
          </p>
        )}
        {session.kind === 'error' && (
          <>
            <p role="alert" className="notice error">
              {session.message}
            </p>
            <button className="primary mt-6" onClick={() => void check()}>
              Comprobar de nuevo
            </button>
          </>
        )}
        {session.kind === 'guest' && (
          <AccessForm
            key={mode}
            mode={mode}
            busy={busy}
            notice={notice}
            navigate={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setNotice('');
            }}
            submit={(body) => mutate(mode, body)}
          />
        )}
        {session.kind === 'account' && (
          <>
            <h2
              tabIndex={-1}
              ref={focusHeading}
              className="mt-8 text-2xl font-semibold"
            >
              Tu cuenta
            </h2>
            <p className="mt-4 text-sm text-slate-600">Correo electrónico</p>
            <p className="mt-1 break-all font-medium">
              {session.account.email}
            </p>
            <p className="mt-6 text-slate-600">
              Tu sesión está activa. Las funciones de información de salud
              estarán disponibles en una próxima etapa.
            </p>
            {notice && (
              <p role="status" className="notice">
                {notice}
              </p>
            )}
            <button
              className="primary mt-8 w-full"
              disabled={busy}
              onClick={() => {
                void mutate('logout', {}).catch((error: unknown) => {
                  setNotice(
                    error instanceof Error
                      ? error.message
                      : 'No se pudo cerrar la sesión.',
                  );
                });
              }}
            >
              {busy ? 'Procesando…' : 'Cerrar sesión'}
            </button>
          </>
        )}
      </section>
    </main>
  );
}

function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}
