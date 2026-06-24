export interface LineaTotalesInput {
  cantidad: number;
  precioUnitario: number;
  esCreditoEnvase?: boolean;
}

export function calcularTotalesDocumento(
  lineasMercaderia: LineaTotalesInput[],
  lineasCreditoEnvase: LineaTotalesInput[],
  descuentoMonto: number,
  descuentoPorcentaje: number,
) {
  const subtotalMercaderia = lineasMercaderia.reduce(
    (acc, linea) => acc + linea.cantidad * linea.precioUnitario,
    0,
  );

  const creditoEnvases = lineasCreditoEnvase.reduce(
    (acc, linea) => acc + linea.cantidad * linea.precioUnitario,
    0,
  );

  const subtotal = subtotalMercaderia - creditoEnvases;
  const descuentoPorcentajeMonto = subtotal * (descuentoPorcentaje / 100);
  const descuentoTotal = Math.min(
    subtotal,
    descuentoMonto + descuentoPorcentajeMonto,
  );

  return {
    subtotalMercaderia,
    creditoEnvases,
    subtotal,
    descuentoMonto,
    descuentoPorcentajeMonto,
    descuentoTotal,
    total: subtotal - descuentoTotal,
  };
}
