import { useLayoutEffect, useRef } from 'react';
import logo from '@/shared/assets/5328d.svg';
import type { useUsername } from './useUsername';
import './profile.css';

export function UsernamePage({
  controller,
}: {
  controller: ReturnType<typeof useUsername>;
}) {
  const { view, loading, error, notice, blocked, dirty, go } = controller;
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const title = view?.decision
    ? 'Tienes cambios sin guardar'
    : 'Tu nombre de usuario';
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
          TU PERFIL · TÚ ELIGES CÓMO ENCONTRARTE
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p className="profile-intro">
          Elige un usuario para que otras cuentas con sesión encuentren y
          consulten tu perfil. Seguirás ingresando con correo y contraseña.
        </p>
        {error && (
          <p ref={alert} role="alert" tabIndex={-1} className="notice error">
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
            <button className="secondary mt-4" onClick={controller.retry}>
              Consultar estado guardado
            </button>
          </div>
        )}
        {loading ? (
          <p role="status" className="profile-panel">
            Consultando tu usuario…
          </p>
        ) : !view ? (
          <div className="profile-panel">
            <p>No se pudo consultar tu usuario.</p>
            <button
              className="secondary mt-4"
              disabled={blocked}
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
        ) : (
          <div className="profile-panel profile-editor">
            <p>
              Usuario guardado:{' '}
              <strong>
                {view.saved?.username
                  ? `@${view.saved.username}`
                  : 'Aún no has elegido uno'}
              </strong>
            </p>
            <p className="mt-3">
              Al elegir o restaurar un usuario, otras cuentas podrán ver tu
              nombre para mostrar, profesión declarada y salud visible. Las
              cinco secciones de salud empiezan visibles si no cambiaste sus
              controles. Tu nacimiento y correo permanecen privados.
            </p>
            <p className="mt-3">
              Puedes cambiar o retirar el usuario. Los anteriores quedan
              reservados para ti durante este MVP; escríbelos de nuevo para
              restaurarlos. Sus enlaces anteriores dejan de estar disponibles y
              no redirigen al nuevo.
            </p>
            <p className="mt-3">
              Sin usuario vigente no apareces en búsquedas ni se puede abrir tu
              perfil desde otra cuenta. Retirarlo conserva tus datos y tu acceso
              privado; no retira lo que otras personas ya vieron o copiaron. Los
              accesos a documentos compartidos se conservan al cambiar o retirar
              el usuario. Revócalos por separado desde cada documento.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void controller.save();
              }}
            >
              <fieldset disabled={blocked || view.conflict}>
                <label className="mt-5 block" htmlFor="username">
                  Nombre de usuario
                </label>
                <input
                  id="username"
                  className="profile-input"
                  value={view.draft ?? ''}
                  maxLength={30}
                  pattern="[a-zA-Z0-9_]{3,30}"
                  aria-describedby="username-help"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(event) => controller.edit(event.target.value)}
                />
                <p id="username-help" className="mt-2 text-sm">
                  De 3 a 30 caracteres: a–z, números y guion bajo, sin
                  distinguir mayúsculas. No incluyas @. Deja vacío para retirar.
                </p>
                <p role="status" className="mt-4">
                  {dirty ? 'Cambios sin guardar.' : 'Sin cambios pendientes.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="submit" className="primary" disabled={!dirty}>
                    Guardar usuario
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={controller.cancel}
                  >
                    Cancelar cambios
                  </button>
                  {view.saved?.username && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => controller.edit('')}
                    >
                      Retirar usuario
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
            {view.conflict && (
              <div className="notice">
                <p>
                  El usuario cambió o el intento no se confirmó. Recuperar
                  descarta los cambios locales.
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
        )}
        <nav
          className="mt-6 flex flex-wrap gap-3"
          aria-label="Navegación de usuario"
        >
          <button
            className="secondary"
            disabled={blocked}
            onClick={() => go('/perfil/visibilidad')}
          >
            Configurar visibilidad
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
