import { Prisma } from '../generated/prisma/client';

export const ventaSelect = {
  id: true,
  numero: true,
  clienteId: true,
  fecha: true,
  fechaEntrega: true,
  ubicacionOrigenId: true,
  estado: true,
  formaPago: true,
  medioPago: true,
  subtotal: true,
  descuento: true,
  total: true,
  estadoPago: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  cliente: {
    select: { id: true, codigo: true, razonSocial: true },
  },
  ubicacionOrigen: {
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
} satisfies Prisma.VentaSelect;

export type VentaRaw = Prisma.VentaGetPayload<{ select: typeof ventaSelect }>;

export function mapVenta(venta: VentaRaw) {
  return {
    id: venta.id,
    numero: venta.numero,
    clienteId: venta.clienteId,
    clienteCodigo: venta.cliente.codigo,
    clienteNombre: venta.cliente.razonSocial,
    fecha: venta.fecha,
    fechaEntrega: venta.fechaEntrega,
    ubicacionOrigenId: venta.ubicacionOrigenId,
    ubicacionOrigenNombre: venta.ubicacionOrigen.nombre,
    estado: venta.estado,
    formaPago: venta.formaPago,
    medioPago: venta.medioPago,
    subtotal: Number(venta.subtotal),
    descuento: Number(venta.descuento),
    total: Number(venta.total),
    estadoPago: venta.estadoPago,
    observaciones: venta.observaciones,
    createdAt: venta.createdAt,
    updatedAt: venta.updatedAt,
    detalles: venta.detalles.map((detalle) => ({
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

export type VentaMapped = ReturnType<typeof mapVenta>;
