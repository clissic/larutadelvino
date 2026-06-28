export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE';

export const MEDIO_PAGO_LABELS: Record<MedioPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

export const MEDIO_PAGO_OPTIONS = [
  { value: 'EFECTIVO' as const, label: 'Efectivo' },
  { value: 'TRANSFERENCIA' as const, label: 'Transferencia' },
  { value: 'CHEQUE' as const, label: 'Cheque' },
];

export interface ClienteOption {
  id: string;
  codigo: string;
  razonSocial: string;
  saldoCuentaCorriente: number;
  limiteCredito: number | null;
}

export interface VentaPendiente {
  id: string;
  numero: string;
  fecha: string;
  total: number;
  montoPagado: number;
  saldoPendiente: number;
  estadoPago: string;
}

export interface ClienteDeuda {
  clienteId: string;
  codigo: string;
  razonSocial: string;
  saldoCuentaCorriente: number;
  limiteCredito: number | null;
  ventasPendientes: VentaPendiente[];
}

export interface CobranzaAplicacion {
  id: string;
  ventaId: string;
  ventaNumero: string;
  ventaFecha: string;
  ventaTotal: number;
  montoAplicado: number;
}

export interface Cobranza {
  id: string;
  numeroRecibo: string;
  clienteId: string;
  clienteCodigo: string;
  clienteNombre: string;
  fecha: string;
  fechaCobroCheque: string | null;
  montoTotal: number;
  medioPago: MedioPago;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
  aplicaciones: CobranzaAplicacion[];
}

export interface CobranzaAplicacionPayload {
  ventaId: string;
  montoAplicado: number;
}

export interface CobranzaPayload {
  clienteId: string;
  fecha: string;
  montoTotal: number;
  medioPago: MedioPago;
  fechaCobroCheque?: string;
  observaciones?: string;
  aplicaciones: CobranzaAplicacionPayload[];
}

export function formatMoneda(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(value);
}

export function formatFecha(value: string): string {
  return new Intl.DateTimeFormat('es-AR').format(new Date(value));
}

export function labelMedioPago(medio: MedioPago): string {
  return MEDIO_PAGO_LABELS[medio];
}
