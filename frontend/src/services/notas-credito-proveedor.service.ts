import { api } from './api';
import type {
  MovimientoCreditoProveedor,
  NotaCreditoProveedor,
  NotaCreditoProveedorPayload,
  ProveedorOption,
  UbicacionOption,
} from '../types/nota-credito-proveedor';

export const notasCreditoProveedorService = {
  list(params: { proveedorId: string }): Promise<NotaCreditoProveedor[]> {
    const search = new URLSearchParams({ proveedorId: params.proveedorId });
    return api.get<NotaCreditoProveedor[]>(
      `/notas-credito-proveedor?${search.toString()}`,
    );
  },

  listMovimientos(proveedorId: string): Promise<MovimientoCreditoProveedor[]> {
    const search = new URLSearchParams({ proveedorId });
    return api.get<MovimientoCreditoProveedor[]>(
      `/notas-credito-proveedor/movimientos?${search.toString()}`,
    );
  },

  get(id: string): Promise<NotaCreditoProveedor> {
    return api.get<NotaCreditoProveedor>(`/notas-credito-proveedor/${id}`);
  },

  create(payload: NotaCreditoProveedorPayload): Promise<NotaCreditoProveedor> {
    return api.post<NotaCreditoProveedor>('/notas-credito-proveedor', payload);
  },

  update(
    id: string,
    payload: Partial<NotaCreditoProveedorPayload>,
  ): Promise<NotaCreditoProveedor> {
    return api.patch<NotaCreditoProveedor>(
      `/notas-credito-proveedor/${id}`,
      payload,
    );
  },

  confirmar(id: string): Promise<NotaCreditoProveedor> {
    return api.post<NotaCreditoProveedor>(
      `/notas-credito-proveedor/${id}/confirmar`,
      {},
    );
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(
      `/notas-credito-proveedor/${id}`,
    );
  },

  listProveedores(): Promise<ProveedorOption[]> {
    return api.get<ProveedorOption[]>('/notas-credito-proveedor/proveedores');
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/notas-credito-proveedor/ubicaciones');
  },
};
