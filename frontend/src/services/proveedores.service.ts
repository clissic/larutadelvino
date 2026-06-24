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
  activo: boolean;
  createdAt: string;
  updatedAt: string;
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
