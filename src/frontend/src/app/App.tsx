import { useLayoutEffect, useRef, useState } from 'react';
import {
  Link,
  matchPath,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { AccessForm } from '@/features/auth/AccessForm';
import { AccessLayout } from '@/features/auth/AccessLayout';
import { useAccess } from '@/features/auth/useAccess';
import { useProfile } from '@/features/profile/useProfile';
import { profileMode } from '@/features/profile/api';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { useDocumentUpload } from '@/features/documents/useDocumentUpload';
import { DocumentsPage } from '@/features/documents/DocumentsPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import {
  useSeenNotifications,
  type SeenNotifications,
} from '@/features/dashboard/useSeenNotifications';
import { ExamsPage } from '@/features/exams/ExamsPage';
import { MedicationsPage } from '@/features/medications/MedicationsPage';
import { AppointmentsPage } from '@/features/appointments/AppointmentsPage';
import { appointmentsPath } from '@/features/appointments/api';
import { usePendingAppointment } from '@/features/appointments/usePendingAppointment';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { calendarPath } from '@/features/calendar/api';
import { usePendingCalendar } from '@/features/calendar/useCalendar';
import { HistoryPage } from '@/features/history/HistoryPage';
import { TreatmentHistoryPage } from '@/features/history/TreatmentHistoryPage';
import { useVisibility } from '@/features/profile/useVisibility';
import { VisibilityPage } from '@/features/profile/VisibilityPage';
import { useUsername } from '@/features/profile/useUsername';
import { UsernamePage } from '@/features/profile/UsernamePage';
import { useDiscovery } from '@/features/profile/useDiscovery';
import { DiscoveryPage } from '@/features/profile/DiscoveryPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SharingPage } from '@/features/sharing/SharingPage';
import { useHeaderSearch } from '@/features/profile/useHeaderSearch';
import { LandingPage } from '@/features/landing/LandingPage';
import { object } from '@/shared/http';
import { AdministrationPage } from '@/features/administration/AdministrationPage';
import {
  administrationPath,
  administrationSections,
} from '@/features/administration/api';

