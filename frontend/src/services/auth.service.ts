import { api } from './api';
import type { RolUsuario } from '../lib/permissions';

export interface AuthUser {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  nombreCompleto: string;
  rol: RolUsuario;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export const authService = {
  login(email: string, password: string): Promise<LoginResponse> {
    return api.post<LoginResponse>('/auth/login', { email, password });
  },

  logout(): Promise<{ message: string }> {
    return api.post<{ message: string }>('/auth/logout', {});
  },

  me(): Promise<AuthUser> {
    return api.get<AuthUser>('/auth/me');
  },
};
