export type RolUsuario = 'ADMIN' | 'USER' | 'GUEST';

export function canManageUsuarios(rol: string | undefined): boolean {
  return rol === 'ADMIN';
}

export function canWriteCatalogo(rol: string | undefined): boolean {
  return rol === 'ADMIN';
}

export function canWriteVentas(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'USER';
}

export function canWriteCobranzas(rol: string | undefined): boolean {
  return rol === 'ADMIN' || rol === 'USER';
}

export const ROL_USUARIO_LABELS: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  USER: 'Vendedor',
  GUEST: 'Invitado',
};

export function labelRolUsuario(rol: string): string {
  return ROL_USUARIO_LABELS[rol as RolUsuario] ?? rol;
}
