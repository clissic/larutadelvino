export function roundCatalogMarginPercent(value: number): number {
  return Math.round(value * 10) / 10;
}

export function applyCatalogDiscount(
  price: number,
  discountPercent: number,
): number {
  const clamped = Math.min(100, Math.max(0, discountPercent));
  return Math.round(price * (1 - clamped / 100) * 100) / 100;
}

/**
 * Margen sobre costo: (venta − compra) ÷ compra × 100.
 * Retorna null si el precio de compra no es válido.
 */
export function calcCatalogMarginPercent(
  precioCompra: number,
  precioVenta: number,
): number | null {
  if (precioCompra <= 0) {
    return null;
  }

  return roundCatalogMarginPercent(
    ((precioVenta - precioCompra) / precioCompra) * 100,
  );
}

export function averageCatalogMarginPercent(
  margins: Array<number | null>,
): number | null {
  const valid = margins.filter((margin): margin is number => margin !== null);

  if (valid.length === 0) {
    return null;
  }

  const sum = valid.reduce((acc, margin) => acc + margin, 0);

  return roundCatalogMarginPercent(sum / valid.length);
}
