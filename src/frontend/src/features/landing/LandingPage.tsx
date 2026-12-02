import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import medlinkLogo from '@/shared/assets/5328d.svg';
import '@/shared/visual.css';
import { LandingFeatures } from './LandingFeatures';
import { LandingIcon } from './LandingIcon';
import consultationPhoto from './assets/consulta.jpg';
import consultationPhotoSmall from './assets/consulta-900.jpg';
import './landing.css';

const scattered = [
  {
    icon: 'lab',
    title: 'Examen de sangre en un archivo adjunto',
    detail: '¿En qué correo quedó archivado?',
  },
  {
    icon: 'pill',
    title: 'Receta en papel',
    detail: 'Guardada en un cajón, lejos cuando la necesitas.',
  },
  {
    icon: 'document',
    title: 'Informe en una carpeta local',
    detail: 'Difícil de consultar fuera de casa.',
  },
] as const;

const organized = [
  {
    icon: 'folder',
    title: 'Un solo punto de consulta',
    detail: 'Exámenes, recetas e informes reunidos.',
  },
  {
    icon: 'calendar',
    title: 'Historial en orden cronológico',
    detail: 'Revisa tus antecedentes y consulta su origen.',
  },
  {
    icon: 'phone',
    title: 'Disponible desde tu teléfono',
    detail: 'Consulta tus documentos y comparte los que elijas.',
  },
] as const;

const steps = [
  {
    title: 'Crea tu cuenta',
    description:
      'Usa tu correo y una contraseña para abrir tu espacio personal.',
    icon: 'check',
    caption: 'Cuenta personal',
  },
  {
    title: 'Guarda un documento',
    description: 'Añade un examen, una receta o un informe en PDF, JPG o PNG.',
    icon: 'upload',
    caption: 'Desde tu móvil o computador',
  },
  {
    title: 'Organiza y consulta',
    description: 'Encuentra tus documentos y construye tu historia de salud.',
    icon: 'document',
    caption: 'Historial ordenado',
  },
] as const;

