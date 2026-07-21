import { api } from './api';
import type { Transferencia, TransferenciaPayload } from '../types/transferencia';

export const transferenciasService = {
  list(): Promise<Transferencia[]> {
    return api.get<Transferencia[]>('/transferencias');
  },

  create(payload: TransferenciaPayload): Promise<Transferencia> {
    return api.post<Transferencia>('/transferencias', payload);
  },
};
