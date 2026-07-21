import { api } from './api';
import type {
  Compra,
  CompraPayload,
  ProveedorOption,
  RecibirCompraPayload,
  UbicacionOption,
} from '../types/compra';

export const comprasService = {
  list(): Promise<Compra[]> {
    return api.get<Compra[]>('/compras');
  },

  get(id: string): Promise<Compra> {
    return api.get<Compra>(`/compras/${id}`);
  },

  create(payload: CompraPayload): Promise<Compra> {
    return api.post<Compra>('/compras', payload);
  },

  update(id: string, payload: Partial<CompraPayload>): Promise<Compra> {
    return api.patch<Compra>(`/compras/${id}`, payload);
  },

  confirmar(id: string): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/confirmar`, {});
  },

  solicitar(id: string): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/solicitar`, {});
  },

  recibir(id: string, payload: RecibirCompraPayload): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/recibir`, payload);
  },

  cancelar(id: string): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/cancelar`, {});
  },

  anular(id: string): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/anular`, {});
  },

  restaurarRecibida(id: string): Promise<Compra> {
    return api.post<Compra>(`/compras/${id}/restaurar-recibida`, {});
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/compras/${id}`);
  },

  listProveedores(): Promise<ProveedorOption[]> {
    return api.get<ProveedorOption[]>('/compras/proveedores');
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/compras/ubicaciones');
  },
};
