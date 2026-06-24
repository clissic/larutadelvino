import { api } from './api';
import type {
  ClienteOption,
  UbicacionOption,
  Venta,
  VentaPayload,
} from '../types/venta';

export const ventasService = {
  list(): Promise<Venta[]> {
    return api.get<Venta[]>('/ventas');
  },

  get(id: string): Promise<Venta> {
    return api.get<Venta>(`/ventas/${id}`);
  },

  create(payload: VentaPayload): Promise<Venta> {
    return api.post<Venta>('/ventas', payload);
  },

  update(id: string, payload: Partial<VentaPayload>): Promise<Venta> {
    return api.patch<Venta>(`/ventas/${id}`, payload);
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/ventas/${id}`);
  },

  confirmar(id: string): Promise<Venta> {
    return api.post<Venta>(`/ventas/${id}/confirmar`, {});
  },

  cancelar(id: string): Promise<Venta> {
    return api.post<Venta>(`/ventas/${id}/cancelar`, {});
  },

  listClientes(): Promise<ClienteOption[]> {
    return api.get<ClienteOption[]>('/ventas/clientes');
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/ventas/ubicaciones');
  },
};
