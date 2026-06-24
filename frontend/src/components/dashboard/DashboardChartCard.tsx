import type { ReactNode } from 'react';

interface DashboardChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  tall?: boolean;
}

export function DashboardChartCard({
  title,
  description,
  children,
  isEmpty = false,
  emptyMessage = 'Sin datos en el período.',
  tall = false,
}: DashboardChartCardProps) {
  return (
    <div className="dashboard-card dashboard-chart-card h-100">
      <div className="card-body p-4">
        <div className="dashboard-chart-card__header mb-3">
          <h2 className="dashboard-chart-card__title h6 mb-0">{title}</h2>
          {description ? (
            <p className="dashboard-chart-card__description text-muted small mb-0 mt-1">
              {description}
            </p>
          ) : null}
        </div>

        {isEmpty ? (
          <div className="dashboard-chart-empty">
            <i className="bi bi-bar-chart-line dashboard-chart-empty__icon" aria-hidden />
            <p className="text-muted small mb-0">{emptyMessage}</p>
          </div>
        ) : (
          <div
            className={`dashboard-chart-container ${tall ? 'dashboard-chart-container--tall' : ''}`}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
