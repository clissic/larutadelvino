import { api } from './api';
import type {
  MovimientoPayload,
  MovimientoStockItem,
  StockActualItem,
  StockFilters,
  UbicacionOption,
} from '../types/stock';

function buildBaseQuery(filters: StockFilters = {}): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.productoId) {
    params.set('productoId', filters.productoId);
  }

  if (filters.ubicacionId) {
    params.set('ubicacionId', filters.ubicacionId);
  }

  return params;
}

function toQueryString(params: URLSearchParams): string {
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const stockService = {
  getStockActual(filters?: StockFilters): Promise<StockActualItem[]> {
    return api.get<StockActualItem[]>(
      `/stock${toQueryString(buildBaseQuery(filters))}`,
    );
  },

  listMovimientos(filters?: StockFilters): Promise<MovimientoStockItem[]> {
    const params = buildBaseQuery(filters);

    if (filters?.tipo) {
      params.set('tipo', filters.tipo);
    }

    return api.get<MovimientoStockItem[]>(
      `/stock/movimientos${toQueryString(params)}`,
    );
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/stock/ubicaciones');
  },

  createMovimiento(payload: MovimientoPayload): Promise<MovimientoStockItem> {
    return api.post<MovimientoStockItem>('/stock/movimientos', payload);
  },

  updateMovimiento(
    id: string,
    payload: MovimientoPayload,
  ): Promise<MovimientoStockItem> {
    return api.patch<MovimientoStockItem>(`/stock/movimientos/${id}`, payload);
  },

  deleteMovimiento(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/stock/movimientos/${id}`);
  },
};
