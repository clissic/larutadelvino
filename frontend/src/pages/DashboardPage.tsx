import { useCallback, useEffect, useState } from 'react';
import { DashboardContent } from '../components/dashboard/DashboardContent';
import { DashboardErrorAlert } from '../components/dashboard/DashboardErrorAlert';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton';
import { ApiError } from '../services/api';
import { dashboardService } from '../services/dashboard.service';
import type { DashboardData, DashboardPeriod } from '../types/dashboard';
import {
  fromMonthInputValue,
  toMonthInputValue,
} from '../types/dashboard';

function getCurrentPeriod(): DashboardPeriod {
  const now = new Date();
  return {
    mes: now.getMonth() + 1,
    anio: now.getFullYear(),
  };
}

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>(getCurrentPeriod);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await dashboardService.get({
        mes: period.mes,
        anio: period.anio,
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
  }, [period.mes, period.anio]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  function handlePeriodChange(value: string) {
    const parsed = fromMonthInputValue(value);
    if (parsed) {
      setPeriod(parsed);
    }
  }

  function handleResetPeriod() {
    setPeriod(getCurrentPeriod());
  }

  const isCurrentMonth =
    period.mes === getCurrentPeriod().mes &&
    period.anio === getCurrentPeriod().anio;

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
            <label
              htmlFor="dashboard-period"
              className="dashboard-page__period-label text-muted"
            >
              Período
            </label>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <input
                id="dashboard-period"
                type="month"
                className="form-control form-control-sm dashboard-page__period-input"
                value={toMonthInputValue(period.mes, period.anio)}
                onChange={(event) => handlePeriodChange(event.target.value)}
                max={toMonthInputValue(
                  getCurrentPeriod().anio,
                  getCurrentPeriod().mes,
                )}
              />
              {!isCurrentMonth ? (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={handleResetPeriod}
                >
                  Mes actual
                </button>
              ) : null}
            </div>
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
