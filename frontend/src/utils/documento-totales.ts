import {
  calcularMontoIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from './impuestos';
import { redondearMoneda, redondearTotalPagar } from './moneda';

export interface LineaTotalesInput {
  cantidad: number;
  precioUnitarioConIva: number;
  esProducto?: boolean;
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

export function calcularTotalesDocumento(
  lineasPositivas: LineaTotalesInput[],
  lineasCreditoEnvase: LineaTotalesInput[],
  descuentoMonto: number,
  descuentoPorcentaje: number,
  ivaPorcentaje: number,
  creditoNotas = 0,
) {
  const netoLinea = (linea: LineaTotalesInput) =>
    subtotalLineaNeto(
      linea.cantidad,
      linea.precioUnitarioConIva,
      ivaPorcentaje,
    );

  const subtotalMercaderia = redondearMoneda(
    lineasPositivas.reduce((acc, linea) => acc + netoLinea(linea), 0),
  );

  const creditoEnvases = redondearMoneda(
    lineasCreditoEnvase.reduce((acc, linea) => acc + netoLinea(linea), 0),
  );

  const subtotalProductos = redondearMoneda(
    lineasPositivas
      .filter((linea) => linea.esProducto)
      .reduce((acc, linea) => acc + netoLinea(linea), 0),
  );

  const subtotalEnvasesComprados = redondearMoneda(
    lineasPositivas
      .filter((linea) => !linea.esProducto)
      .reduce((acc, linea) => acc + netoLinea(linea), 0),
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
    subtotalMercaderia,
    subtotalProductos,
    subtotalEnvasesComprados,
    creditoEnvases,
    creditoNotas: redondearMoneda(creditoNotas),
    subtotal: subtotalNeto,
    subtotalNetoConDescuentoMonto,
    descuentoMonto: redondearMoneda(descuentoMonto),
    descuentoPorcentajeMonto,
    descuentoTotal,
    montoIva,
    total,
  };
}
