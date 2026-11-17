import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { useHeaderSearch } from '@/features/profile/useHeaderSearch';
import { assets } from './assets';

export function HeaderSearch({
  search,
  blocked,
}: {
  search: ReturnType<typeof useHeaderSearch>;
  blocked: boolean;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const skipFocus = useRef(false);
  const latest = useRef(search);
  const [height, setHeight] = useState(420);
  useLayoutEffect(() => {
    latest.current = search;
  });
  useLayoutEffect(() => {
    if (!search.open) return;
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !wrapper.current?.contains(event.target)
      )
        latest.current.close();
    };
    const resize = () => {
      const viewport = window.visualViewport;
      const bottom = viewport
        ? viewport.height + viewport.offsetTop
        : window.innerHeight;
      setHeight(
        Math.max(
          0,
          Math.min(
            420,
            bottom - (panel.current?.getBoundingClientRect().top ?? 0) - 12,
          ),
        ),
      );
    };
    queueMicrotask(resize);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', resize, true);
    window.visualViewport?.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('scroll', resize);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', resize, true);
      window.visualViewport?.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('scroll', resize);
    };
  }, [search.open]);
  function focusInput() {
    skipFocus.current = true;
    input.current?.focus();
    queueMicrotask(() => {
      skipFocus.current = false;
    });
  }
  return (
    <div
      className="dashboard-search"
      ref={wrapper}
      onBlur={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          search.close();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && search.open) {
          event.preventDefault();
          search.close();
          focusInput();
        }
      }}
    >
      <form
        className="dashboard-search-field"
        role="search"
        aria-label="Buscar perfiles por usuario"
        onSubmit={(event) => {
          event.preventDefault();
          search.search();
        }}
      >
        <label className="sr-only" htmlFor="header-username">
          Buscar perfiles por usuario
        </label>
        <input
          ref={input}
          id="header-username"
          value={search.criterion}
          disabled={blocked}
          placeholder="Buscar por usuario"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={31}
          aria-describedby="header-search-help"
          aria-controls="header-search-results"
          onFocus={() => {
            if (!skipFocus.current) search.show();
          }}
          onChange={(event) => search.edit(event.target.value)}
          onCompositionStart={() => search.compose(true)}
          onCompositionEnd={() => search.compose(false)}
        />
        {search.criterion && (
          <button
            type="button"
            className="dashboard-search-clear"
            disabled={blocked}
            aria-label="Limpiar búsqueda"
            onClick={() => {
              search.clear();
              focusInput();
            }}
          >
            ×
          </button>
        )}
        <button
          type="submit"
          className="dashboard-search-submit"
          disabled={blocked}
          aria-label="Buscar perfiles"
          aria-expanded={search.open}
          aria-controls="header-search-results"
        >
          <img src={assets.search} alt="" />
        </button>
      </form>
      <p id="header-search-help" className="sr-only">
        Busca por parte del usuario, con o sin @, desde 2 caracteres.
      </p>
      {search.open && (
        <section
          ref={panel}
          id="header-search-results"
          className="dashboard-search-panel"
          aria-label="Resultados de búsqueda de perfiles"
          style={{ maxHeight: height }}
        >
          <p className="dashboard-search-status" role="status">
            {search.help ||
              (search.loading
                ? 'Buscando perfiles…'
                : search.data
                  ? search.data.count
                    ? `${search.data.count} perfiles encontrados · Página ${search.data.page}`
                    : 'Sin coincidencias.'
                  : '')}
          </p>
          {search.error && (
            <div className="dashboard-search-error">
              <p role="alert">{search.error}</p>
              <button type="button" onClick={() => search.search()}>
                Reintentar búsqueda
              </button>
            </div>
          )}
          {search.data && (
            <>
              <ul className="dashboard-search-candidates">
                {search.data.results.map((person) => (
                  <li key={person.username}>
                    <Link
                      to={`/perfiles/${person.username}`}
                      onClick={(event) => {
                        if (
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey &&
                          event.button === 0
                        )
                          search.select(person.username);
                      }}
                    >
                      <strong>@{person.username}</strong>
                      {person.display_name && (
                        <span>{person.display_name}</span>
                      )}
                      {person.profession && (
                        <small>Profesión declarada: {person.profession}</small>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              {(search.data.previous_page !== null ||
                search.data.next_page !== null) && (
                <div
                  className="dashboard-search-pagination"
                  role="group"
                  aria-label="Páginas de perfiles"
                >
                  <button
                    type="button"
                    disabled={search.data.previous_page === null}
                    onClick={() => search.search(search.data!.previous_page!)}
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={search.data.next_page === null}
                    onClick={() => search.search(search.data!.next_page!)}
                  >
                    Siguiente
                  </button>
                </div>
              )}
              {search.data.count > 0 && (
                <p className="dashboard-search-disclaimer">
                  Identidad y profesión declaradas, sin verificación.
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
