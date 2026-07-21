import { Prisma } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';

export const transferenciaSelect = {
  id: true,
  numero: true,
  ubicacionOrigenId: true,
  ubicacionDestinoId: true,
  fecha: true,
  estado: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  ubicacionOrigen: {
    select: { id: true, nombre: true },
  },
  ubicacionDestino: {
    select: { id: true, nombre: true },
  },
  detalles: {
    select: {
      id: true,
      productoId: true,
      cantidadPresentacion: true,
      cantidadUnidadBase: true,
      producto: {
        select: {
          id: true,
          codigo: true,
          linea: true,
          descripcion: true,
          presentacion: true,
        },
      },
    },
  },
} satisfies Prisma.TransferenciaSelect;

export type TransferenciaRaw = Prisma.TransferenciaGetPayload<{
  select: typeof transferenciaSelect;
}>;

export function mapTransferencia(transferencia: TransferenciaRaw) {
  return {
    id: transferencia.id,
    numero: transferencia.numero,
    ubicacionOrigenId: transferencia.ubicacionOrigenId,
    ubicacionDestinoId: transferencia.ubicacionDestinoId,
    ubicacionOrigenNombre: transferencia.ubicacionOrigen.nombre,
    ubicacionDestinoNombre: transferencia.ubicacionDestino.nombre,
    fecha: transferencia.fecha,
    estado: transferencia.estado,
    observaciones: transferencia.observaciones,
    createdAt: transferencia.createdAt,
    updatedAt: transferencia.updatedAt,
    detalles: transferencia.detalles.map((detalle) => ({
      id: detalle.id,
      productoId: detalle.productoId,
      productoCodigo: detalle.producto.codigo,
      productoNombre: buildNombreProducto(
        detalle.producto.linea,
        detalle.producto.descripcion,
        detalle.producto.presentacion,
      ),
      cantidad: Number(detalle.cantidadUnidadBase),
    })),
  };
}