export function App() {
  const access = useAccess();
  const profile = useProfile(access);
  const upload = useDocumentUpload(access);
  const visibility = useVisibility(access);
  const username = useUsername(access);
  const discovery = useDiscovery(access);
  const headerSearch = useHeaderSearch(access);
  const appointment = usePendingAppointment(access.session);
  const calendar = usePendingCalendar(access.session);
  const seenNotifications = useSeenNotifications(access.session);
  const location = useLocation();
  const navigate = useNavigate();
  const [calendarSelection, setCalendarSelection] = useState<{
    key: number;
    owner: number;
    day: string;
    origin: string;
  } | null>(null);
  const calendarSequence = useRef(0);
  const matchesSelection =
    calendarSelection !== null &&
    location.pathname === calendarPath &&
    object(location.state) &&
    location.state.calendarSelectionKey === calendarSelection.key;
  const initialCalendarDay =
    matchesSelection &&
    access.session.kind === 'account' &&
    calendarSelection.owner === access.session.account.id
      ? calendarSelection.day
      : undefined;
  useLayoutEffect(() => {
    if (
      !calendarSelection ||
      (matchesSelection && access.session.kind === 'checking')
    )
      return;
    if (
      location.key === calendarSelection.origin &&
      access.session.kind === 'account' &&
      access.session.account.id === calendarSelection.owner
    )
      return;
    // El día ya se entregó en el montaje o se abandonó la navegación.
    queueMicrotask(() =>
      setCalendarSelection((current) =>
        current === calendarSelection ? null : current,
      ),
    );
  }, [access.session, calendarSelection, location.key, matchesSelection]);

  const openCalendarDate = (day: string) => {
    if (access.session.kind !== 'account' || access.busy) return;
    const key = ++calendarSequence.current;
    setCalendarSelection({
      key,
      owner: access.session.account.id,
      day,
      origin: location.key,
    });
    void navigate(calendarPath, { state: { calendarSelectionKey: key } });
  };
  const initialVisit = useRef(location.pathname === '/');
  useLayoutEffect(() => {
    if (location.pathname !== '/') initialVisit.current = false;
  }, [location.pathname]);
  const routes = (
    <Routes>
      <Route
        path={administrationPath}
        element={<Navigate replace to={`${administrationPath}/cuentas`} />}
      />
      {administrationSections.map(({ path }) => (
        <Route
          key={path}
          path={`${administrationPath}/${path}`}
          element={
            access.session.kind === 'checking' ? (
              <Checking />
            ) : access.session.kind === 'error' ? (
              <SessionError
                message={access.session.message}
                retry={access.retry}
              />
            ) : access.session.kind === 'guest' ? (
              <Navigate replace to="/ingresar" />
            ) : access.session.account.can_administer ? (
              <AdministrationPage
                key={`${location.key}:${access.session.account.id}`}
                owner={access.session.account.id}
                section={path}
                access={access}
              />
            ) : (
              <div className="mt-6">
                <p role="alert">Tu cuenta no tiene acceso a Administración.</p>
                <Link
                  className="mt-3 inline-block text-teal-800 underline"
                  to="/inicio"
                >
                  Volver a Inicio
                </Link>
              </div>
            )
          }
        />
      ))}
      {['/perfil/usuario', '/perfiles', '/perfiles/:username'].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            access.session.kind === 'account' ? (
              path === '/perfil/usuario' ? (
                <UsernamePage controller={username} />
              ) : (
                <DiscoveryPage
                  controller={discovery}
                  onReturnToHeader={headerSearch.returnToHeader}
                />
              )
            ) : access.session.kind === 'checking' ? (
              <Checking />
            ) : access.session.kind === 'error' ? (
              <SessionError
                message={access.session.message}
                retry={access.retry}
              />
            ) : (
              <Navigate replace to="/ingresar" />
            )
          }
        />
      ))}
      {['/perfil/visibilidad', '/perfil/visibilidad/vista-previa'].map(
        (path) => (
          <Route
            key={path}
            path={path}
            element={
              access.session.kind === 'account' ? (
                <VisibilityPage controller={visibility} busy={access.busy} />
              ) : access.session.kind === 'checking' ? (
                <Checking />
              ) : access.session.kind === 'error' ? (
                <SessionError
                  message={access.session.message}
                  retry={access.retry}
                />
              ) : (
                <Navigate replace to="/ingresar" />
              )
            }
          />
        ),
      )}
      <Route path="/" element={<LandingPage initialVisit={initialVisit} />} />
      <Route
        path="/ingresar"
        element={
          <SessionPage
            access={access}
            profile={profile}
            upload={upload}
            headerSearch={headerSearch}
            page="login"
          />
        }
      />
      <Route
        path="/registro"
        element={
          <SessionPage
            access={access}
            profile={profile}
            upload={upload}
            headerSearch={headerSearch}
            page="register"
          />
        }
      />
      <Route
        path="/inicio"
        element={
          <SessionPage
            access={access}
            profile={profile}
            upload={upload}
            headerSearch={headerSearch}
            page="home"
            openCalendarDate={openCalendarDate}
            seenNotifications={seenNotifications}
          />
        }
      />
      {['/perfil', '/perfil/configuracion', '/perfil/editar/:section'].map(
        (path) => (
          <Route
            key={path}
            path={path}
            element={
              <SessionPage
                access={access}
                profile={profile}
                upload={upload}
                headerSearch={headerSearch}
                page="profile"
              />
            }
          />
        ),
      )}
      {(
        [
          '/documentos/:documentId/compartir',
          '/documentos/recibidos',
          '/documentos/recibidos/:accessId',
        ] as const
      ).map((path, index) => (
        <Route
          key={path}
          path={path}
          element={
            access.session.kind === 'account' ? (
              <SharingPage
                key={`${location.key}:${access.session.account.id}`}
                access={access}
                mode={
                  index === 0
                    ? 'manage'
                    : index === 1
                      ? 'received'
                      : 'received-detail'
                }
              />
            ) : access.session.kind === 'checking' ? (
              <Checking />
            ) : access.session.kind === 'error' ? (
              <SessionError
                message={access.session.message}
                retry={access.retry}
              />
            ) : (
              <Navigate replace to="/ingresar" />
            )
          }
        />
      ))}
      <Route
        path={appointmentsPath}
        element={
          access.session.kind === 'account' ? (
            <AppointmentsPage
              key={`${location.key}:${access.session.account.id}`}
              access={access}
              pending={appointment}
            />
          ) : access.session.kind === 'checking' ? (
            <Checking />
          ) : access.session.kind === 'error' ? (
            <SessionError
              message={access.session.message}
              retry={access.retry}
            />
          ) : (
            <Navigate replace to="/ingresar" />
          )
        }
      />
      <Route
        path={calendarPath}
        element={
          access.session.kind === 'account' ? (
            <CalendarPage
              key={`${location.key}:${access.session.account.id}`}
              access={access}
              owner={access.session.account.id}
              pending={calendar}
              initialDay={initialCalendarDay}
            />
          ) : access.session.kind === 'checking' ? (
            <Checking />
          ) : access.session.kind === 'error' ? (
            <SessionError
              message={access.session.message}
              retry={access.retry}
            />
          ) : (
            <Navigate replace to="/ingresar" />
          )
        }
      />
      {[
        '/informes/propios',
        '/informes/propios/:reportId',
        '/informes/recibidos',
        '/informes/recibidos/:reportId',
        '/informes/nuevo',
      ].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            access.session.kind === 'account' ? (
              <ReportsPage
                key={`${location.key}:${access.session.account.id}`}
                access={access}
                group={path.includes('recibidos') ? 'received' : 'own'}
                creating={path === '/informes/nuevo'}
              />
            ) : access.session.kind === 'checking' ? (
              <Checking />
            ) : access.session.kind === 'error' ? (
              <SessionError
                message={access.session.message}
                retry={access.retry}
              />
            ) : (
              <Navigate replace to="/ingresar" />
            )
          }
        />
      ))}
      {(['list', 'upload', 'detail', 'review'] as const).map((mode) => (
        <Route
          key={mode}
          path={
            mode === 'list'
              ? '/documentos'
              : mode === 'upload'
                ? '/documentos/nuevo'
                : mode === 'review'
                  ? '/documentos/:documentId/revision'
                  : '/documentos/:documentId'
          }
          element={
            <SessionPage
              access={access}
              profile={profile}
              upload={upload}
              headerSearch={headerSearch}
              page={mode}
            />
          }
        />
      ))}
      {[
        '/examenes',
        '/medicamentos',
        '/historial',
        '/historial/cronologia',
        '/historial/sin-tratamiento',
        '/historial/tratamientos/:treatmentId',
        '/historial/documentos/:documentId/informes',
      ].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            <SessionPage
              access={access}
              profile={profile}
              upload={upload}
              headerSearch={headerSearch}
              page="history"
            />
          }
        />
      ))}
      <Route path="*" element={<NotFound busy={access.busy} />} />
    </Routes>
  );
  if (location.pathname === '/') return routes;
  if (
    access.session.kind === 'account' &&
    access.session.account.can_administer &&
    administrationSections.some(({ path }) =>
      matchPath(`${administrationPath}/${path}`, location.pathname),
    )
  )
    return routes;
  if (
    (matchPath('/informes/*', location.pathname) ||
      matchPath('/perfil/*', location.pathname) ||
      matchPath('/perfiles/*', location.pathname) ||
      location.pathname === '/inicio' ||
      matchPath('/historial/*', location.pathname) ||
      matchPath('/examenes', location.pathname) ||
      matchPath('/medicamentos', location.pathname) ||
      matchPath(appointmentsPath, location.pathname) ||
      matchPath(calendarPath, location.pathname) ||
      matchPath('/documentos/*', location.pathname)) &&
    access.session.kind === 'account'
  )
    return routes;
  if (
    matchPath('/ingresar', location.pathname) ||
    matchPath('/registro', location.pathname)
  )
    return <AccessLayout>{routes}</AccessLayout>;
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
        {routes}
      </section>
    </main>
  );
}

