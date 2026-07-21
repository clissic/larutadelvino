import { api } from './api';
import type {
  ClienteOption,
  FormaPagoVenta,
  MedioPago,
  UbicacionOption,
  Venta,
  VentaPayload,
} from '../types/venta';

export interface ConfirmarVentaOptions {
  formaPago?: FormaPagoVenta;
  medioPago?: MedioPago;
  fechaCobroCheque?: string;
  confirmarExcesoCredito?: boolean;
}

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

  confirmar(id: string, options: ConfirmarVentaOptions = {}): Promise<Venta> {
    const headers: Record<string, string> = {};
    if (options.confirmarExcesoCredito) {
      headers['X-Confirmar-Credito'] = 'true';
    }

    const body: ConfirmarVentaOptions = {};
    if (options.formaPago) body.formaPago = options.formaPago;
    if (options.medioPago) body.medioPago = options.medioPago;
    if (options.fechaCobroCheque) body.fechaCobroCheque = options.fechaCobroCheque;
    if (options.confirmarExcesoCredito) {
      body.confirmarExcesoCredito = true;
    }

    return api.post<Venta>(`/ventas/${id}/confirmar`, body, headers);
  },

  cancelar(id: string): Promise<Venta> {
    return api.post<Venta>(`/ventas/${id}/cancelar`, {});
  },

  anular(id: string): Promise<Venta> {
    return api.post<Venta>(`/ventas/${id}/anular`, {});
  },

  listClientes(): Promise<ClienteOption[]> {
    return api.get<ClienteOption[]>('/ventas/clientes');
  },

  listUbicaciones(): Promise<UbicacionOption[]> {
    return api.get<UbicacionOption[]>('/ventas/ubicaciones');
  },
};
