import { useLayoutEffect, useRef } from 'react';
import logo from '@/shared/assets/5328d.svg';
import { DECLARED_TREATMENT_LABELS } from './api';
import { VisibleHealth } from './VisibleHealth';
import { VISIBILITY_KEYS, type VisibilityKey } from './visibilityApi';
import type { useVisibility } from './useVisibility';
import './profile.css';

const LABELS: Record<VisibilityKey, string> = {
  allergies: 'Alergias',
  conditions: 'Condiciones de salud',
  ...DECLARED_TREATMENT_LABELS,
  blood: 'Grupo sanguíneo',
};

export function VisibilityPage({
  controller,
  busy,
}: {
  controller: ReturnType<typeof useVisibility>;
  busy: boolean;
}) {
  const { view, mode, loading, error, notice, blocked, dirty, go } = controller;
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const title = view?.decision
    ? 'Tienes cambios sin guardar'
    : mode === 'preview'
      ? 'Vista previa del resumen de salud'
      : 'Visibilidad del resumen de salud';
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus();
  }, [title, loading]);
  useLayoutEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);
  return (
    <div className="medlink-visual profile-shell">
      <header className="profile-header">
        <button
          onClick={() => go('/inicio')}
          disabled={blocked}
          aria-label="MEDLINK · Volver al inicio"
        >
          <img src={logo} alt="MEDLINK" />
        </button>
        <nav aria-label="Navegación principal">
          <button disabled={blocked} onClick={() => go('/inicio')}>
            Inicio
          </button>
          <button disabled={blocked} onClick={() => go('/perfil')}>
            Mi perfil
          </button>
          <button disabled={blocked} onClick={() => go('logout')}>
            Cerrar sesión
          </button>
        </nav>
      </header>
      <main className="profile-content">
        <p className="profile-eyebrow">
          TU RESUMEN DE SALUD · TÚ ELIGES QUÉ MOSTRAR
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p className="profile-intro">
          Otras cuentas con sesión pueden consultar tu perfil si tienes un
          usuario vigente. Estos controles determinan qué salud pueden ver.
        </p>
        {error && (
          <p ref={alert} tabIndex={-1} role="alert" className="notice error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        {blocked && (
          <div className="notice">
            <p role="status">
              Operación pendiente. Consulta el estado guardado para resolver un
              resultado incierto; no se reenviará el guardado.
            </p>
            <button
              className="secondary mt-4"
              disabled={busy}
              onClick={controller.retry}
            >
              Consultar estado guardado
            </button>
          </div>
        )}
        {loading ? (
          <p role="status" className="profile-panel">
            Consultando{' '}
            {mode === 'preview' ? 'la vista previa' : 'tu configuración'}…
          </p>
        ) : !view ? (
          <div className="profile-panel">
            <p>La información no está disponible.</p>
            <button
              className="primary mt-4"
              disabled={busy}
              onClick={controller.retry}
            >
              Consultar de nuevo
            </button>
          </div>
        ) : view.decision ? (
          <div
            className="profile-panel space-y-3"
            role="group"
            aria-label="Decidir sobre cambios pendientes"
          >
            <p>Elige qué hacer con la selección sin guardar.</p>
            <button
              className="primary w-full"
              disabled={blocked || view.conflict}
              onClick={() => void controller.save(view.decision!)}
            >
              Guardar cambios y continuar
            </button>
            <button
              className="secondary w-full"
              disabled={blocked}
              onClick={controller.discard}
            >
              Descartar cambios y continuar
            </button>
            <button
              className="secondary w-full"
              disabled={blocked}
              onClick={controller.stay}
            >
              Seguir editando
            </button>
          </div>
        ) : mode === 'settings' && view.draft ? (
          <div className="profile-panel profile-editor">
            <p>
              Las cinco secciones comienzan visibles en cuentas nuevas y
              existentes. Puedes ocultar cualquiera; esto conserva tus
              antecedentes y tu acceso a ellos en Mi perfil y en Inicio.
            </p>
            <p className="mt-3">
              Cada sección visible incluye su estado y todas sus entradas
              guardadas. Las ediciones posteriores de salud se reflejan
              automáticamente, conservando tu elección.
            </p>
            <p className="mt-3">
              {view.saved?.initialized
                ? 'Configuración guardada.'
                : 'Configuración inicial: aún no has guardado una elección.'}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void controller.save();
              }}
            >
              <fieldset
                className="visibility-controls"
                disabled={blocked || view.conflict}
              >
                <legend className="mt-6 font-semibold">
                  Secciones visibles para otras cuentas
                </legend>
                {VISIBILITY_KEYS.map((key) => (
                  <label key={key} className="visibility-control">
                    <input
                      type="checkbox"
                      aria-label={LABELS[key]}
                      checked={view.draft![key]}
                      onChange={(event) =>
                        controller.edit({
                          ...view.draft!,
                          [key]: event.target.checked,
                        })
                      }
                    />
                    <span>{LABELS[key]}</span>
                    <span className="visibility-state">
                      {view.draft![key] ? 'Visible' : 'Oculto'}
                    </span>
                  </label>
                ))}
                <p role="status" className="mt-4">
                  {dirty
                    ? 'Cambios sin guardar.'
                    : 'La selección coincide con la configuración guardada.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    className="primary"
                    type="submit"
                    disabled={!dirty && view.saved?.initialized}
                  >
                    Guardar visibilidad
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={controller.cancel}
                  >
                    Cancelar cambios
                  </button>
                </div>
              </fieldset>
            </form>
            {view.conflict && (
              <div className="notice">
                <p>
                  La configuración cambió o el intento no se confirmó. Recuperar
                  descarta la selección local y consulta lo guardado.
                </p>
                <button
                  className="secondary mt-4"
                  disabled={blocked}
                  onClick={controller.recover}
                >
                  Recuperar la versión vigente
                </button>
              </div>
            )}
          </div>
        ) : mode === 'preview' && view.preview ? (
          <>
            <p className="profile-intro">
              Esta es la parte de salud que vería otra cuenta con sesión. Se
              muestran únicamente la configuración y los datos guardados.
              Ocultar no significa carecer de antecedentes.
            </p>
            <VisibleHealth preview={view.preview} />
          </>
        ) : null}
        <nav
          className="mt-6 flex flex-wrap gap-3"
          aria-label="Navegación de visibilidad"
        >
          <button
            className="secondary"
            disabled={blocked}
            onClick={() =>
              go(
                mode === 'preview'
                  ? '/perfil/visibilidad'
                  : '/perfil/visibilidad/vista-previa',
              )
            }
          >
            {mode === 'preview'
              ? 'Configurar visibilidad'
              : 'Ver vista previa guardada'}
          </button>
          <button
            className="secondary"
            disabled={blocked}
            onClick={() => go('/perfil')}
          >
            Volver a Mi perfil
          </button>
        </nav>
      </main>
    </div>
  );
}
