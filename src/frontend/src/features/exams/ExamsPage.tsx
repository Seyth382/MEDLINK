import { useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { processingLabels } from '@/features/history/treatmentsApi';
import {
  collectionPage,
  pageUrl,
  useTreatmentCollection,
  type HistoryAccess,
} from '@/features/history/useTreatments';
import logo from '@/shared/assets/5328d.svg';
import { readExams } from './api';
import '@/features/documents/documents.css';
import '@/features/history/history.css';
import './exams.css';

export function ExamsPage({ access }: { access: HistoryAccess }) {
  const { search } = useLocation();
  const page = collectionPage(search);
  const listing = useTreatmentCollection(readExams, page, access);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    document.title = 'Exámenes | MEDLINK';
    heading.current?.focus({ preventScroll: true });
  }, [page]);
  const data =
    !listing.loading && !listing.error && !listing.invalidPage
      ? listing.data
      : undefined;
  return (
    <div className="documents history medlink-visual">
      <header className="documents-header">
        <img src={logo} alt="MEDLINK" />
        <span>Tu historial, contigo.</span>
        <Link to="/inicio">Volver al inicio</Link>
      </header>
      <main className="documents-main treatment-main exams-main">
        <nav aria-label="Exámenes">
          <Link to="/inicio">Inicio</Link>
          <Link to="/documentos">Mis documentos</Link>
          <Link to="/historial">Tratamientos</Link>
        </nav>
        <div className="documents-heading">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              Exámenes
            </h1>
            <p>
              Consulta tus exámenes y los tratamientos a los que pertenecen.
            </p>
          </div>
        </div>
        {listing.invalidPage ? (
          <div className="documents-panel documents-error">
            <p role="alert">Esta página no está disponible.</p>
            <Link to="/examenes">Volver a la primera página</Link>
          </div>
        ) : listing.loading ? (
          <p role="status">Consultando exámenes…</p>
        ) : listing.error ? (
          <div className="documents-panel documents-error">
            <p role="alert">No se pudieron consultar tus exámenes.</p>
            <button
              type="button"
              onClick={() => {
                listing.refresh();
                heading.current?.focus();
              }}
            >
              Consultar de nuevo
            </button>
          </div>
        ) : null}
        {data && (
          <section aria-label="Exámenes cargados">
            <p className="exams-count">
              {data.count}{' '}
              {data.count === 1 ? 'examen cargado' : 'exámenes cargados'}
            </p>
            {data.count === 0 ? (
              <div className="documents-panel">
                <h2>Todavía no tienes exámenes cargados</h2>
                <p>
                  Los documentos que cargues con categoría Examen aparecerán
                  aquí.
                </p>
                <Link to="/documentos">Ir a Documentos</Link>
              </div>
            ) : (
              <ul className="treatment-list">
                {data.results.map((exam) => (
                  <li
                    key={exam.id}
                    className="documents-panel treatment-document"
                  >
                    <span className="documents-category">Examen</span>
                    <h2>{exam.title}</h2>
                    <p>
                      {exam.document_date
                        ? `Fecha del documento: ${new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${exam.document_date}T12:00:00Z`))}`
                        : 'Sin fecha del documento'}
                    </p>
                    <p>{processingLabels[exam.processing]}</p>
                    <div className="exams-treatments">
                      <h3>Tratamientos</h3>
                      {exam.treatments.length ? (
                        <ul>
                          {exam.treatments.map((group) => (
                            <li key={group.id}>
                              <Link to={`/historial/tratamientos/${group.id}`}>
                                {group.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Sin tratamiento</p>
                      )}
                    </div>
                    <div className="treatment-actions">
                      <Link to={`/documentos/${exam.id}`}>
                        Ver documento y descarga
                      </Link>
                      {exam.processing === 'confirmed' && (
                        <Link to={`/documentos/${exam.id}/revision`}>
                          Ver resultados
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {page && data.count > 20 && (
              <nav aria-label="Paginación" className="history-pagination">
                {page > 1 && (
                  <Link to={pageUrl('/examenes', page - 1)}>
                    Página anterior
                  </Link>
                )}
                <span>
                  Página {page} de {Math.ceil(data.count / 20)}
                </span>
                {page * 20 < data.count && (
                  <Link to={pageUrl('/examenes', page + 1)}>
                    Página siguiente
                  </Link>
                )}
              </nav>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