function Comparison() {
  return (
    <section
      className="landing-comparison landing-container"
      aria-labelledby="landing-problem"
    >
      <div className="landing-section-lead">
        <h2 id="landing-problem">
          Encontrar tus antecedentes debería ser más fácil.
        </h2>
        <p>
          Un examen en el correo, una receta en papel y un informe guardado en
          otra carpeta. MEDLINK te ayuda a reunir esa información y mantenerla
          organizada.
        </p>
      </div>
      <div className="landing-comparison-grid">
        <div className="landing-comparison-card landing-comparison-card--scattered">
          <h3>
            <span>
              <LandingIcon name="close" />
            </span>
            Información dispersa
          </h3>
          <ul>
            {scattered.map((entry) => (
              <li key={entry.title}>
                <LandingIcon name={entry.icon} />
                <div>
                  <strong>{entry.title}</strong>
                  <p>{entry.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="landing-comparison-result">
            Cuesta encontrar los antecedentes y ordenar lo que pasó.
          </p>
        </div>
        <div className="landing-comparison-card landing-comparison-card--organized">
          <h3>
            <span>
              <LandingIcon name="check" />
            </span>
            Reunido en MEDLINK
          </h3>
          <ul>
            {organized.map((entry) => (
              <li key={entry.title}>
                <LandingIcon name={entry.icon} />
                <div>
                  <strong>{entry.title}</strong>
                  <p>{entry.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="landing-comparison-result">
            Tus antecedentes quedan ordenados y disponibles cuando los
            necesites.
          </p>
        </div>
      </div>
    </section>
  );
}

function GettingStarted() {
  return (
    <section
      className="landing-start landing-container"
      aria-labelledby="como-funciona"
    >
      <div className="landing-section-lead">
        <h2 id="como-funciona" tabIndex={-1}>
          Empieza con tu primer documento
        </h2>
        <p>Reúne tus antecedentes en tres pasos.</p>
      </div>
      <ol className="landing-steps" role="list">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="landing-step-number" aria-hidden="true">
              {index + 1}
            </span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
            <span className="landing-step-caption">
              <LandingIcon name={step.icon} />
              {step.caption}
            </span>
          </li>
        ))}
      </ol>
      <Link className="landing-button landing-button--blue" to="/registro">
        Crear mi cuenta y comenzar <LandingIcon name="arrow" />
      </Link>
    </section>
  );
}

function InformationControl() {
  return (
    <section
      className="landing-control"
      aria-labelledby="landing-control-title"
    >
      <h2 id="landing-control-title">Tú decides qué compartes</h2>
      <p>
        Elige qué datos de tu resumen haces visibles y a quién autorizas a
        consultar documentos. Los aportes de otras personas requieren tu
        aceptación para incorporarse a tu historial.
      </p>
      <ul className="landing-feature-points">
        <li>
          <strong>Visibilidad del resumen.</strong> Tú seleccionas los datos que
          pueden ver otras cuentas.
        </li>
        <li>
          <strong>Acceso a documentos y aportes.</strong> Tú eliges a quién
          autorizas y qué permisos concedes.
        </li>
      </ul>
      <div className="landing-demo">
        <p className="landing-demo-label">Demostración</p>
        <ul className="landing-demo-list landing-control-list">
          <li>
            <div>
              <strong>Mostrar alergias en el perfil</strong>
              <span>Visible para usuarios con sesión.</span>
            </div>
            <span className="landing-demo-switch" aria-hidden="true" />
          </li>
          <li>
            <div>
              <strong>Permitir un aporte sobre un documento</strong>
              <span>Permiso activo para una cuenta autorizada.</span>
            </div>
            <span className="landing-demo-switch" aria-hidden="true" />
          </li>
        </ul>
        <div className="landing-contribution">
          <p className="landing-contribution-status">
            Aporte pendiente de una cuenta autorizada
          </p>
          <strong>Informe de seguimiento</strong>
          <p>El titular puede aceptar o rechazar el aporte.</p>
          <div className="landing-contribution-actions" aria-hidden="true">
            <span>Rechazar</span>
            <span>Aceptar</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage({
  initialVisit,
}: {
  initialVisit?: RefObject<boolean>;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousHash = useRef('');
  const { hash, key } = useLocation();

  useLayoutEffect(() => {
    document.title = 'Historial médico personal | MEDLINK';
  }, []);

  useLayoutEffect(() => {
    const fragment = ['#funcionalidades', '#como-funciona'].includes(hash)
      ? document.getElementById(hash.slice(1))
      : null;
    const focusHeading =
      initialVisit?.current === false || previousHash.current;
    previousHash.current = hash;

    if (fragment) {
      fragment.scrollIntoView?.();
      fragment.focus({ preventScroll: true });
      return;
    }

    const title = heading.current;
    if (!focusHeading || !title) return;
    title.focus({ preventScroll: true });
    // Atrás puede restaurar el desplazamiento después de montar la portada.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === title) {
        title.scrollIntoView?.({ block: 'center' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, initialVisit, key]);

  return (
    <div className="landing">
      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <img
            className="landing-hero-photo"
            src={consultationPhoto}
            srcSet={`${consultationPhotoSmall} 900w, ${consultationPhoto} 1600w`}
            sizes="100vw"
            width="1600"
            height="897"
            alt=""
            fetchPriority="high"
          />
          <div className="landing-hero-copy">
            <h1 id="landing-title" ref={heading} tabIndex={-1}>
              <img src={medlinkLogo} alt="MEDLINK" width="127" height="61" />
            </h1>
            <p>
              Guarda tus exámenes, recetas e informes en un solo lugar. Consulta
              tus antecedentes cuando los necesites y decide qué compartir y con
              quién.
            </p>
          </div>
          <div className="landing-hero-actions">
            <Link
              className="landing-button landing-button--blue"
              to="/registro"
            >
              Registrarse
            </Link>
            <Link
              className="landing-button landing-button--white"
              to="#funcionalidades"
            >
              Conocer MEDLINK
            </Link>
            <Link className="landing-text-link" to="/ingresar">
              Ya tengo cuenta
            </Link>
          </div>
        </section>
        <Comparison />
        <LandingFeatures />
        <GettingStarted />
        <div className="landing-bottom">
          <div className="landing-container">
            <InformationControl />
            <section
              className="landing-close"
              aria-labelledby="landing-close-title"
            >
              <h2 id="landing-close-title">
                Tu historia de salud merece estar organizada.
              </h2>
              <p>
                Empieza a reunir tus documentos y antecedentes en tu espacio
                personal de MEDLINK.
              </p>
              <div className="landing-close-actions">
                <Link
                  className="landing-button landing-button--white"
                  to="/registro"
                >
                  Registrarse
                </Link>
                <Link className="landing-text-link" to="/ingresar">
                  Iniciar sesión
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
      <footer className="landing-footer landing-container">
        <div className="landing-footer-top">
          <img src={medlinkLogo} alt="MEDLINK" width="127" height="61" />
          <Link className="landing-text-link" to="#como-funciona">
            ¿Cómo funciona?
          </Link>
        </div>
        <div className="landing-footer-bottom">
          <p>
            MEDLINK organiza antecedentes de salud. La atención y el diagnóstico
            corresponden a profesionales de salud. Los datos de las
            demostraciones son ficticios.
          </p>
          <p>© 2026 MEDLINK</p>
        </div>
      </footer>
    </div>
  );
}
