import { api } from './api';
import type {
  MovimientoPayload,
  MovimientoStockItem,
  StockActualItem,
  StockFilters,
  UbicacionOption,
} from '../types/stock';

function buildQuery(filters: StockFilters = {}): string {
  const params = new URLSearchParams();

  if (filters.productoId) {
    params.set('productoId', filters.productoId);
  }

  if (filters.ubicacionId) {
    params.set('ubicacionId', filters.ubicacionId);
  }

  if (filters.tipo) {
    params.set('tipo', filters.tipo);
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

export const stockService = {
  getStockActual(filters?: StockFilters): Promise<StockActualItem[]> {
    return api.get<StockActualItem[]>(`/stock${buildQuery(filters)}`);
  },

  listMovimientos(filters?: StockFilters): Promise<MovimientoStockItem[]> {
    return api.get<MovimientoStockItem[]>(
      `/stock/movimientos${buildQuery(filters)}`,
    );
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/stock/ubicaciones');
  },

  createMovimiento(payload: MovimientoPayload): Promise<MovimientoStockItem> {
    return api.post<MovimientoStockItem>('/stock/movimientos', payload);
  },
};
