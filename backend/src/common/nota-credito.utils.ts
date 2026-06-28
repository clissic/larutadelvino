import {
  calcularMontoIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from './impuestos.utils';
import { redondearMoneda, redondearTotalPagar } from './moneda.utils';

export interface NotaCreditoDetalleInput {
  cantidad: number;
  precioUnitario: number;
}

export function calcularTotalesNotaCredito(
  detalles: NotaCreditoDetalleInput[],
  ivaPorcentaje: number,
) {
  const lineas = detalles
    .filter((detalle) => detalle.cantidad > 0)
    .map((detalle) => ({
      cantidad: detalle.cantidad,
      precioUnitario: detalle.precioUnitario,
      subtotal: subtotalLineaNeto(
        detalle.cantidad,
        detalle.precioUnitario,
        ivaPorcentaje,
      ),
    }));

  const subtotal = redondearMoneda(
    lineas.reduce((acc, linea) => acc + linea.subtotal, 0),
  );
  const montoIva = calcularMontoIva(subtotal, ivaPorcentaje);
  const total = redondearTotalPagar(totalConIvaDesdeNeto(subtotal, ivaPorcentaje));

  return { lineas, subtotal, montoIva, total };
}
