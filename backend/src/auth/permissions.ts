import { RolUsuario } from '../generated/prisma/client';

export const ROLES_WRITE_CATALOGO = [
  RolUsuario.ADMIN,
  RolUsuario.DEV,
] as const;

export const ROLES_WRITE_VENTAS = [
  RolUsuario.ADMIN,
  RolUsuario.USER,
  RolUsuario.DEV,
] as const;

export const ROLES_WRITE_COBRANZAS = [
  RolUsuario.ADMIN,
  RolUsuario.USER,
  RolUsuario.DEV,
] as const;

export const ROLES_MANAGE_USUARIOS = [
  RolUsuario.ADMIN,
  RolUsuario.DEV,
] as const;

export const ROLES_DEV_TOOLS = [RolUsuario.DEV] as const;

export function canAccessDesarrollador(rol: RolUsuario | string): boolean {
  return rol === RolUsuario.DEV;
}
