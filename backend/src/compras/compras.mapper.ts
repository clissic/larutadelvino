import { Prisma } from '../generated/prisma/client';

export const compraSelect = {
  id: true,
  numero: true,
  proveedorId: true,
  fecha: true,
  fechaRecepcion: true,
  ubicacionDestinoId: true,
  estado: true,
  subtotal: true,
  descuento: true,
  total: true,
  estadoPago: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  proveedor: {
    select: { id: true, codigo: true, razonSocial: true },
  },
  ubicacionDestino: {
    select: { id: true, nombre: true },
  },
  detalles: {
    select: {
      id: true,
      productoId: true,
      cantidad: true,
      precioUnitario: true,
      subtotal: true,
      producto: {
        select: { codigo: true, nombre: true, unidadBase: true },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.CompraSelect;

export type CompraRaw = Prisma.CompraGetPayload<{ select: typeof compraSelect }>;

export function mapCompra(compra: CompraRaw) {
  return {
    id: compra.id,
    numero: compra.numero,
    proveedorId: compra.proveedorId,
    proveedorCodigo: compra.proveedor.codigo,
    proveedorNombre: compra.proveedor.razonSocial,
    fecha: compra.fecha,
    fechaRecepcion: compra.fechaRecepcion,
    ubicacionDestinoId: compra.ubicacionDestinoId,
    ubicacionDestinoNombre: compra.ubicacionDestino.nombre,
    estado: compra.estado,
    subtotal: Number(compra.subtotal),
    descuento: Number(compra.descuento),
    total: Number(compra.total),
    estadoPago: compra.estadoPago,
    observaciones: compra.observaciones,
    createdAt: compra.createdAt,
    updatedAt: compra.updatedAt,
    detalles: compra.detalles.map((detalle) => ({
      id: detalle.id,
      productoId: detalle.productoId,
      productoCodigo: detalle.producto.codigo,
      productoNombre: detalle.producto.nombre,
      unidadBase: detalle.producto.unidadBase,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
    })),
  };
}

export type CompraMapped = ReturnType<typeof mapCompra>;
