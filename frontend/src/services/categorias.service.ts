import { api } from './api';

export interface Categoria {
  id: string;
  nombre: string;
}

export const categoriasService = {
  list(): Promise<Categoria[]> {
    return api.get<Categoria[]>('/categorias');
  },
};
