import { api } from './api';
import type { RolUsuario } from '../lib/permissions';

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  nombreCompleto: string;
  rol: RolUsuario;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UsuarioPayload {
  email: string;
  password?: string;
  nombre: string;
  apellido: string;
  telefono?: string;
  rol: RolUsuario;
  activo?: boolean;
}

export const usuariosService = {
  list(): Promise<Usuario[]> {
    return api.get<Usuario[]>('/usuarios');
  },

  getById(id: string): Promise<Usuario> {
    return api.get<Usuario>(`/usuarios/${id}`);
  },

  create(payload: UsuarioPayload & { password: string }): Promise<Usuario> {
    return api.post<Usuario>('/usuarios', payload);
  },

  update(id: string, payload: UsuarioPayload): Promise<Usuario> {
    return api.patch<Usuario>(`/usuarios/${id}`, payload);
  },

  remove(id: string): Promise<void> {
    return api.delete(`/usuarios/${id}`);
  },
};
