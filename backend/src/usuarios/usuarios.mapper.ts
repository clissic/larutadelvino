import { Prisma, RolUsuario } from '../generated/prisma/client';

export const usuarioSelect = {
  id: true,
  email: true,
  nombre: true,
  apellido: true,
  telefono: true,
  rol: true,
  activo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UsuarioSelect;

export type UsuarioResponse = Prisma.UsuarioGetPayload<{
  select: typeof usuarioSelect;
}>;

export function mapUsuario(usuario: UsuarioResponse) {
  return {
    id: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    telefono: usuario.telefono,
    nombreCompleto: `${usuario.nombre} ${usuario.apellido}`.trim(),
    rol: usuario.rol,
    activo: usuario.activo,
    createdAt: usuario.createdAt,
    updatedAt: usuario.updatedAt,
  };
}

export type UsuarioMapped = ReturnType<typeof mapUsuario>;

export const ROL_USUARIO_LABELS: Record<RolUsuario, string> = {
  [RolUsuario.ADMIN]: 'Administrador',
  [RolUsuario.USER]: 'Vendedor',
  [RolUsuario.GUEST]: 'Invitado',
  [RolUsuario.DEV]: 'Desarrollador',
};
