import { Prisma, TipoLineaDetalle } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';

function calcularDesgloseEnvases(
  detalles: Array<{ tipoLinea: TipoLineaDetalle; subtotal: Prisma.Decimal }>,
) {
  let subtotalMercaderia = 0;
  let creditoEnvases = 0;

  for (const detalle of detalles) {
    const subtotal = Number(detalle.subtotal);
    if (detalle.tipoLinea === TipoLineaDetalle.MERCADERIA) {
      subtotalMercaderia += subtotal;
    } else if (
      detalle.tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO ||
      detalle.tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO
    ) {
      creditoEnvases += subtotal;
    }
  }

  return { subtotalMercaderia, creditoEnvases };
}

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
  descuentoPorcentaje: true,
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
      tipoLinea: true,
      cantidad: true,
      precioUnitario: true,
      subtotal: true,
      producto: {
        select: {
          codigo: true,
          linea: true,
          descripcion: true,
          presentacion: true,
          unidadBase: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.CompraSelect;

export type CompraRaw = Prisma.CompraGetPayload<{ select: typeof compraSelect }>;

export function mapCompra(compra: CompraRaw) {
  const { subtotalMercaderia, creditoEnvases } = calcularDesgloseEnvases(
    compra.detalles,
  );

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
    subtotalMercaderia,
    creditoEnvases,
    subtotal: Number(compra.subtotal),
    descuento: Number(compra.descuento),
    descuentoPorcentaje: Number(compra.descuentoPorcentaje),
    total: Number(compra.total),
    estadoPago: compra.estadoPago,
    observaciones: compra.observaciones,
    createdAt: compra.createdAt,
    updatedAt: compra.updatedAt,
    detalles: compra.detalles.map((detalle) => ({
      id: detalle.id,
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      productoCodigo: detalle.producto.codigo,
      productoNombre: buildNombreProducto(
        detalle.producto.linea,
        detalle.producto.descripcion,
        detalle.producto.presentacion,
      ),
      unidadBase: detalle.producto.unidadBase,
      cantidad: Number(detalle.cantidad),
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
    })),
  };
}

export type CompraMapped = ReturnType<typeof mapCompra>;
