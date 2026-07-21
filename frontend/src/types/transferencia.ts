export type EstadoTransferencia = 'BORRADOR' | 'CONFIRMADA' | 'CANCELADA';

export const ESTADO_TRANSFERENCIA_LABELS: Record<EstadoTransferencia, string> = {
  BORRADOR: 'Borrador',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
};

export interface TransferenciaDetalle {
  id: string;
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  cantidad: number;
}

export interface Transferencia {
  id: string;
  numero: string;
  ubicacionOrigenId: string;
  ubicacionOrigenNombre: string;
  ubicacionDestinoId: string;
  ubicacionDestinoNombre: string;
  fecha: string;
  estado: EstadoTransferencia;
  observaciones: string | null;
  detalles: TransferenciaDetalle[];
  createdAt: string;
}

export interface TransferenciaDetallePayload {
  productoId: string;
  cantidad: number;
}

export interface TransferenciaPayload {
  ubicacionOrigenId: string;
  ubicacionDestinoId: string;
  fecha: string;
  observaciones?: string;
  detalles: TransferenciaDetallePayload[];
}

export { formatFecha } from '../utils/fecha';
