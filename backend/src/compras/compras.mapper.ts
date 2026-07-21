import { Prisma, TipoLineaDetalle } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';
import { redondearMoneda } from '../common/moneda.utils';

function calcularDesgloseEnvases(
  detalles: Array<{ tipoLinea: TipoLineaDetalle; subtotal: Prisma.Decimal }>,
) {
  let subtotalMercaderia = 0;
  let creditoEnvases = 0;

  for (const detalle of detalles) {
    const subtotal = Number(detalle.subtotal);
    if (
      detalle.tipoLinea === TipoLineaDetalle.MERCADERIA ||
      detalle.tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO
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
  creditoAplicado: true,
  total: true,
  estadoPago: true,
  esHistorica: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  proveedor: {
    select: { id: true, codigo: true, razonSocial: true, credito: true },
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
  diferencias: {
    select: {
      id: true,
      productoId: true,
      cantidad: true,
      motivo: true,
      observaciones: true,
      createdAt: true,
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
  pagosAplicados: {
    select: {
      montoAplicado: true,
      pagoProveedor: {
        select: {
          id: true,
          numeroRecibo: true,
          fecha: true,
          monto: true,
          medioPago: true,
          observaciones: true,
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
  const creditoNotas = redondearMoneda(Number(compra.creditoAplicado));

  return {
    id: compra.id,
    numero: compra.numero,
    proveedorId: compra.proveedorId,
    proveedorCodigo: compra.proveedor.codigo,
    proveedorNombre: compra.proveedor.razonSocial,
    proveedorCredito: Number(compra.proveedor.credito),
    fecha: compra.fecha,
    fechaRecepcion: compra.fechaRecepcion,
    ubicacionDestinoId: compra.ubicacionDestinoId,
    ubicacionDestinoNombre: compra.ubicacionDestino.nombre,
    estado: compra.estado,
    subtotalMercaderia,
    creditoEnvases,
    creditoNotas,
    subtotal: Number(compra.subtotal),
    descuento: Number(compra.descuento),
    descuentoPorcentaje: Number(compra.descuentoPorcentaje),
    total: Number(compra.total),
    estadoPago: compra.estadoPago,
    esHistorica: compra.esHistorica,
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
    diferencias: compra.diferencias.map((diferencia) => ({
      id: diferencia.id,
      productoId: diferencia.productoId,
      productoCodigo: diferencia.producto.codigo,
      productoNombre: buildNombreProducto(
        diferencia.producto.linea,
        diferencia.producto.descripcion,
        diferencia.producto.presentacion,
      ),
      cantidad: Number(diferencia.cantidad),
      motivo: diferencia.motivo,
      observaciones: diferencia.observaciones,
      createdAt: diferencia.createdAt,
    })),
    pagos: compra.pagosAplicados.map((aplicacion) => ({
      id: aplicacion.pagoProveedor.id,
      numeroRecibo: aplicacion.pagoProveedor.numeroRecibo,
      fecha: aplicacion.pagoProveedor.fecha,
      monto: Number(aplicacion.pagoProveedor.monto),
      montoAplicado: Number(aplicacion.montoAplicado),
      medioPago: aplicacion.pagoProveedor.medioPago,
      observaciones: aplicacion.pagoProveedor.observaciones,
    })),
  };
}

export type CompraMapped = ReturnType<typeof mapCompra>;
