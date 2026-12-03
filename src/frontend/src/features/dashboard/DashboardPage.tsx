import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { useProfile } from '@/features/profile/useProfile';
import { DECLARED_TREATMENT_LABELS } from '@/features/profile/api';
import { ProfileAvatar } from '@/features/profile/ProfileAvatar';
import { assets } from './assets';
import { dashboardPresentation, type SummarySection } from './presentation';
import './dashboard.css';
import { HeaderSearch } from './HeaderSearch';
import type { useHeaderSearch } from '@/features/profile/useHeaderSearch';
import {
  useDashboardMedications,
  type MedicationSummaryState,
} from './useDashboardMedications';
import wellnessPerson from './assets/wellness-person.png';
import {
  appointmentDate,
  appointmentsPath,
  readAppointmentSummary,
} from '@/features/appointments/api';
import { useDashboardSummary } from './useDashboardSummary';
import { RecentActivityPanel, RecentExamsPanel } from './RecentPanels';
import { calendarPath } from '@/features/calendar/api';
import { NotificationBell } from './NotificationBell';
import type { SeenNotifications } from './useSeenNotifications';
import { administrationPath } from '@/features/administration/api';

const navigation = [
  { label: 'Inicio', icon: assets.home, to: '/inicio' },
  { label: 'Resumen · Mi perfil', icon: assets.summary, to: '/perfil' },
  { label: 'Historial médico', icon: assets.history, to: '/historial' },
  { label: 'Informes', icon: assets.documents, to: '/informes/propios' },
  { label: 'Exámenes', icon: assets.exams, to: '/examenes' },
  { label: 'Documentos', icon: assets.documents, to: '/documentos' },
  { label: 'Medicamentos', icon: assets.medications, to: '/medicamentos' },
  { label: 'Consultas', icon: assets.appointments, to: appointmentsPath },
  { label: 'Calendario', icon: assets.calendar, to: calendarPath },
  { label: 'Alergias y condiciones', icon: assets.allergies },
  { label: 'Configuración', icon: assets.settings },
];

const indicators = [
  {
    title: 'Documentos',
    icon: assets.documentsIndicator,
    color: 'documents',
    to: '/documentos',
  },
  {
    title: 'Exámenes',
    icon: assets.examsIndicator,
    color: 'exams',
    to: '/examenes',
  },
  {
    title: DECLARED_TREATMENT_LABELS.medications,
    icon: assets.medicationsIndicator,
    color: 'medications',
    to: '/medicamentos',
  },
  {
    title: 'Próxima consulta',
    icon: assets.appointmentsIndicator,
    color: 'appointments',
    to: appointmentsPath,
  },
] as const;

function ProfileLink({
  blocked,
  children,
  configure = false,
}: {
  blocked: boolean;
  configure?: boolean;
  children: ReactNode;
}) {
  return blocked ? (
    <span aria-disabled="true">{children}</span>
  ) : (
    <Link to={configure ? '/perfil/configuracion' : '/perfil'}>{children}</Link>
  );
}

