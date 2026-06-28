export type EstadoVenta = 'BORRADOR' | 'CONFIRMADA' | 'DESPACHADA' | 'ENTREGADA' | 'CANCELADA';
export type FormaPagoVenta = 'CONTADO' | 'CUENTA_CORRIENTE';
export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE';
export type EstadoPago = 'PENDIENTE' | 'PARCIAL' | 'PAGADO';

export const ESTADO_VENTA_LABELS: Record<EstadoVenta, string> = {
  BORRADOR: 'Borrador',
  CONFIRMADA: 'Confirmada',
  DESPACHADA: 'Despachada',
  ENTREGADA: 'Entregada',
  CANCELADA: 'Cancelada',
};

export const ESTADO_VENTA_BADGE: Record<EstadoVenta, string> = {
  BORRADOR: 'text-bg-secondary',
  CONFIRMADA: 'text-bg-success',
  DESPACHADA: 'text-bg-info',
  ENTREGADA: 'text-bg-primary',
  CANCELADA: 'text-bg-danger',
};

export const FORMA_PAGO_LABELS: Record<FormaPagoVenta, string> = {
  CONTADO: 'Contado',
  CUENTA_CORRIENTE: 'Cuenta corriente',
};

export const MEDIO_PAGO_LABELS: Record<MedioPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

export const FORMA_PAGO_OPTIONS = [
  { value: 'CONTADO' as const, label: 'Contado' },
  { value: 'CUENTA_CORRIENTE' as const, label: 'Cuenta corriente' },
];

export const MEDIO_PAGO_OPTIONS = [
  { value: 'EFECTIVO' as const, label: 'Efectivo' },
  { value: 'TRANSFERENCIA' as const, label: 'Transferencia' },
  { value: 'CHEQUE' as const, label: 'Cheque' },
];

export type TipoLineaDetalle =
  | 'MERCADERIA'
  | 'ENVASE_COMPRADO'
  | 'ENVASE_VENDIDO'
  | 'ENVASE_ENTREGADO'
  | 'ENVASE_RECIBIDO';

export interface VentaDetalle {
  id?: string;
  productoId: string;
  tipoLinea?: TipoLineaDetalle;
  productoCodigo?: string;
  productoNombre?: string;
  unidadBase?: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Venta {
  id: string;
  numero: string;
  clienteId: string;
  clienteCodigo: string;
  clienteNombre: string;
  clienteNombreComercial: string | null;
  fecha: string;
  fechaEntrega: string | null;
  ubicacionOrigenId: string;
  ubicacionOrigenNombre: string;
  estado: EstadoVenta;
  formaPago: FormaPagoVenta | null;
  medioPago: MedioPago | null;
  subtotalMercaderia?: number;
  creditoEnvases?: number;
  subtotal: number;
  descuento: number;
  descuentoPorcentaje: number;
  total: number;
  estadoPago: EstadoPago;
  observaciones: string | null;
  detalles: VentaDetalle[];
  createdAt: string;
  updatedAt: string;
}

export interface VentaDetallePayload {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  tipoLinea?: TipoLineaDetalle;
}

export interface VentaPayload {
  clienteId: string;
  ubicacionOrigenId: string;
  fecha: string;
  fechaEntrega?: string;
  formaPago: FormaPagoVenta;
  medioPago?: MedioPago;
  descuento?: number;
  descuentoPorcentaje?: number;
  observaciones?: string;
  detalles: VentaDetallePayload[];
}

export interface ClienteOption {
  id: string;
  codigo: string;
  razonSocial: string;
  saldoCuentaCorriente: number;
  limiteCredito: number | null;
}

export interface UbicacionOption {
  id: string;
  nombre: string;
  tipo: string;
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

export function labelFormaPago(forma: FormaPagoVenta | null): string {
  if (!forma) return '—';
  return FORMA_PAGO_LABELS[forma];
}

export function labelMedioPago(medio: MedioPago | null): string {
  if (!medio) return '—';
  return MEDIO_PAGO_LABELS[medio];
}
