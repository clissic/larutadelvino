import {
  calcularMontoIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from './impuestos.utils';
import { redondearMoneda, redondearTotalPagar } from './moneda.utils';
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
  creditoNotas: number;
  subtotal: number;
  descuento: number;
  descuentoPorcentaje: number;
  montoIva: number;
  total: number;
}

export function calcularTotalesDocumento(
  detalles: DetalleLineaInput[],
  descuentoMonto: number,
  descuentoPorcentaje: number,
  ivaPorcentaje: number,
  creditoNotas = 0,
): TotalesDocumento {
  const lineas: DetalleLineaCalculada[] = detalles.map((detalle) => {
    const tipoLinea = detalle.tipoLinea ?? TipoLineaDetalle.MERCADERIA;
    const subtotal = subtotalLineaNeto(
      detalle.cantidad,
      detalle.precioUnitario,
      ivaPorcentaje,
    );

    return {
      productoId: detalle.productoId,
      cantidad: detalle.cantidad,
      precioUnitario: detalle.precioUnitario,
      subtotal,
      tipoLinea,
    };
  });

  const subtotalProductos = redondearMoneda(
    lineas
      .filter((linea) => linea.tipoLinea === TipoLineaDetalle.MERCADERIA)
      .reduce((acc, linea) => acc + linea.subtotal, 0),
  );

  const subtotalMercaderia = redondearMoneda(
    lineas
      .filter(
        (linea) =>
          linea.tipoLinea === TipoLineaDetalle.MERCADERIA ||
          linea.tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO ||
          linea.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO,
      )
      .reduce((acc, linea) => acc + linea.subtotal, 0),
  );

  const creditoEnvases = redondearMoneda(
    lineas
      .filter((linea) => esCreditoEnvase(linea.tipoLinea))
      .reduce((acc, linea) => acc + linea.subtotal, 0),
  );

  const subtotalNeto = redondearMoneda(
    Math.max(0, subtotalMercaderia - creditoEnvases - creditoNotas),
  );
  const descuentoPorcentajeMonto = redondearMoneda(
    subtotalProductos * (descuentoPorcentaje / 100),
  );
  const descuentoTotal = redondearMoneda(
    Math.min(subtotalNeto, descuentoMonto + descuentoPorcentajeMonto),
  );
  const subtotalNetoConDescuentoMonto = redondearMoneda(
    Math.max(0, subtotalNeto - descuentoTotal),
  );
  const montoIva = calcularMontoIva(subtotalNetoConDescuentoMonto, ivaPorcentaje);
  const total = redondearTotalPagar(
    totalConIvaDesdeNeto(subtotalNetoConDescuentoMonto, ivaPorcentaje),
  );

  return {
    lineas,
    subtotalMercaderia,
    creditoEnvases,
    creditoNotas: redondearMoneda(creditoNotas),
    subtotal: subtotalNetoConDescuentoMonto,
    descuento: redondearMoneda(descuentoMonto),
    descuentoPorcentaje,
    montoIva,
    total,
  };
}

function esCreditoEnvase(tipoLinea: TipoLineaDetalle): boolean {
  return (
    tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO ||
    tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO
  );
}

export function calcularCreditoNotasAplicable(
  subtotalMercaderia: number,
  creditoEnvases: number,
  creditoDisponibleProveedor: number,
): number {
  const maxAplicable = redondearMoneda(
    Math.max(0, subtotalMercaderia - creditoEnvases),
  );

  return redondearMoneda(Math.min(creditoDisponibleProveedor, maxAplicable));
}

export function cantidadMovimientoCompra(tipoLinea: TipoLineaDetalle): number | null {
  if (tipoLinea === TipoLineaDetalle.MERCADERIA) {
    return 1;
  }
  if (
    tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO ||
    tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO
  ) {
    return null;
  }
  throw new Error(`Tipo de línea no válido en compra: ${tipoLinea}`);
}

export function cantidadMovimientoVenta(tipoLinea: TipoLineaDetalle): number | null {
  if (tipoLinea === TipoLineaDetalle.MERCADERIA) {
    return -1;
  }
  if (tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO) {
    return null;
  }
  if (tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO) {
    return 1;
  }
  throw new Error(`Tipo de línea no válido en venta: ${tipoLinea}`);
}
