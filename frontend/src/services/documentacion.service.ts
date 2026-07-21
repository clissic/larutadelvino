import { api } from './api';
import type { DocumentoDetalle, DocumentoResumen } from '../types/documentacion';

export const documentacionService = {
  list(): Promise<DocumentoResumen[]> {
    return api.get<DocumentoResumen[]>('/dev/documentacion');
  },

  get(slug: string): Promise<DocumentoDetalle> {
    return api.get<DocumentoDetalle>(`/dev/documentacion/${slug}`);
  },
};
