import { api } from './api';
import type {
  ActividadLogFilters,
  ActividadLogListResponse,
} from '../types/actividad';

function buildQuery(filters: ActividadLogFilters): string {
  const params = new URLSearchParams();

  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.desde) params.set('desde', filters.desde);
  if (filters.hasta) params.set('hasta', filters.hasta);
  if (filters.usuarioId) params.set('usuarioId', filters.usuarioId);
  if (filters.entidad) params.set('entidad', filters.entidad);
  if (filters.accion) params.set('accion', filters.accion);
  if (filters.busqueda) params.set('busqueda', filters.busqueda);

  const query = params.toString();
  return query ? `?${query}` : '';
}

export const actividadService = {
  list(filters: ActividadLogFilters = {}): Promise<ActividadLogListResponse> {
    return api.get<ActividadLogListResponse>(
      `/dev/actividad${buildQuery(filters)}`,
    );
  },
};
