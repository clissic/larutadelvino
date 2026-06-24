import { api } from './api';
import type { DashboardData } from '../types/dashboard';

export interface DashboardQuery {
  mes?: number;
  anio?: number;
}

function buildQuery(params?: DashboardQuery): string {
  if (!params?.mes && !params?.anio) {
    return '';
  }

  const search = new URLSearchParams();
  if (params.mes) {
    search.set('mes', String(params.mes));
  }
  if (params.anio) {
    search.set('anio', String(params.anio));
  }

  return `?${search.toString()}`;
}

export const dashboardService = {
  get(params?: DashboardQuery): Promise<DashboardData> {
    return api.get<DashboardData>(`/dashboard${buildQuery(params)}`);
  },
};