type Access = ReturnType<typeof useAccess>;
function SessionPage({
  access,
  profile,
  upload,
  headerSearch,
  page,
  openCalendarDate,
  seenNotifications,
}: {
  access: Access;
  profile: ReturnType<typeof useProfile>;
  upload: ReturnType<typeof useDocumentUpload>;
  headerSearch: ReturnType<typeof useHeaderSearch>;
} & (
  | {
      page: 'home';
      openCalendarDate: (day: string) => void;
      seenNotifications: SeenNotifications;
    }
  | {
      openCalendarDate?: never;
      seenNotifications?: never;
      page:
        | 'login'
        | 'register'
        | 'history'
        | 'profile'
        | 'list'
        | 'upload'
        | 'detail'
        | 'review';
    }
)) {
  const { session, busy, notice, mutate, retry } = access;
  const location = useLocation();
  if (session.kind === 'checking') return <Checking />;
  if (session.kind === 'error')
    return <SessionError message={session.message} retry={retry} />;
  if (page === 'history') {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    const key = `${location.key}:${session.account.id}`;
    if (matchPath('/examenes', location.pathname))
      return <ExamsPage key={key} access={access} />;
    if (matchPath('/medicamentos', location.pathname))
      return <MedicationsPage key={key} access={access} />;
    if (
      matchPath('/historial', location.pathname) &&
      new URLSearchParams(location.search).has('page')
    )
      return (
        <Navigate replace to={`/historial/cronologia${location.search}`} />
      );
    return matchPath('/historial/cronologia', location.pathname) ? (
      <HistoryPage key={key} access={access} />
    ) : (
      <TreatmentHistoryPage key={key} access={access} />
    );
  }
  if (
    page === 'list' ||
    page === 'upload' ||
    page === 'detail' ||
    page === 'review'
  ) {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    return (
      <DocumentsPage
        key={`${location.key}:${session.account.id}`}
        access={access}
        mode={page}
        upload={upload}
      />
    );
  }
  if (page === 'profile') {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    if (matchPath('/perfil/editar/treatments', location.pathname))
      return <Navigate replace to="/perfil" />;
    if (!profileMode(location.pathname)) return <NotFound busy={busy} />;
    return <ProfilePage controller={profile} logout={busy} />;
  }
  if (page === 'home') {
    if (session.kind !== 'account') return <Navigate replace to="/ingresar" />;
    return (
      <DashboardPage
        key={`${location.key}:${session.account.id}`}
        owner={session.account.id}
        email={session.account.email}
        canAdminister={session.account.can_administer === true}
        busy={busy}
        notice={notice}
        profile={profile}
        search={headerSearch}
        revalidateSession={retry}
        openCalendarDate={openCalendarDate}
        seenNotifications={seenNotifications}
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
