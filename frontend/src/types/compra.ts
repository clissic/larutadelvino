export type EstadoCompra = 'BORRADOR' | 'CONFIRMADA' | 'RECIBIDA' | 'CANCELADA';

export const ESTADO_COMPRA_LABELS: Record<EstadoCompra, string> = {
  BORRADOR: 'Borrador',
  CONFIRMADA: 'Confirmada',
  RECIBIDA: 'Recibida',
  CANCELADA: 'Cancelada',
};

export const ESTADO_COMPRA_BADGE: Record<EstadoCompra, string> = {
  BORRADOR: 'text-bg-secondary',
  CONFIRMADA: 'text-bg-info',
  RECIBIDA: 'text-bg-success',
  CANCELADA: 'text-bg-danger',
};

export type TipoLineaDetalle =
  | 'MERCADERIA'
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

export interface Compra {
  id: string;
  numero: string;
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  fecha: string;
  fechaRecepcion: string | null;
  ubicacionDestinoId: string;
  ubicacionDestinoNombre: string;
  estado: EstadoCompra;
  subtotalMercaderia?: number;
  creditoEnvases?: number;
  subtotal: number;
  descuento: number;
  descuentoPorcentaje: number;
  total: number;
  estadoPago: string;
  observaciones: string | null;
  detalles: CompraDetalle[];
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
  detalles: CompraDetallePayload[];
}

export interface ProveedorOption {
  id: string;
  codigo: string;
  razonSocial: string;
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
