import { api } from './api';

export const DEV_RESET_MODULOS = [
  { id: 'compras', label: 'Compras' },
  { id: 'ventas', label: 'Ventas' },
  { id: 'cobranzas', label: 'Cobranzas y pagos' },
  { id: 'stock', label: 'Stock y transferencias' },
  { id: 'notas-credito', label: 'Notas de crédito' },
  { id: 'caja', label: 'Caja y repartos' },
  { id: 'clientes', label: 'Saldos de clientes' },
  { id: 'proveedores', label: 'Saldos de proveedores' },
  { id: 'productos', label: 'Productos (elimina todo el catálogo)' },
] as const;

export type DevResetModulo = (typeof DEV_RESET_MODULOS)[number]['id'];

export interface DevResetPayload {
  modulos: DevResetModulo[];
  confirmacion: 'confirmar';
}

export interface DevResetResult {
  message: string;
  eliminados: Record<string, number>;
}

export const devService = {
  reset(payload: DevResetPayload): Promise<DevResetResult> {
    return api.post<DevResetResult>('/dev/reset', payload);
  },
};
