import { api } from './api';

export interface Cliente {
  id: string;
  codigo: string;
  razonSocial: string;
  nombreComercial: string | null;
  rut: string | null;
  direccion: string | null;
  telefono: string | null;
  email: string | null;
  limiteCredito: number | null;
  saldoCuentaCorriente: number;
  activo: boolean;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientePayload {
  razonSocial: string;
  nombreComercial?: string;
  rut?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  limiteCredito?: number;
  observaciones?: string;
}

export const clientesService = {
  list(): Promise<Cliente[]> {
    return api.get<Cliente[]>('/clientes');
  },

  create(payload: ClientePayload): Promise<Cliente> {
    return api.post<Cliente>('/clientes', payload);
  },

  update(id: string, payload: Partial<ClientePayload>): Promise<Cliente> {
    return api.patch<Cliente>(`/clientes/${id}`, payload);
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/clientes/${id}`);
  },
};
