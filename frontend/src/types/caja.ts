export type MedioPagoCaja = 'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE';

export type RepartoDestino = 'EMPRESA' | 'VENDEDOR' | 'PROPIETARIO';
export type RepartoModoLinea = 'PORCENTAJE' | 'MONTO_FIJO';

export interface CajaResumen {
  mes: number;
  anio: number;
  cobrosTotal: number;
  cobrosCount: number;
  pagosTotal: number;
  pagosCount: number;
  gananciaLiquida: number;
  gananciaBruta: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
}

export interface RepartoDestinoTotal {
  total: number;
  count: number;
}

export interface RepartoResumenSemanal {
  anio: number;
  semana: number;
  fechaDesde: string;
  fechaHasta: string;
  gananciaBruta: number;
  gananciaBrutaBase: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
  montoRepartido: number;
  montoDisponible: number;
  empresa: RepartoDestinoTotal;
  vendedor: RepartoDestinoTotal;
  propietario: RepartoDestinoTotal;
}

export interface RepartoLinea {
  id: string;
  anio: number;
  semana: number;
  destino: RepartoDestino;
  modo: RepartoModoLinea;
  valor: number;
  monto: number;
  observaciones: string | null;
  createdAt: string;
  createdByNombre: string | null;
}

export interface CreateRepartoLineaPayload {
  anio: number;
  semana: number;
  destino: RepartoDestino;
  modo: RepartoModoLinea;
  valor: number;
  observaciones?: string;
}

export interface CajaMovimiento {
  id: string;
  fecha: string;
  tipo: 'COBRO' | 'PAGO';
  descripcion: string;
  referenciaId: string;
  medioPago: MedioPagoCaja;
  monto: number;
  ingreso: number;
  egreso: number;
}

export interface CajaPagoItem {
  id: string;
  numeroRecibo: string;
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  fecha: string;
  fechaCobroCheque: string | null;
  fechaEfectiva: string;
  monto: number;
  medioPago: MedioPagoCaja;
  observaciones: string | null;
}

export type EstadoCobranzaCaja = 'ACTIVA' | 'ANULADA';

export interface CajaCobroItem {
  id: string;
  numeroRecibo: string;
  clienteId: string;
  clienteCodigo: string;
  clienteNombre: string;
  fecha: string;
  fechaCobroCheque: string | null;
  fechaEfectiva: string;
  monto: number;
  medioPago: MedioPagoCaja;
  estado?: EstadoCobranzaCaja;
  observaciones: string | null;
}

export const MEDIO_PAGO_CAJA_LABELS: Record<MedioPagoCaja, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

export const REPARTO_DESTINO_LABELS: Record<RepartoDestino, string> = {
  EMPRESA: 'Reparto empresa',
  VENDEDOR: 'Reparto vendedor',
  PROPIETARIO: 'Mi reparto',
};

export const REPARTO_MODO_LABELS: Record<RepartoModoLinea, string> = {
  PORCENTAJE: '% ganancia bruta',
  MONTO_FIJO: 'Monto fijo ($)',
};

export function labelMedioPagoCaja(medio: MedioPagoCaja): string {
  return MEDIO_PAGO_CAJA_LABELS[medio];
}

export function labelRepartoDestino(destino: RepartoDestino): string {
  return REPARTO_DESTINO_LABELS[destino];
}

export function labelRepartoModo(modo: RepartoModoLinea): string {
  return REPARTO_MODO_LABELS[modo];
}
