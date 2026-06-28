import {
  calcularMontoIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from './impuestos';
import { redondearMoneda, redondearTotalPagar } from './moneda';

export interface NotaCreditoDetalleInput {
  cantidad: number;
  precioUnitario: number;
}

export function calcularTotalesNotaCredito(
  detalles: NotaCreditoDetalleInput[],
  ivaPorcentaje: number,
) {
  const subtotal = redondearMoneda(
    detalles.reduce(
      (acc, detalle) =>
        acc +
        subtotalLineaNeto(
          detalle.cantidad,
          detalle.precioUnitario,
          ivaPorcentaje,
        ),
      0,
    ),
  );
  const montoIva = calcularMontoIva(subtotal, ivaPorcentaje);
  const total = redondearTotalPagar(totalConIvaDesdeNeto(subtotal, ivaPorcentaje));

  return { subtotal, montoIva, total };
}
