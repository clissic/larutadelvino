import { Prisma, TipoLineaDetalle } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';

function calcularDesgloseEnvases(
  detalles: Array<{ tipoLinea: TipoLineaDetalle; subtotal: Prisma.Decimal }>,
) {
  let subtotalMercaderia = 0;
  let creditoEnvases = 0;

  for (const detalle of detalles) {
    const subtotal = Number(detalle.subtotal);
    if (
      detalle.tipoLinea === TipoLineaDetalle.MERCADERIA ||
      detalle.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO
    ) {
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
  descuentoPorcentaje: true,
  total: true,
  estadoPago: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  cliente: {
    select: { id: true, codigo: true, razonSocial: true, nombreFantasia: true },
  },
  ubicacionOrigen: {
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
} satisfies Prisma.VentaSelect;

export type VentaRaw = Prisma.VentaGetPayload<{ select: typeof ventaSelect }>;

export function mapVenta(venta: VentaRaw) {
  const { subtotalMercaderia, creditoEnvases } = calcularDesgloseEnvases(
    venta.detalles,
  );

  return {
    id: venta.id,
    numero: venta.numero,
    clienteId: venta.clienteId,
    clienteCodigo: venta.cliente.codigo,
    clienteNombre: venta.cliente.razonSocial,
    clienteNombreComercial: venta.cliente.nombreFantasia,
    fecha: venta.fecha,
    fechaEntrega: venta.fechaEntrega,
    ubicacionOrigenId: venta.ubicacionOrigenId,
    ubicacionOrigenNombre: venta.ubicacionOrigen.nombre,
    estado: venta.estado,
    formaPago: venta.formaPago,
    medioPago: venta.medioPago,
    subtotalMercaderia,
    creditoEnvases,
    subtotal: Number(venta.subtotal),
    descuento: Number(venta.descuento),
    descuentoPorcentaje: Number(venta.descuentoPorcentaje),
    total: Number(venta.total),
    estadoPago: venta.estadoPago,
    observaciones: venta.observaciones,
    createdAt: venta.createdAt,
    updatedAt: venta.updatedAt,
    detalles: venta.detalles.map((detalle) => ({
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

export type VentaMapped = ReturnType<typeof mapVenta>;
