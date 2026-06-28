import { Prisma } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';

export const notaCreditoProveedorSelect = {
  id: true,
  numero: true,
  numeroBodega: true,
  proveedorId: true,
  tipo: true,
  fecha: true,
  ubicacionId: true,
  estado: true,
  subtotal: true,
  total: true,
  compraId: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  proveedor: {
    select: { id: true, codigo: true, razonSocial: true },
  },
  ubicacion: {
    select: { id: true, nombre: true },
  },
  compra: {
    select: { id: true, numero: true },
  },
  detalles: {
    select: {
      id: true,
      productoId: true,
      cantidad: true,
      precioUnitario: true,
      subtotal: true,
      concepto: true,
      producto: {
        select: {
          codigo: true,
          linea: true,
          descripcion: true,
          presentacion: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.NotaCreditoProveedorSelect;

export type NotaCreditoProveedorRaw = Prisma.NotaCreditoProveedorGetPayload<{
  select: typeof notaCreditoProveedorSelect;
}>;

export function mapNotaCreditoProveedor(nota: NotaCreditoProveedorRaw) {
  return {
    id: nota.id,
    numero: nota.numero,
    numeroBodega: nota.numeroBodega,
    proveedorId: nota.proveedorId,
    proveedorCodigo: nota.proveedor.codigo,
    proveedorNombre: nota.proveedor.razonSocial,
    tipo: nota.tipo,
    fecha: nota.fecha,
    ubicacionId: nota.ubicacionId,
    ubicacionNombre: nota.ubicacion?.nombre ?? null,
    estado: nota.estado,
    subtotal: Number(nota.subtotal),
    total: Number(nota.total),
    compraId: nota.compraId,
    compraNumero: nota.compra?.numero ?? null,
    observaciones: nota.observaciones,
    createdAt: nota.createdAt,
    updatedAt: nota.updatedAt,
    detalles: nota.detalles.map((detalle) => ({
      id: detalle.id,
      productoId: detalle.productoId,
      productoCodigo: detalle.producto?.codigo ?? null,
      productoNombre: detalle.producto
        ? buildNombreProducto(
            detalle.producto.linea,
            detalle.producto.descripcion,
            detalle.producto.presentacion,
          )
        : null,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
      concepto: detalle.concepto,
    })),
  };
}

export type NotaCreditoProveedorMapped = ReturnType<typeof mapNotaCreditoProveedor>;
