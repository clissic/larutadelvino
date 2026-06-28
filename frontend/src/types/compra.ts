export type EstadoCompra =
  | 'BORRADOR'
  | 'SOLICITADA'
  | 'CONFIRMADA'
  | 'RECIBIDA'
  | 'CANCELADA';

export type EstadoPagoCompra = 'PENDIENTE' | 'PARCIAL' | 'PAGADO';

export type MotivoCompraDiferencia =
  | 'FALTANTE'
  | 'ROTURA'
  | 'SOBRANTE'
  | 'OTRO';

export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'CHEQUE';

export const ESTADO_COMPRA_LABELS: Record<EstadoCompra, string> = {
  BORRADOR: 'Borrador',
  SOLICITADA: 'Solicitada',
  CONFIRMADA: 'Confirmada',
  RECIBIDA: 'Recibida',
  CANCELADA: 'Cancelada',
};

export const ESTADO_COMPRA_BADGE: Record<EstadoCompra, string> = {
  BORRADOR: 'text-bg-secondary',
  SOLICITADA: 'text-bg-warning text-dark',
  CONFIRMADA: 'text-bg-info',
  RECIBIDA: 'text-bg-success',
  CANCELADA: 'text-bg-danger',
};

export const ESTADO_PAGO_COMPRA_LABELS: Record<EstadoPagoCompra, string> = {
  PENDIENTE: 'Pago pendiente',
  PARCIAL: 'Pago parcial',
  PAGADO: 'Pago realizado',
};

export const ESTADO_PAGO_COMPRA_BADGE: Record<EstadoPagoCompra, string> = {
  PENDIENTE: 'text-bg-warning text-dark',
  PARCIAL: 'text-bg-info',
  PAGADO: 'text-bg-success',
};

export const MOTIVO_DIFERENCIA_LABELS: Record<MotivoCompraDiferencia, string> = {
  FALTANTE: 'Faltante',
  ROTURA: 'Rotura',
  SOBRANTE: 'Sobrante',
  OTRO: 'Otro',
};

export const MOTIVO_DIFERENCIA_OPTIONS = (
  Object.entries(MOTIVO_DIFERENCIA_LABELS) as Array<
    [MotivoCompraDiferencia, string]
  >
).map(([value, label]) => ({ value, label }));

export const MEDIO_PAGO_OPTIONS: Array<{ value: MedioPago; label: string }> = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'CHEQUE', label: 'Cheque' },
];

export function labelMedioPago(medio: MedioPago): string {
  return MEDIO_PAGO_OPTIONS.find((option) => option.value === medio)?.label ?? medio;
}

export type TipoLineaDetalle =
  | 'MERCADERIA'
  | 'ENVASE_COMPRADO'
  | 'ENVASE_ENTREGADO'
  | 'ENVASE_RECIBIDO';

export interface CompraDetalle {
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

export interface CompraDiferencia {
  id: string;
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  cantidad: number;
  motivo: MotivoCompraDiferencia;
  observaciones: string | null;
  createdAt: string;
}

export interface CompraPago {
  id: string;
  numeroRecibo: string;
  fecha: string;
  monto: number;
  montoAplicado: number;
  medioPago: MedioPago;
  observaciones: string | null;
}

export interface Compra {
  id: string;
  numero: string;
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  proveedorCredito?: number;
  fecha: string;
  fechaRecepcion: string | null;
  ubicacionDestinoId: string;
  ubicacionDestinoNombre: string;
  estado: EstadoCompra;
  subtotalMercaderia?: number;
  creditoEnvases?: number;
  creditoNotas?: number;
  subtotal: number;
  descuento: number;
  descuentoPorcentaje: number;
  total: number;
  estadoPago: EstadoPagoCompra;
  observaciones: string | null;
  detalles: CompraDetalle[];
  diferencias: CompraDiferencia[];
  pagos: CompraPago[];
  createdAt: string;
  updatedAt: string;
}

export interface CompraDetallePayload {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  tipoLinea?: TipoLineaDetalle;
}

export interface CompraPayload {
  proveedorId: string;
  ubicacionDestinoId: string;
  fecha: string;
  descuento?: number;
  descuentoPorcentaje?: number;
  observaciones?: string;
  usarCredito?: boolean;
  detalles: CompraDetallePayload[];
}

export interface CompraDiferenciaPayload {
  productoId: string;
  cantidad: number;
  motivo: MotivoCompraDiferencia;
  observaciones?: string;
}

export interface RecibirCompraPayload {
  fechaRecepcion?: string;
  diferencias?: CompraDiferenciaPayload[];
}

export interface RegistrarPagoCompraPayload {
  medioPago: MedioPago;
  fecha?: string;
  observaciones?: string;
}

export interface ProveedorOption {
  id: string;
  codigo: string;
  razonSocial: string;
  credito: number;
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
