import { RolUsuario } from '../generated/prisma/client';

export const ROLES_WRITE_CATALOGO = [RolUsuario.ADMIN] as const;

export const ROLES_WRITE_VENTAS = [RolUsuario.ADMIN, RolUsuario.USER] as const;

export const ROLES_WRITE_COBRANZAS = [RolUsuario.ADMIN, RolUsuario.USER] as const;

export const ROLES_MANAGE_USUARIOS = [RolUsuario.ADMIN] as const;
