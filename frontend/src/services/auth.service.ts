import { api } from './api';

export interface AuthUser {
  id: string;
  email: string;
  nombre: string;
  rol: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export const authService = {
  login(email: string, password: string): Promise<LoginResponse> {
    return api.post<LoginResponse>('/auth/login', { email, password });
  },

  me(): Promise<AuthUser> {
    return api.get<AuthUser>('/auth/me');
  },
};
