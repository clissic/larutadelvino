import { RolUsuario } from '../../generated/prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  rol: RolUsuario;
}

export interface AuthUser {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  nombreCompleto: string;
  rol: RolUsuario;
}
