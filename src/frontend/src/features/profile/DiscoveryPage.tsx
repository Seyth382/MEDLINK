import { useLayoutEffect, useRef } from 'react';
import logo from '@/shared/assets/5328d.svg';
import type { useDiscovery } from './useDiscovery';
import { VisibleHealth } from './VisibleHealth';
import './profile.css';

export function DiscoveryPage({
  controller,
  onReturnToHeader,
}: {
  controller: ReturnType<typeof useDiscovery>;
  onReturnToHeader?: () => void;
}) {
  const { mode, view, loading, busy, draft, go } = controller;
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const title = mode === 'search' ? 'Buscar perfiles' : 'Perfil visible';
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus();
  }, [title, loading]);
  useLayoutEffect(() => {
    if (view?.error) alert.current?.focus();
  }, [view?.error]);
  return (
    <div className="medlink-visual profile-shell">
      <header className="profile-header">
        <button
          onClick={() => go('/inicio')}
          disabled={busy}
          aria-label="MEDLINK · Volver al inicio"
        >
          <img src={logo} alt="MEDLINK" />
        </button>
        <nav aria-label="Navegación principal">
          <button disabled={busy} onClick={() => go('/inicio')}>
            Inicio
          </button>
          <button disabled={busy} onClick={() => go('/perfil')}>
            Mi perfil
          </button>
          <button disabled={busy} onClick={controller.logout}>
            Cerrar sesión
          </button>
        </nav>
      </header>
      <main className="profile-content">
        <p className="profile-eyebrow">PERSONAS EN MEDLINK</p>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {mode === 'search' ? (
          <>
            <p className="profile-intro">
              Busca por usuario exacto o por parte del nombre para mostrar. Los
              nombres y las profesiones son declarados; MEDLINK no acredita
              identidad ni credenciales.
            </p>
            <form
              className="profile-panel profile-editor"
              onSubmit={(event) => {
                event.preventDefault();
                controller.search();
              }}
            >
              <fieldset disabled={busy}>
                <label htmlFor="search-mode">Buscar por</label>
                <select
                  id="search-mode"
                  value={draft.mode}
                  onChange={(event) =>
                    controller.edit({
                      mode: event.target.value === 'name' ? 'name' : 'username',
                    })
                  }
                >
                  <option value="username">Nombre de usuario exacto</option>
                  <option value="name">Nombre para mostrar</option>
                </select>
                <label htmlFor="search-criterion" className="mt-4 block">
                  {draft.mode === 'username'
                    ? 'Usuario, con o sin @'
                    : 'Parte del nombre'}
                </label>
                <input
                  id="search-criterion"
                  className="profile-input"
                  value={draft.criterion}
                  maxLength={draft.mode === 'username' ? 31 : 80}
                  required
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(event) =>
                    controller.edit({ criterion: event.target.value })
                  }
                />
                <button type="submit" className="primary mt-4">
                  Buscar
                </button>
              </fieldset>
            </form>
          </>
        ) : (
          <p className="profile-intro">
            Consulta del perfil seleccionado. La información visible depende de
            lo guardado por su titular.
          </p>
        )}
        {loading && (
          <p role="status" className="profile-panel">
            Consultando perfiles…
          </p>
        )}
        {view?.error && (
          <div className="profile-panel">
            <p role="alert" tabIndex={-1} ref={alert} className="notice error">
              {view.error}
            </p>
            <button
              className="secondary mt-4"
              disabled={busy}
              onClick={controller.retry}
            >
              Consultar de nuevo
            </button>
          </div>
        )}
        {view?.unavailable && (
          <p role="status" className="profile-panel">
            Perfil no disponible.
          </p>
        )}
        {mode === 'search' && view && !view.error && !view.result && (
          <p className="profile-intro">Introduce un criterio para buscar.</p>
        )}
        {view?.result && (
          <section
            aria-label="Resultados de búsqueda"
            className="profile-panel"
          >
            <p role="status">
              {view.result.count === 0
                ? 'Sin coincidencias.'
                : `${view.result.count} perfiles encontrados · Página ${view.result.page}`}
            </p>
            <ul className="mt-4 space-y-4">
              {view.result.results.map((person) => (
                <li key={person.username} className="profile-section">
                  <button
                    className="text-left text-teal-800 underline underline-offset-4 break-anywhere"
                    disabled={busy}
                    onClick={() => go(`/perfiles/${person.username}`)}
                  >
                    @{person.username}
                  </button>
                  <p className="mt-2">
                    {person.display_name || 'Sin nombre para mostrar'}
                  </p>
                  <p className="mt-2">
                    {person.profession
                      ? `Profesión declarada: ${person.profession}`
                      : 'Sin profesión declarada'}
                  </p>
                </li>
              ))}
            </ul>
            <nav
              aria-label="Páginas de resultados"
              className="mt-5 flex flex-wrap gap-3"
            >
              <button
                className="secondary"
                disabled={busy || view.result.previous_page === null}
                onClick={() => controller.search(view.result!.previous_page!)}
              >
                Página anterior
              </button>
              <button
                className="secondary"
                disabled={busy || view.result.next_page === null}
                onClick={() => controller.search(view.result!.next_page!)}
              >
                Página siguiente
              </button>
            </nav>
          </section>
        )}
        {view?.detail && (
          <>
            <section
              className="profile-panel"
              aria-label="Identidad del perfil consultado"
            >
              <h2 className="break-anywhere">@{view.detail.username}</h2>
              <p className="mt-3">
                {view.detail.display_name || 'Sin nombre para mostrar'}
              </p>
              <p className="mt-3">
                {view.detail.profession
                  ? `Profesión declarada: ${view.detail.profession}`
                  : 'Sin profesión declarada'}
              </p>
              <p className="mt-3 text-sm text-slate-600">
                La identidad y la profesión no están verificadas.
              </p>
            </section>
            <VisibleHealth preview={view.detail} />
          </>
        )}
        {mode === 'detail' && (
          <button
            className="secondary mt-6"
            disabled={busy}
            onClick={onReturnToHeader ?? (() => go('/perfiles'))}
          >
            Volver a búsqueda
          </button>
        )}
      </main>
    </div>
  );
}
