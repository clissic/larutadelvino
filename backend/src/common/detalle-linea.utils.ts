import { TipoLineaDetalle } from '../generated/prisma/client';

export interface DetalleLineaInput {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  tipoLinea?: TipoLineaDetalle;
}

export interface DetalleLineaCalculada {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  tipoLinea: TipoLineaDetalle;
}

export interface TotalesDocumento {
  lineas: DetalleLineaCalculada[];
  subtotalMercaderia: number;
  creditoEnvases: number;
  subtotal: number;
  descuento: number;
  descuentoPorcentaje: number;
  total: number;
}

function esCreditoEnvase(tipoLinea: TipoLineaDetalle): boolean {
  return (
    tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO ||
    tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO
  );
}

export function calcularTotalesDocumento(
  detalles: DetalleLineaInput[],
  descuentoMonto: number,
  descuentoPorcentaje: number,
): TotalesDocumento {
  const lineas: DetalleLineaCalculada[] = detalles.map((detalle) => {
    const tipoLinea = detalle.tipoLinea ?? TipoLineaDetalle.MERCADERIA;
    const subtotal = detalle.cantidad * detalle.precioUnitario;

    return {
      productoId: detalle.productoId,
      cantidad: detalle.cantidad,
      precioUnitario: detalle.precioUnitario,
      subtotal,
      tipoLinea,
    };
  });

  const subtotalMercaderia = lineas
    .filter((linea) => linea.tipoLinea === TipoLineaDetalle.MERCADERIA)
    .reduce((acc, linea) => acc + linea.subtotal, 0);

  const creditoEnvases = lineas
    .filter((linea) => esCreditoEnvase(linea.tipoLinea))
    .reduce((acc, linea) => acc + linea.subtotal, 0);

  const subtotal = subtotalMercaderia - creditoEnvases;
  const descuentoPorcentajeMonto = subtotal * (descuentoPorcentaje / 100);
  const descuentoTotal = Math.min(
    subtotal,
    descuentoMonto + descuentoPorcentajeMonto,
  );
  const total = subtotal - descuentoTotal;

  return {
    lineas,
    subtotalMercaderia,
    creditoEnvases,
    subtotal,
    descuento: descuentoMonto,
    descuentoPorcentaje,
    total,
  };
}

export function cantidadMovimientoCompra(tipoLinea: TipoLineaDetalle): number {
  if (tipoLinea === TipoLineaDetalle.MERCADERIA) {
    return 1;
  }
  if (tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO) {
    return -1;
  }
  throw new Error(`Tipo de línea no válido en compra: ${tipoLinea}`);
}

export function cantidadMovimientoVenta(tipoLinea: TipoLineaDetalle): number {
  if (tipoLinea === TipoLineaDetalle.MERCADERIA) {
    return -1;
  }
  if (tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO) {
    return 1;
  }
  throw new Error(`Tipo de línea no válido en venta: ${tipoLinea}`);
}
