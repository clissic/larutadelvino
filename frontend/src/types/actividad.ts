export type AccionActividad =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREAR'
  | 'MODIFICAR'
  | 'ELIMINAR'
  | 'CONFIRMAR'
  | 'ANULAR'
  | 'CANCELAR'
  | 'SOLICITAR'
  | 'RECIBIR'
  | 'REGISTRAR_PAGO'
  | 'REGISTRAR_COBRO'
  | 'RESET_SISTEMA';

export type EntidadActividad =
  | 'SISTEMA'
  | 'USUARIO'
  | 'CLIENTE'
  | 'PROVEEDOR'
  | 'PRODUCTO'
  | 'COMPRA'
  | 'VENTA'
  | 'COBRANZA'
  | 'PAGO_PROVEEDOR'
  | 'NOTA_CREDITO'
  | 'TRANSFERENCIA'
  | 'MOVIMIENTO_STOCK'
  | 'REPARTO_GANANCIA';

export interface ActividadLogItem {
  id: string;
  fecha: string;
  hora: string;
  createdAt: string;
  usuarioId: string | null;
  usuarioNombre: string;
  accion: AccionActividad;
  entidad: EntidadActividad;
  entidadId: string | null;
  referencia: string | null;
  detalle: string | null;
}

export interface ActividadLogListResponse {
  items: ActividadLogItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ActividadLogFilters {
  page?: number;
  limit?: number;
  desde?: string;
  hasta?: string;
  usuarioId?: string;
  entidad?: EntidadActividad;
  accion?: AccionActividad;
  busqueda?: string;
}

export const ACCION_ACTIVIDAD_LABELS: Record<AccionActividad, string> = {
  LOGIN: 'Inicio de sesión',
  LOGOUT: 'Cierre de sesión',
  CREAR: 'Creación',
  MODIFICAR: 'Modificación',
  ELIMINAR: 'Eliminación',
  CONFIRMAR: 'Confirmación',
  ANULAR: 'Anulación',
  CANCELAR: 'Cancelación',
  SOLICITAR: 'Solicitud',
  RECIBIR: 'Recepción',
  REGISTRAR_PAGO: 'Registro de pago',
  REGISTRAR_COBRO: 'Registro de cobro',
  RESET_SISTEMA: 'Reinicio del sistema',
};

export const ENTIDAD_ACTIVIDAD_LABELS: Record<EntidadActividad, string> = {
  SISTEMA: 'Sistema',
  USUARIO: 'Usuario',
  CLIENTE: 'Cliente',
  PROVEEDOR: 'Proveedor',
  PRODUCTO: 'Producto',
  COMPRA: 'Compra',
  VENTA: 'Venta',
  COBRANZA: 'Cobranza',
  PAGO_PROVEEDOR: 'Pago a proveedor',
  NOTA_CREDITO: 'Nota de crédito',
  TRANSFERENCIA: 'Transferencia',
  MOVIMIENTO_STOCK: 'Movimiento de stock',
  REPARTO_GANANCIA: 'Reparto de ganancia',
};
