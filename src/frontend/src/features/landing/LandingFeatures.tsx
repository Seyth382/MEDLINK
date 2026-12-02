import {
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { LandingIcon } from './LandingIcon';
import documentsMascot from './assets/mascota-documentos.webp';
import greetingMascot from './assets/mascota-saludo.webp';

const features = [
  {
    id: 'documentos',
    name: 'Organiza tus documentos',
    icon: 'folder',
    description:
      'Guarda exámenes, recetas e informes en un solo lugar y vuelve a consultarlos cuando los necesites.',
    points: [
      'Archivos PDF, JPG y PNG.',
      'Categorías para exámenes, recetas, informes y otros documentos.',
      'Consulta y descarga de los originales.',
    ],
    preview: [
      ['Resonancia magnética lumbar', '18 oct 2026 · PDF'],
      ['Receta de control', '1 sep 2026 · JPG'],
      ['Perfil lipídico completo', '22 jun 2026 · PDF'],
    ],
  },
  {
    id: 'historial',
    name: 'Consulta tu historia',
    icon: 'history',
    description:
      'Revisa tus antecedentes en orden cronológico y vuelve al documento que dio origen a cada resultado.',
    points: [
      'Una cronología para recorrer tus antecedentes.',
      'Resultados revisados vinculados a sus documentos.',
      'Tratamientos para agrupar eventos relacionados.',
    ],
    preview: [
      ['Hemograma de control', '18 oct 2026 · Examen'],
      ['Informe de seguimiento', '1 sep 2026 · Aporte aceptado'],
      ['Perfil lipídico', '22 jun 2026 · Examen'],
    ],
  },
  {
    id: 'resumen',
    name: 'Resumen de salud',
    icon: 'document',
    description:
      'Ten a mano los datos principales que has registrado sobre tu salud y decide cuáles mostrar en tu perfil.',
    points: [
      'Alergias y condiciones de salud.',
      'Medicamentos y otros tratamientos.',
      'Grupo sanguíneo, si lo registras.',
    ],
    preview: [
      ['Alergias', 'Polen'],
      ['Condiciones de salud', 'Asma'],
      ['Grupo sanguíneo', 'O positivo'],
    ],
  },
  {
    id: 'compartir',
    name: 'Comparte con autorización',
    icon: 'check',
    description:
      'Elige con qué cuentas compartir un documento y revisa los informes que otras personas propongan para tu historial.',
    points: [
      'Acceso al documento que seleccionas.',
      'Permiso específico para que otra persona pueda aportar un informe.',
      'El titular decide qué aportes incorpora a su historial.',
    ],
    preview: [
      ['Perfil lipídico', 'Consulta autorizada'],
      ['Informe de seguimiento', 'Pendiente de revisión'],
      ['Informe de control', 'Aceptado por el titular'],
    ],
  },
] as const;

function FeatureContent({
  feature,
  active,
}: {
  feature: (typeof features)[number];
  active: boolean;
}) {
  return (
    <>
      <div className="landing-feature-heading">
        <div className="landing-feature-copy">
          <LandingIcon name={feature.icon} />
          <h3 id={active ? 'landing-feature-title' : undefined}>
            {feature.name}
          </h3>
          <p>{feature.description}</p>
          <ul className="landing-feature-points">
            {feature.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        {feature.id === 'documentos' && (
          <img
            className="landing-feature-mascot"
            src={documentsMascot}
            alt="Mascota de MEDLINK con una carpeta"
            width="480"
            height="525"
            loading="lazy"
          />
        )}
      </div>
      <div className="landing-demo">
        <p className="landing-demo-label">Demostración</p>
        {feature.id === 'documentos' && (
          <ul
            className="landing-demo-categories"
            aria-label="Categorías de ejemplo"
          >
            <li>Todos</li>
            <li>Exámenes</li>
            <li>Recetas</li>
            <li>Informes</li>
          </ul>
        )}
        <ul className="landing-demo-list">
          {feature.preview.map(([title, detail]) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

type CarouselState = {
  index: number;
  previous: number | null;
  direction: -1 | 1;
  revision: number;
};

type TouchOrigin = { id: number; x: number; y: number };
const allowsMotion = '(prefers-reduced-motion: no-preference)';

export function LandingFeatures() {
  const [carousel, setCarousel] = useState<CarouselState>({
    index: 0,
    previous: null,
    direction: 1,
    revision: 0,
  });
  const { index: selected, previous, direction, revision } = carousel;
  const touch = useRef<TouchOrigin | null>(null);
  const feature = features[selected];

  useEffect(() => {
    function cancelOnAdditionalTouch(event: PointerEvent) {
      if (event.pointerType === 'touch' && !event.isPrimary) {
        touch.current = null;
      }
    }

    // El segundo dedo también puede empezar fuera de la tarjeta.
    document.addEventListener('pointerdown', cancelOnAdditionalTouch, true);
    return () =>
      document.removeEventListener(
        'pointerdown',
        cancelOnAdditionalTouch,
        true,
      );
  }, []);

  useEffect(() => {
    const preference = window.matchMedia?.(allowsMotion);
    if (!preference) return;

    function finishWhenReduced(event: MediaQueryListEvent) {
      if (!event.matches) {
        setCarousel((current) =>
          current.previous === null ? current : { ...current, previous: null },
        );
      }
    }

    preference.addEventListener('change', finishWhenReduced);
    return () => preference.removeEventListener('change', finishWhenReduced);
  }, []);

  function move(direction: -1 | 1) {
    const animate = window.matchMedia?.(allowsMotion).matches;
    setCarousel(({ index, revision }) => ({
      index: (index + direction + features.length) % features.length,
      previous: animate ? index : null,
      direction,
      revision: revision + 1,
    }));
  }

  function finishTransition(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    setCarousel((current) =>
      current.revision === revision ? { ...current, previous: null } : current,
    );
  }

  function navigateWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }

    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function startSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function clearSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    if (touch.current?.id === event.pointerId) touch.current = null;
  }

  function finishSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    const origin = touch.current;
    if (origin?.id !== event.pointerId) return;

    touch.current = null;
    const x = event.clientX - origin.x;
    const y = event.clientY - origin.y;
    if (Math.abs(x) >= 48 && Math.abs(x) >= 1.5 * Math.abs(y)) {
      move(x < 0 ? 1 : -1);
    }
  }

  return (
    <section
      className="landing-features"
      aria-labelledby="funcionalidades"
      aria-roledescription="carrusel"
    >
      <div className="landing-container">
        <div className="landing-section-lead landing-features-lead">
          <h2 id="funcionalidades" tabIndex={-1}>
            ¿Qué puedes hacer con MEDLINK?
          </h2>
          <div className="landing-mascot-intro">
            <img
              src={greetingMascot}
              alt="Mascota de MEDLINK saludando"
              width="480"
              height="525"
              loading="lazy"
            />
            <p>
              ¡Hola! En MEDLINK puedes guardar tus exámenes, recetas e informes,
              consultarlos cuando los necesites y decidir con quién
              compartirlos.
            </p>
          </div>
        </div>
        <div className="landing-carousel-stage">
          <button
            type="button"
            className="landing-carousel-arrow landing-carousel-prev"
            aria-label="Anterior"
            aria-controls="landing-feature-panel"
            onClick={() => move(-1)}
            onKeyDown={navigateWithKeys}
          >
            <LandingIcon name="chevron" />
          </button>
          <button
            type="button"
            className="landing-carousel-arrow landing-carousel-next"
            aria-label="Siguiente"
            aria-controls="landing-feature-panel"
            onClick={() => move(1)}
            onKeyDown={navigateWithKeys}
          >
            <LandingIcon name="chevron" />
          </button>
          <p className="sr-only" role="status">
            {selected + 1} de {features.length}. {feature.name}
          </p>
          <div
            className="landing-feature-panel"
            id="landing-feature-panel"
            role="group"
            aria-roledescription="diapositiva"
            aria-labelledby="landing-feature-title"
            onPointerDown={startSwipe}
            onPointerUp={finishSwipe}
            onPointerCancel={clearSwipe}
            onLostPointerCapture={clearSwipe}
          >
            <div
              className="landing-slide-viewport"
              data-direction={direction === 1 ? 'next' : 'previous'}
            >
              {previous !== null && (
                <div
                  key={'out-' + revision}
                  className="landing-slide-outgoing"
                  aria-hidden="true"
                  inert
                >
                  <FeatureContent feature={features[previous]} active={false} />
                </div>
              )}
              <div
                key={revision}
                className="landing-slide-current"
                data-animating={previous !== null}
                onAnimationEnd={finishTransition}
              >
                <FeatureContent feature={feature} active />
              </div>
            </div>
            <div className="landing-carousel-indicators" aria-hidden="true">
              {features.map((item, index) => (
                <span key={item.id} data-active={selected === index} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
