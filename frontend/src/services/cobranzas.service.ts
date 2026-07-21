import { api } from './api';
import type {
  ClienteDeuda,
  ClienteOption,
  Cobranza,
  CobranzaPayload,
} from '../types/cobranza';

export const cobranzasService = {
  list(clienteId?: string): Promise<Cobranza[]> {
    const query = clienteId ? `?clienteId=${clienteId}` : '';
    return api.get<Cobranza[]>(`/cobranzas${query}`);
  },

  get(id: string): Promise<Cobranza> {
    return api.get<Cobranza>(`/cobranzas/${id}`);
  },

  create(payload: CobranzaPayload): Promise<Cobranza> {
    return api.post<Cobranza>('/cobranzas', payload);
  },

  listClientes(): Promise<ClienteOption[]> {
    return api.get<ClienteOption[]>('/cobranzas/clientes');
  },

  getClienteDeuda(clienteId: string): Promise<ClienteDeuda> {
    return api.get<ClienteDeuda>(`/cobranzas/clientes/${clienteId}/deuda`);
  },

  anular(id: string): Promise<Cobranza> {
    return api.post<Cobranza>(`/cobranzas/${id}/anular`, {});
  },
};
