import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { useProfile } from '@/features/profile/useProfile';
import { assets } from './assets';
import {
  dashboardPresentation,
  formatUpdatedAt,
  type SummarySection,
} from './presentation';
import './dashboard.css';

const navigation = [
  { label: 'Inicio', icon: assets.home, to: '/inicio' },
  { label: 'Resumen · Mi perfil', icon: assets.summary, to: '/perfil' },
  { label: 'Historial médico', icon: assets.history, to: '/historial' },
  { label: 'Informes', icon: assets.documents, to: '/informes/propios' },
  { label: 'Exámenes', icon: assets.exams },
  { label: 'Documentos', icon: assets.documents, to: '/documentos' },
  { label: 'Medicamentos', icon: assets.medications },
  { label: 'Consultas', icon: assets.appointments },
  { label: 'Calendario', icon: assets.calendar },
  { label: 'Alergias y condiciones', icon: assets.allergies },
  { label: 'Configuración', icon: assets.settings },
];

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
  onNavigate,
}: {
  blocked: boolean;
  onNavigate?: () => void;
}) {
  return (
    <>
      <nav aria-label="Navegación principal">
        <ul>
          {navigation.map((item) => (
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

function Summary({ section }: { section: SummarySection }) {
  const updated = section.updatedAt ? formatUpdatedAt(section.updatedAt) : null;
  return (
    <section className="dashboard-summary-section" aria-label={section.title}>
      <h3>{section.title}</h3>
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
      {section.source === 'self_declared' && (
        <p className="dashboard-metadata">Declarado por ti</p>
      )}
      {updated && (
        <p className="dashboard-metadata">
          Actualización del dato declarado:{' '}
          <time dateTime={section.updatedAt ?? undefined}>{updated}</time>
        </p>
      )}
    </section>
  );
}

function FuturePanel({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`dashboard-panel dashboard-future ${className}`}
      aria-label={title}
    >
      <h2>{title}</h2>
      <div>
        <p className="dashboard-coming">Próximamente</p>
        <p className="dashboard-muted">{children}</p>
      </div>
    </section>
  );
}

export function DashboardPage({
  email,
  busy,
  notice,
  profile,
  logout,
}: {
  email: string;
  busy: boolean;
  notice: string;
  profile: ReturnType<typeof useProfile>;
  logout: () => Promise<void>;
}) {
  const blocked = busy || profile.blocked;
  const snapshot =
    !profile.loading && !profile.error ? profile.view?.profile : null;
  const presentation = snapshot ? dashboardPresentation(snapshot) : null;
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
    const media = window.matchMedia('(min-width: 1100px)');
    const previousOverflow = document.body.style.overflow;
    panel?.showModal();
    closeButton.current?.focus();
    document.body.style.overflow = 'hidden';
    const resize = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', resize);
    return () => {
      media.removeEventListener('change', resize);
      panel?.close();
      document.body.style.overflow = previousOverflow;
      if (button?.isConnected && !media.matches) button.focus();
      else if (title?.isConnected) title.focus();
    };
  }, [open]);

  return (
    <div className="dashboard medlink-visual">
      <header className="dashboard-header">
        <img className="dashboard-logo" src={assets.logo} alt="MEDLINK" />
        {blocked ? (
          <span className="dashboard-search" aria-disabled="true">
            Buscar perfiles
          </span>
        ) : (
          <Link className="dashboard-search" to="/perfiles">
            <span>Buscar perfiles</span>
            <img src={assets.search} alt="" />
          </Link>
        )}
        <div className="dashboard-header-future" aria-disabled="true">
          Ayuda<small>Próximamente</small>
        </div>
        <div className="dashboard-account">
          <ProfileLink blocked={blocked}>
            Mi cuenta <img src={assets.arrow} alt="" />
          </ProfileLink>
          <p>{email}</p>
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
        <div className="dashboard-header-future" aria-disabled="true">
          <img src={assets.notifications} alt="" />
          <span>Notificaciones</span>
          <small>Próximamente</small>
        </div>
      </header>
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <Navigation blocked={blocked} />
        </aside>
        <main className="dashboard-content" id="dashboard-content">
          <button
            ref={trigger}
            type="button"
            className="dashboard-menu"
            aria-expanded={open}
            aria-controls="dashboard-navigation"
            onClick={() => setOpen(true)}
          >
            Menú
          </button>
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
            {[
              {
                title: 'Documentos',
                icon: assets.documentsIndicator,
                color: 'documents',
              },
              {
                title: 'Exámenes',
                icon: assets.examsIndicator,
                color: 'exams',
              },
              {
                title: 'Medicamentos',
                icon: assets.medicationsIndicator,
                color: 'medications',
              },
              {
                title: 'Próxima consulta',
                icon: assets.appointmentsIndicator,
                color: 'appointments',
              },
            ].map((item) => (
              <article
                key={item.title}
                className={`dashboard-indicator ${item.color}`}
                aria-label={item.title}
              >
                <div className="dashboard-indicator-icon">
                  <img src={item.icon} alt="" />
                </div>
                <div>
                  <h2>{item.title}</h2>
                  {item.color === 'documents' ? (
                    <p className="dashboard-indicator-state">
                      {blocked ? (
                        <span aria-disabled="true">Ver documentos</span>
                      ) : (
                        <Link to="/documentos">Ver documentos</Link>
                      )}
                    </p>
                  ) : item.color === 'medications' ? (
                    <>
                      <p
                        className={
                          presentation?.medicationCount !== null && presentation
                            ? 'dashboard-count'
                            : 'dashboard-indicator-state'
                        }
                      >
                        {presentation
                          ? (presentation.medicationCount ??
                            presentation.medicationState)
                          : profile.error
                            ? 'No disponible'
                            : 'Cargando…'}
                      </p>
                      {presentation?.medicationCount !== null &&
                        presentation && (
                          <p className="dashboard-metadata">
                            Entradas declaradas
                          </p>
                        )}
                    </>
                  ) : (
                    <p className="dashboard-indicator-state">Próximamente</p>
                  )}
                </div>
              </article>
            ))}
          </section>
          <div className="dashboard-panels">
            <section
              className="dashboard-panel dashboard-health"
              aria-label="Resumen de salud"
            >
              <div className="dashboard-panel-heading">
                <h2>Resumen de salud</h2>
                <ProfileLink blocked={blocked}>Ver perfil completo</ProfileLink>
              </div>
              {presentation ? (
                <>
                  <div className="dashboard-summary-grid">
                    {presentation.sections.map((section) => (
                      <Summary key={section.title} section={section} />
                    ))}
                  </div>
                  {!presentation.reminder && (
                    <div className="dashboard-edit">
                      <ProfileLink blocked={blocked}>
                        Editar mi perfil
                      </ProfileLink>
                    </div>
                  )}
                </>
              ) : (
                <p className="dashboard-muted">
                  {profile.error
                    ? 'No se pudo consultar el resumen. Reintenta la lectura del perfil.'
                    : 'Esperando los antecedentes guardados.'}
                </p>
              )}
              <FuturePanel
                title="Exámenes recientes"
                className="dashboard-recent-exams"
              >
                Aquí podrás consultar tus exámenes cuando esta función esté
                disponible.
              </FuturePanel>
            </section>
            <div className="dashboard-right-panels">
              <FuturePanel title="Próximas consultas">
                La consulta de citas y el calendario aún no están disponibles.
              </FuturePanel>
              <FuturePanel title="Actividad reciente">
                Esta sección aún no está disponible.
              </FuturePanel>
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
        <Navigation blocked={blocked} onNavigate={() => setOpen(false)} />
      </dialog>
    </div>
  );
}
