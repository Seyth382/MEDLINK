import { useId, useRef, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import { formatUpdatedAt } from './presentation';
import {
  readRecentActivity,
  readRecentExams,
  type ActivityKind,
} from './recentApi';
import { useDashboardSummary } from './useDashboardSummary';

type AccessProps = { blocked: boolean; revalidateSession: () => void };

function RecentPanel<T>({
  title,
  className = '',
  messages,
  read,
  blocked,
  revalidateSession,
  renderItem,
  destination,
}: AccessProps & {
  title: string;
  className?: string;
  messages: { loading: string; error: string; empty: string };
  read: (signal: AbortSignal) => Promise<T[]>;
  renderItem: (item: T) => ReactElement;
  destination?: (empty: boolean) => { to: string; label: string };
}) {
  const { summary, retry } = useDashboardSummary(read, revalidateSession);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const empty = summary.kind === 'ready' && summary.data.length === 0;
  const link =
    summary.kind === 'ready' && !blocked ? destination?.(empty) : undefined;

  return (
    <section
      className={`dashboard-panel dashboard-recent ${className}`}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {summary.kind === 'loading' && (
        <p className="dashboard-muted" role="status">
          {messages.loading}
        </p>
      )}
      {summary.kind === 'error' && (
        <>
          <p className="dashboard-muted" role="alert">
            {messages.error}
          </p>
          <button
            type="button"
            className="dashboard-retry"
            disabled={blocked}
            onClick={() => {
              heading.current?.focus();
              retry();
            }}
          >
            Consultar de nuevo
          </button>
        </>
      )}
      {summary.kind === 'ready' &&
        (empty ? (
          <p className="dashboard-muted">{messages.empty}</p>
        ) : (
          <ul role="list">{summary.data.map(renderItem)}</ul>
        ))}
      {link && (
        <Link className="dashboard-recent-destination" to={link.to}>
          {link.label}
        </Link>
      )}
    </section>
  );
}

function ItemTitle({
  to,
  blocked,
  children,
}: {
  to: string;
  blocked: boolean;
  children: ReactNode;
}) {
  return blocked ? (
    <span aria-disabled="true">{children}</span>
  ) : (
    <Link className="dashboard-recent-item-link" to={to}>
      {children}
    </Link>
  );
}

export function RecentExamsPanel(props: AccessProps) {
  return (
    <RecentPanel
      {...props}
      title="Exámenes recientes"
      className="dashboard-recent-exams"
      messages={{
        loading: 'Consultando exámenes…',
        error: 'No se pudieron consultar tus exámenes recientes.',
        empty: 'Todavía no tienes exámenes cargados.',
      }}
      read={readRecentExams}
      destination={(empty) =>
        empty
          ? { to: '/documentos', label: 'Ir a Documentos' }
          : { to: '/examenes', label: 'Ver todos los exámenes' }
      }
      renderItem={(exam) => (
        <li key={exam.id}>
          <ItemTitle to={`/documentos/${exam.id}`} blocked={props.blocked}>
            {exam.title}
          </ItemTitle>
          <p className="dashboard-muted">
            Cargado el{' '}
            <time dateTime={exam.uploaded_at}>
              {formatUpdatedAt(exam.uploaded_at)}
            </time>
          </p>
        </li>
      )}
    />
  );
}

const activityKinds = {
  document_saved: {
    label: 'Documento guardado',
    path: (id: string) => `/documentos/${id}`,
  },
  results_confirmed: {
    label: 'Resultados confirmados',
    path: (id: string) => `/documentos/${id}/revision`,
  },
  report_accepted: {
    label: 'Informe aceptado',
    path: (id: string) => `/informes/recibidos/${id}`,
  },
} satisfies Record<
  ActivityKind,
  { label: string; path: (id: string) => string }
>;

export function RecentActivityPanel(props: AccessProps) {
  return (
    <RecentPanel
      {...props}
      title="Actividad reciente"
      messages={{
        loading: 'Consultando actividad…',
        error: 'No se pudo consultar tu actividad reciente.',
        empty: 'Todavía no tienes actividad de este tipo.',
      }}
      read={readRecentActivity}
      renderItem={(activity) => {
        const { label, path } = activityKinds[activity.kind];
        return (
          <li key={`${activity.kind}:${activity.id}`}>
            <ItemTitle to={path(activity.id)} blocked={props.blocked}>
              <span className="dashboard-recent-kind">{label}</span>{' '}
              {activity.title}
            </ItemTitle>
            <time className="dashboard-muted" dateTime={activity.occurred_at}>
              {formatUpdatedAt(activity.occurred_at)}
            </time>
          </li>
        );
      }}
    />
  );
}
