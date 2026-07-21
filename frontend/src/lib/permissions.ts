export type RolUsuario = 'ADMIN' | 'USER' | 'GUEST' | 'DEV';

export function canManageUsuarios(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'DEV';
}

export function canAccessDesarrollador(rol: string | undefined): boolean {
  return rol === 'DEV';
}

export function canWriteCatalogo(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'DEV';
}

export function canWriteVentas(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'USER' || rol === 'DEV';
}

export function canWriteCobranzas(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'USER' || rol === 'DEV';
}

export const ROL_USUARIO_LABELS: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  USER: 'Vendedor',
  GUEST: 'Invitado',
  DEV: 'Desarrollador',
};

export function labelRolUsuario(rol: string): string {
  return ROL_USUARIO_LABELS[rol as RolUsuario] ?? rol;
}
