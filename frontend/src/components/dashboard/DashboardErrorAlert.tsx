interface DashboardErrorAlertProps {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

export function DashboardErrorAlert({
  message,
  onRetry,
  retrying = false,
}: DashboardErrorAlertProps) {
  return (
    <div
      className="dashboard-card dashboard-error-card border-0 mb-4"
      role="alert"
    >
      <div className="card-body p-4 d-flex flex-column flex-md-row align-items-md-center gap-3">
        <div className="d-flex align-items-start gap-3 flex-grow-1">
          <span className="dashboard-error-card__icon text-danger" aria-hidden>
            <i className="bi bi-exclamation-triangle-fill" />
          </span>
          <div>
            <h2 className="h6 fw-semibold mb-1">No se pudo cargar el dashboard</h2>
            <p className="text-muted small mb-0">{message}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm flex-shrink-0"
          onClick={onRetry}
          disabled={retrying}
        >
          {retrying ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden
              />
              Reintentando...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-clockwise me-2" aria-hidden />
              Reintentar
            </>
          )}
        </button>
      </div>
    </div>
  );
}
