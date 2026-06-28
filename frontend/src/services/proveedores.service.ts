import { api } from './api';
import type { TipoProveedor } from '../types/proveedor';

export interface Proveedor {
  id: string;
  codigo: string;
  razonSocial: string;
  tipo: TipoProveedor;
  rut: string | null;
  direccion: string | null;
  telefono: string | null;
  email: string | null;
  credito: number;
  montoAdeudado: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MedioPagoProveedor = 'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE';

export interface CuentaCorrienteMovimiento {
  id: string;
  fecha: string;
  tipo: 'SALDO_ANTERIOR' | 'COMPRA' | 'PAGO';
  descripcion: string;
  referenciaId?: string;
  debe: number;
  haber: number;
  saldo: number;
}

export interface MesDisponibleCuentaCorriente {
  mes: number;
  anio: number;
  label: string;
}

export interface ProveedorCuentaCorriente {
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  mes: number;
  anio: number;
  saldoActual: number;
  montoAdeudado: number;
  movimientos: CuentaCorrienteMovimiento[];
}

export interface RegistrarPagoProveedorPayload {
  monto: number;
  medioPago: MedioPagoProveedor;
  fecha?: string;
  fechaCobroCheque?: string;
  observaciones?: string;
}

export interface PagoProveedorRegistrado {
  id: string;
  numeroRecibo: string;
  proveedorId: string;
  fecha: string;
  monto: number;
  medioPago: MedioPagoProveedor;
  fechaCobroCheque: string | null;
  observaciones: string | null;
}

export interface ProveedorPayload {
  razonSocial: string;
  rut?: string;
  tipo: TipoProveedor;
  direccion?: string;
  telefono?: string;
  email?: string;
}

export const proveedoresService = {
  list(): Promise<Proveedor[]> {
    return api.get<Proveedor[]>('/proveedores');
  },

  getMesesCuentaCorriente(
    id: string,
  ): Promise<MesDisponibleCuentaCorriente[]> {
    return api.get<MesDisponibleCuentaCorriente[]>(
      `/proveedores/${id}/cuenta-corriente/meses`,
    );
  },

  getCuentaCorriente(
    id: string,
    mes: number,
    anio: number,
  ): Promise<ProveedorCuentaCorriente> {
    return api.get<ProveedorCuentaCorriente>(
      `/proveedores/${id}/cuenta-corriente?mes=${mes}&anio=${anio}`,
    );
  },

  registrarPago(
    id: string,
    payload: RegistrarPagoProveedorPayload,
  ): Promise<PagoProveedorRegistrado> {
    return api.post<PagoProveedorRegistrado>(
      `/proveedores/${id}/registrar-pago`,
      payload,
    );
  },

  create(payload: ProveedorPayload): Promise<Proveedor> {
    return api.post<Proveedor>('/proveedores', payload);
  },

  update(id: string, payload: Partial<ProveedorPayload>): Promise<Proveedor> {
    return api.patch<Proveedor>(`/proveedores/${id}`, payload);
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/proveedores/${id}`);
  },
};