function Navigation({
  blocked,
  canAdminister,
  onNavigate,
}: {
  blocked: boolean;
  canAdminister: boolean;
  onNavigate?: () => void;
}) {
  return (
    <>
      <nav aria-label="Navegación principal">
        <ul>
          {(canAdminister
            ? [
                ...navigation,
                {
                  label: 'Administración',
                  icon: assets.settings,
                  to: administrationPath,
                },
              ]
            : navigation
          ).map((item) => (
            <li key={item.label}>
              {item.to && !blocked ? (
                <Link
                  to={item.to}
                  aria-current={item.to === '/inicio' ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  <img src={item.icon} alt="" />
                  {item.label}
                </Link>
              ) : (
                <span aria-disabled="true">
                  <img src={item.icon} alt="" />
                  <span>
                    {item.label}
                    {!item.to && <small>Próximamente</small>}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className="dashboard-help" aria-disabled="true">
        <img src={assets.help} alt="" />
        <div>
          <strong>¿Necesitas ayuda?</strong>
          <p>Centro de ayuda</p>
          <small>Próximamente</small>
        </div>
      </div>
    </>
  );
}

const summaryIcons: Record<string, { tone: string; shape: ReactNode }> = {
  'Resumen de salud': {
    tone: 'health',
    shape: <path d="M2 12h5l3-8 4 16 3-8h5" />,
  },
  Condiciones: {
    tone: 'conditions',
    shape: (
      <>
        <path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 0 9 8 15 8-6 12-11 8-15Z" />
        <path d="M3 12h5l2-4 3 8 2-4h6" />
      </>
    ),
  },
  Alergias: {
    tone: 'allergies',
    shape: (
      <>
        <path d="M9 6a3 3 0 0 1 6 0 3 3 0 0 1 5 3 3 3 0 0 1 0 6 3 3 0 0 1-5 3 3 3 0 0 1-6 0 3 3 0 0 1-5-3 3 3 0 0 1 0-6 3 3 0 0 1 5-3Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  [DECLARED_TREATMENT_LABELS.medications]: {
    tone: 'medications',
    shape: (
      <path
        d="m8 20 12-12a5.7 5.7 0 0 0-8-8L0 12a5.7 5.7 0 0 0 8 8ZM6 6l8 8"
        transform="translate(2 2) scale(.83)"
      />
    ),
  },
  [DECLARED_TREATMENT_LABELS.therapies]: {
    tone: 'therapies',
    shape: (
      <path d="M20 4C10 3 4 7 4 13a7 7 0 0 0 7 7c6 0 10-6 9-16ZM4 21 16 9" />
    ),
  },
  'Grupo sanguíneo': {
    tone: 'blood',
    shape: (
      <path d="M12 3c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12ZM8 15a4 4 0 0 0 4 4" />
    ),
  },
};

function SummaryIcon({ title }: { title: string }) {
  const icon = summaryIcons[title];
  if (!icon) return null;
  return (
    <span className={`dashboard-summary-icon ${icon.tone}`} aria-hidden="true">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {icon.shape}
      </svg>
    </span>
  );
}

function Summary({ section }: { section: SummarySection }) {
  return (
    <section className="dashboard-summary-section" aria-label={section.title}>
      <h3>
        <SummaryIcon title={section.title} />
        {section.title}
      </h3>
      {section.state === 'provided' ? (
        <ul>
          {section.entries.map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ul>
      ) : (
        <p>{section.message}</p>
      )}
      {section.remaining > 0 && (
        <p className="dashboard-muted">{section.remaining} más en tu perfil.</p>
      )}
    </section>
  );
}

function medicationIndicator(summary: MedicationSummaryState) {
  if (summary.kind === 'loading') return 'Cargando…';
  if (summary.kind === 'error') return 'No disponible';
  if (summary.data.state === 'unknown') return 'Desconocido';
  if (summary.data.state === 'unanswered') return 'Sin responder';
  return summary.data.count;
}

function DashboardMedicationSummary({
  summary,
  retry,
}: {
  summary: MedicationSummaryState;
  retry: () => void;
}) {
  const title = DECLARED_TREATMENT_LABELS.medications;
  return (
    <section className="dashboard-summary-section" aria-label={title}>
      <h3>
        <SummaryIcon title={title} />
        {title}
      </h3>
      {summary.kind === 'loading' ? (
        <p role="status">Cargando medicamentos…</p>
      ) : summary.kind === 'error' ? (
        <>
          <p role="alert">No se pudieron consultar los medicamentos.</p>
          <button type="button" onClick={retry}>
            Consultar medicamentos de nuevo
          </button>
        </>
      ) : summary.data.state === 'provided' ? (
        <>
          <ul>
            {summary.data.names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          {summary.data.count > summary.data.names.length && (
            <p className="dashboard-muted">
              {summary.data.count - summary.data.names.length} más
            </p>
          )}
        </>
      ) : (
        <p>
          {summary.data.state === 'none'
            ? 'Declaras no tomar medicamentos.'
            : medicationIndicator(summary)}
        </p>
      )}
    </section>
  );
}

export function DashboardPage({
  owner,
  email,
  canAdminister = false,
  busy,
  notice,
  profile,
  search,
  revalidateSession,
  openCalendarDate,
  seenNotifications,
  logout,
}: {
  owner: number;
  email: string;
  canAdminister?: boolean;
  busy: boolean;
  notice: string;
  profile: ReturnType<typeof useProfile>;
  search: ReturnType<typeof useHeaderSearch>;
  revalidateSession: () => void;
  openCalendarDate: (day: string) => void;
  seenNotifications: SeenNotifications;
  logout: () => Promise<void>;
}) {
  const blocked = busy || profile.blocked;
  const snapshot =
    !profile.loading && !profile.error ? profile.view?.profile : null;
  const presentation = snapshot ? dashboardPresentation(snapshot) : null;
  const { summary: medications, retry: retryMedications } =
    useDashboardMedications(revalidateSession);
  const medicationCountOrState = medicationIndicator(medications);
  const { summary: appointments, retry: retryAppointments } =
    useDashboardSummary(readAppointmentSummary, revalidateSession);
  const nextAppointment =
    appointments.kind === 'ready' ? appointments.data[0] : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const errorSummary = useRef<HTMLParagraphElement>(null);
  const mounted = useRef(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    mounted.current = true;
    document.title = 'Inicio | MEDLINK';
    heading.current?.focus({ preventScroll: true });
    return () => {
      mounted.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const panel = dialog.current;
    const button = trigger.current;
    const title = heading.current;
    const previousOverflow = document.body.style.overflow;
    panel?.showModal();
    closeButton.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      panel?.close();
      document.body.style.overflow = previousOverflow;
      if (button?.isConnected) button.focus();
      else if (title?.isConnected) title.focus();
    };
  }, [open]);

  return (
    <div className="dashboard medlink-visual">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <button
            ref={trigger}
            type="button"
            className="dashboard-menu"
            aria-label="Menú"
            aria-haspopup="dialog"
            title="Abrir menú de navegación"
            aria-expanded={open}
            aria-controls="dashboard-navigation"
            onClick={() => setOpen(true)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <img className="dashboard-logo" src={assets.logo} alt="MEDLINK" />
        </div>
        <HeaderSearch search={search} blocked={blocked} />
        <div className="dashboard-header-actions">
          <div className="dashboard-header-future" aria-disabled="true">
            Ayuda<small>Próximamente</small>
          </div>
          <div className="dashboard-header-primary-actions">
            {!busy && (
              <NotificationBell
                owner={owner}
                revalidateSession={revalidateSession}
                openCalendarDate={openCalendarDate}
                seen={seenNotifications}
              />
            )}
            <div className="dashboard-account">
              {blocked ? (
                <span className="dashboard-avatar" aria-disabled="true">
                  <ProfileAvatar
                    avatar={snapshot?.avatar.data.avatar ?? 'default'}
                    size={
                      snapshot?.avatar.data.avatar &&
                      snapshot.avatar.data.avatar !== 'default'
                        ? 40
                        : 26
                    }
                  />
                  <span className="sr-only">Mi perfil</span>
                </span>
              ) : (
                <Link
                  className="dashboard-avatar"
                  to="/perfil"
                  aria-label="Mi perfil"
                  aria-describedby="dashboard-account-email"
                  title="Mi perfil"
                >
                  <ProfileAvatar
                    avatar={snapshot?.avatar.data.avatar ?? 'default'}
                    size={
                      snapshot?.avatar.data.avatar &&
                      snapshot.avatar.data.avatar !== 'default'
                        ? 40
                        : 26
                    }
                  />
                </Link>
              )}
              <span className="sr-only" id="dashboard-account-email">
                {email}
              </span>
              <button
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
                    queueMicrotask(() => errorSummary.current?.focus());
                  });
                }}
              >
                {busy ? 'Procesando…' : 'Cerrar sesión'}
              </button>
            </div>
          </div>
        </div>
      </header>
      <div className="dashboard-layout">
        <main className="dashboard-content" id="dashboard-content">
          <h1 ref={heading} tabIndex={-1}>
            {presentation?.greeting ?? '¡Hola!'}
          </h1>
          {notice && (
            <p role="status" className="notice">
              {notice}
            </p>
          )}
          <p
            ref={errorSummary}
            tabIndex={-1}
            role={error ? 'alert' : undefined}
            className={error ? 'notice error' : 'sr-only'}
          >
            {error}
          </p>
          {profile.error && (
            <div className="notice error">
              <p role="alert">{profile.error}</p>
              <button
                className="secondary mt-3"
                disabled={busy}
                onClick={profile.retry}
              >
                Consultar perfil de nuevo
              </button>
              {!profile.view?.profile.offered_at && (
                <button
                  className="secondary mt-3"
                  disabled={busy}
                  onClick={profile.retryOffer}
                >
                  Reintentar ofrecimiento
                </button>
              )}
            </div>
          )}
          {!presentation && !profile.error && (
            <p role="status" className="dashboard-loading">
              Cargando tu perfil…
            </p>
          )}
          {presentation?.reminder && (
            <section
              className="dashboard-reminder"
              aria-label="Perfil incompleto"
            >
              <div>
                <h2>{presentation.reminder}</h2>
                <p>Puedes completarlo cuando quieras.</p>
              </div>
              <ProfileLink blocked={blocked} configure>
                Configurar o retomar perfil
              </ProfileLink>
            </section>
          )}
          <section className="dashboard-indicators" aria-label="Indicadores">
            {indicators.map((item) => {
              const { to } = item;
              const className = `dashboard-indicator dashboard-indicator--${item.color}`;
              const titleId = `dashboard-indicator-${item.color}`;
              const content = (
                <>
                  <div className="dashboard-indicator-icon">
                    <img src={item.icon} alt="" />
                  </div>
                  <div>
                    <h2 id={titleId}>{item.title}</h2>
                    {item.color === 'medications' && (
                      <>
                        <p
                          className={
                            typeof medicationCountOrState === 'number'
                              ? 'dashboard-count'
                              : 'dashboard-indicator-state'
                          }
                        >
                          {medicationCountOrState}
                        </p>
                        {typeof medicationCountOrState === 'number' && (
                          <p className="dashboard-metadata">
                            Medicamentos en el resumen
                          </p>
                        )}
                      </>
                    )}
                    {item.color === 'appointments' && (
                      <>
                        <p className="dashboard-indicator-state">
                          {appointments.kind === 'loading'
                            ? 'Consultando…'
                            : appointments.kind === 'error'
                              ? 'Agenda no disponible'
                              : (nextAppointment?.title ??
                                'Sin próximas consultas')}
                        </p>
                        {nextAppointment && (
                          <p className="dashboard-metadata">
                            {appointmentDate(nextAppointment)}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </>
              );

              return to && !blocked ? (
                <Link
                  key={item.color}
                  to={to}
                  className={className}
                  aria-labelledby={titleId}
                >
                  {content}
                </Link>
              ) : (
                <article
                  key={item.color}
                  className={className}
                  aria-labelledby={titleId}
                  aria-disabled={to ? true : undefined}
                >
                  {content}
                </article>
              );
            })}
          </section>
          <div className="dashboard-panels">
            <section
              className="dashboard-panel dashboard-health"
              aria-label="Resumen de salud"
            >
              <div className="dashboard-panel-heading">
                <h2 className="dashboard-health-title">
                  <SummaryIcon title="Resumen de salud" />
                  Resumen de salud
                </h2>
                <ProfileLink blocked={blocked}>Ver perfil completo</ProfileLink>
              </div>
              <div className="dashboard-summary-grid">
                {presentation?.sections.slice(0, 2).map((section) => (
                  <Summary key={section.title} section={section} />
                ))}
                <DashboardMedicationSummary
                  summary={medications}
                  retry={retryMedications}
                />
                {presentation?.sections.slice(2).map((section) => (
                  <Summary key={section.title} section={section} />
                ))}
                {presentation && (
                  <aside
                    className="dashboard-wellness"
                    aria-labelledby="dashboard-wellness-title"
                  >
                    <div>
                      <h3 id="dashboard-wellness-title">
                        Tu bienestar, paso a paso
                      </h3>
                      <p>
                        Reúne tu información de salud y tenla a mano para tu
                        próxima consulta.
                      </p>
                    </div>
                    <img
                      src={wellnessPerson}
                      alt=""
                      width="112"
                      height="112"
                      loading="lazy"
                      decoding="async"
                    />
                  </aside>
                )}
              </div>
              {presentation ? (
                !presentation.reminder && (
                  <div className="dashboard-edit">
                    <ProfileLink blocked={blocked}>
                      Editar mi perfil
                    </ProfileLink>
                  </div>
                )
              ) : (
                <p className="dashboard-muted">
                  {profile.error
                    ? 'No se pudo consultar el resumen. Reintenta la lectura del perfil.'
                    : 'Esperando los antecedentes guardados.'}
                </p>
              )}
              <RecentExamsPanel
                blocked={blocked}
                revalidateSession={revalidateSession}
              />
            </section>
            <div className="dashboard-right-panels">
              <section
                className="dashboard-panel dashboard-appointments"
                aria-labelledby="dashboard-appointments-title"
              >
                <h2 id="dashboard-appointments-title">Próximas consultas</h2>
                {appointments.kind === 'loading' ? (
                  <p role="status" className="dashboard-muted">
                    Consultando agenda…
                  </p>
                ) : appointments.kind === 'error' ? (
                  <>
                    <p role="alert" className="dashboard-muted">
                      No se pudo consultar tu agenda.
                    </p>
                    <button
                      type="button"
                      className="dashboard-retry"
                      disabled={blocked}
                      onClick={retryAppointments}
                    >
                      Consultar de nuevo
                    </button>
                  </>
                ) : appointments.data.length ? (
                  <ul>
                    {appointments.data.map((appointment) => (
                      <li key={appointment.id}>
                        <strong>{appointment.title}</strong>
                        <p className="dashboard-muted">
                          {appointmentDate(appointment)} (
                          {appointment.time_zone})
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="dashboard-muted">
                    Todavía no tienes próximas consultas.
                  </p>
                )}
                {!blocked && (
                  <Link
                    to={appointmentsPath}
                    className="dashboard-appointments-link"
                  >
                    {appointments.kind === 'ready' && !appointments.data.length
                      ? 'Anotar una consulta'
                      : 'Ver agenda'}
                  </Link>
                )}
              </section>
              <RecentActivityPanel
                blocked={blocked}
                revalidateSession={revalidateSession}
              />
            </div>
          </div>
        </main>
      </div>
      <dialog
        ref={dialog}
        id="dashboard-navigation"
        className="dashboard-mobile-navigation"
        aria-labelledby="dashboard-menu-title"
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href]',
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            setOpen(false);
        }}
        onClose={(event) => {
          if (!event.currentTarget.open) setOpen(false);
        }}
      >
        <div className="dashboard-mobile-heading">
          <h2 id="dashboard-menu-title">Menú de MEDLINK</h2>
          <button
            ref={closeButton}
            type="button"
            onClick={() => setOpen(false)}
          >
            Cerrar menú
          </button>
        </div>
        <Navigation
          blocked={blocked}
          canAdminister={canAdminister}
          onNavigate={() => setOpen(false)}
        />
      </dialog>
    </div>
  );
}
