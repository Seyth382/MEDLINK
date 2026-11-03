import { useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { AccessForm } from '@/features/auth/AccessForm';
import { useAccess } from '@/features/auth/useAccess';
import { useProfile } from '@/features/profile/useProfile';
import { ProfilePage } from '@/features/profile/ProfilePage';

export function App() {
  const access = useAccess();
  const profile = useProfile(access);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-5 py-12 text-slate-900 sm:px-8">
      <section
        className="w-full min-w-0 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
        aria-label="Acceso a MEDLINK"
      >
        <p className="text-sm font-medium tracking-wide text-teal-800">
          Historial médico personal
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">MEDLINK</h1>
        <Routes>
          <Route
            path="/"
            element={
              <SessionPage access={access} profile={profile} page="entry" />
            }
          />
          <Route
            path="/ingresar"
            element={
              <SessionPage access={access} profile={profile} page="login" />
            }
          />
          <Route
            path="/registro"
            element={
              <SessionPage access={access} profile={profile} page="register" />
            }
          />
          <Route
            path="/inicio"
            element={
              <SessionPage access={access} profile={profile} page="home" />
            }
          />
          <Route
            path="/perfil"
            element={
              <SessionPage access={access} profile={profile} page="profile" />
            }
          />
          <Route path="*" element={<NotFound busy={access.busy} />} />
        </Routes>
      </section>
    </main>
  );
}

type Access = ReturnType<typeof useAccess>;
function SessionPage({
  access,
  profile,
  page,
}: {
  access: Access;
  profile: ReturnType<typeof useProfile>;
  page: 'entry' | 'login' | 'register' | 'home' | 'profile';
}) {
  const { session, busy, notice, mutate, retry } = access;
  const location = useLocation();
  if (session.kind === 'checking') return <Checking />;
  if (session.kind === 'error')
    return <SessionError message={session.message} retry={retry} />;
  if (page === 'entry')
    return (
      <Navigate
        replace
        to={session.kind === 'account' ? '/inicio' : '/ingresar'}
      />
    );
  if (page === 'profile') {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    return <ProfilePage controller={profile} logout={busy} />;
  }
  if (page === 'home') {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    return (
      <Home
        key={location.key}
        email={session.account.email}
        busy={busy}
        notice={notice}
        profile={profile}
        logout={() => mutate('logout', {})}
      />
    );
  }
  if (session.kind === 'account') return <Navigate replace to="/inicio" />;
  return (
    <AccessForm
      key={location.key}
      mode={page}
      busy={busy}
      notice={
        notice ||
        (page === 'login' ? 'Inicia sesión para acceder a tu cuenta.' : '')
      }
      submit={(body) => mutate(page, body)}
    />
  );
}

function PageTitle({ title }: { title: string }) {
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
  }, [title]);
  return null;
}
function Checking() {
  return (
    <>
      <PageTitle title="Comprobando sesión" />
      <p role="status" className="mt-8">
        Comprobando sesión…
      </p>
    </>
  );
}
function SessionError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  const error = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    error.current?.focus();
  }, []);
  return (
    <>
      <PageTitle title="Comprobar sesión" />
      <p ref={error} tabIndex={-1} role="alert" className="notice error">
        {message}
      </p>
      <button className="primary mt-6" onClick={retry}>
        Comprobar de nuevo
      </button>
    </>
  );
}
function Home({
  email,
  busy,
  notice,
  profile,
  logout,
}: {
  email: string;
  busy: boolean;
  notice: string;
  logout: () => Promise<void>;
  profile: ReturnType<typeof useProfile>;
}) {
  const blocked = busy || profile.blocked;
  const [error, setError] = useState('');
  const summary = useRef<HTMLParagraphElement>(null);
  const mounted = useRef(true);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <>
      <PageTitle title="Inicio" />
      <h2
        tabIndex={-1}
        ref={focusHeading}
        className="mt-8 text-2xl font-semibold"
      >
        Tu cuenta
      </h2>
      <p className="mt-4 text-sm text-slate-600">Correo electrónico</p>
      <p className="mt-1 break-all font-medium">{email}</p>
      <p className="mt-6 text-slate-600">
        Tu sesión está activa. Puedes completar o editar tu perfil cuando
        quieras.
      </p>
      <div className="mt-6">
        {blocked ? (
          <span aria-disabled="true">Completar o editar perfil</span>
        ) : (
          <Link className="text-teal-800 underline" to="/perfil">
            Completar o editar perfil
          </Link>
        )}
        {profile.error && (
          <p role="alert" className="notice error">
            {profile.error}
          </p>
        )}
        {profile.error && (
          <button
            className="secondary mt-3"
            disabled={busy}
            onClick={profile.retry}
          >
            Consultar perfil de nuevo
          </button>
        )}
        {profile.error && !profile.view?.profile.offered_at && (
          <button
            className="secondary mt-3"
            disabled={busy}
            onClick={profile.retryOffer}
          >
            Reintentar ofrecimiento
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <p
        ref={summary}
        tabIndex={-1}
        role={error ? 'alert' : undefined}
        className={error ? 'notice error' : 'sr-only'}
      >
        {error}
      </p>
      <button
        className="primary mt-8 w-full"
        disabled={blocked}
        onClick={() => {
          setError('');
          void logout().catch((failure: unknown) => {
            if (!mounted.current) return;
            setError(
              failure instanceof Error
                ? failure.message
                : 'No se pudo cerrar la sesión.',
            );
            queueMicrotask(() => summary.current?.focus());
          });
        }}
      >
        {busy ? 'Procesando…' : 'Cerrar sesión'}
      </button>
    </>
  );
}
function NotFound({ busy }: { busy: boolean }) {
  return (
    <>
      <PageTitle title="Página no encontrada" />
      <h2
        tabIndex={-1}
        ref={focusHeading}
        className="mt-8 text-2xl font-semibold"
      >
        Página no encontrada
      </h2>
      <p className="mt-4 text-slate-600">
        La dirección no corresponde a una página disponible.
      </p>
      {busy ? (
        <span className="mt-6 block text-slate-600" aria-disabled="true">
          Volver al inicio
        </span>
      ) : (
        <Link
          className="mt-6 block text-teal-800 underline underline-offset-4"
          to="/"
        >
          Volver al inicio
        </Link>
      )}
    </>
  );
}
function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}
