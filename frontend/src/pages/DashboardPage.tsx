import { useCallback, useEffect, useMemo, useState } from 'react';
import { DashboardContent } from '../components/dashboard/DashboardContent';
import { DashboardErrorAlert } from '../components/dashboard/DashboardErrorAlert';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton';
import { ApiError } from '../services/api';
import { dashboardService } from '../services/dashboard.service';
import type { DashboardData } from '../types/dashboard';
import { formatMesAnio } from '../types/dashboard';

export function DashboardPage() {
  const periodo = useMemo(() => {
    const now = new Date();
    const mes = now.getMonth() + 1;
    const anio = now.getFullYear();
    return { mes, anio, label: formatMesAnio(mes, anio) };
  }, []);

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await dashboardService.get({
        mes: periodo.mes,
        anio: periodo.anio,
      });
      setData(response);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el dashboard',
      );
    } finally {
      setLoading(false);
    }
  }, [periodo.mes, periodo.anio]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="dashboard-page">
      <header className="dashboard-page__header mb-4">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-lg-between gap-3">
          <div>
            <p className="dashboard-page__eyebrow text-uppercase mb-2">
              Panel de control
            </p>
            <h1 className="dashboard-page__title h3 mb-2">Dashboard</h1>
            <p className="dashboard-page__subtitle text-muted mb-0">
              Resumen operativo y financiero del negocio
            </p>
          </div>
          <div className="dashboard-page__period">
            <span className="dashboard-page__period-label text-muted">
              Período
            </span>
            <span className="dashboard-page__period-value">
              <i className="bi bi-calendar3 me-2" aria-hidden />
              {periodo.label}
            </span>
          </div>
        </div>
      </header>

      {error ? (
        <DashboardErrorAlert
          message={error}
          onRetry={() => void loadDashboard()}
          retrying={loading}
        />
      ) : null}

      {loading ? (
        <DashboardSkeleton />
      ) : data ? (
        <DashboardContent data={data} />
      ) : null}
    </div>
  );
}
