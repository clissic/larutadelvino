export type TipoMovimientoCreditoProveedor =
  | 'NOTA_CREDITO'
  | 'APLICACION_COMPRA';

export const TIPO_MOVIMIENTO_CREDITO_LABELS: Record<
  TipoMovimientoCreditoProveedor,
  string
> = {
  NOTA_CREDITO: 'Nota de crédito',
  APLICACION_COMPRA: 'Aplicación en compra',
};

export interface MovimientoCreditoProveedor {
  id: string;
  fecha: string;
  tipo: TipoMovimientoCreditoProveedor;
  concepto: string;
  numeroBodega: string | null;
  notaCreditoTipo: TipoNotaCreditoProveedor | null;
  monto: number;
  saldo: number;
}

export type TipoNotaCreditoProveedor = 'ENVASES' | 'METAS' | 'MAILING';

export type EstadoNotaCreditoProveedor =
  | 'BORRADOR'
  | 'CONFIRMADA'
  | 'APLICADA'
  | 'CANCELADA';

export const TIPO_NOTA_CREDITO_LABELS: Record<TipoNotaCreditoProveedor, string> =
  {
    ENVASES: 'Envases',
    METAS: 'Metas',
    MAILING: 'Mailing',
  };

export const ESTADO_NOTA_CREDITO_LABELS: Record<
  EstadoNotaCreditoProveedor,
  string
> = {
  BORRADOR: 'Borrador',
  CONFIRMADA: 'Confirmada',
  APLICADA: 'Aplicada',
  CANCELADA: 'Cancelada',
};

export const ESTADO_NOTA_CREDITO_BADGE: Record<
  EstadoNotaCreditoProveedor,
  string
> = {
  BORRADOR: 'text-bg-secondary',
  CONFIRMADA: 'text-bg-success',
  APLICADA: 'text-bg-primary',
  CANCELADA: 'text-bg-danger',
};

export interface NotaCreditoProveedorDetalle {
  id?: string;
  productoId: string | null;
  productoCodigo?: string | null;
  productoNombre?: string | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  concepto?: string | null;
}

export interface NotaCreditoProveedor {
  id: string;
  numero: string;
  numeroBodega: string | null;
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  tipo: TipoNotaCreditoProveedor;
  fecha: string;
  ubicacionId: string | null;
  ubicacionNombre: string | null;
  estado: EstadoNotaCreditoProveedor;
  subtotal: number;
  total: number;
  compraId: string | null;
  compraNumero: string | null;
  observaciones: string | null;
  detalles: NotaCreditoProveedorDetalle[];
  createdAt: string;
  updatedAt: string;
}

export interface NotaCreditoProveedorDetallePayload {
  productoId: string;
  cantidad: number;
}

export interface NotaCreditoProveedorPayload {
  proveedorId: string;
  tipo: TipoNotaCreditoProveedor;
  fecha: string;
  ubicacionId?: string;
  observaciones?: string;
  numeroBodega?: string;
  detalles?: NotaCreditoProveedorDetallePayload[];
}

export interface ProveedorOption {
  id: string;
  codigo: string;
  razonSocial: string;
  credito?: number;
}

export interface UbicacionOption {
  id: string;
  nombre: string;
  tipo: string;
}

export function notaCreditoDetallePath(
  tipo: TipoNotaCreditoProveedor,
  id: string,
): string {
  const segment =
    tipo === 'ENVASES' ? 'envases' : tipo === 'METAS' ? 'metas' : 'mailing';
  return `/notas-credito/${segment}/${id}`;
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
