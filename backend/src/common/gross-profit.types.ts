export interface GrossProfitResult {
  grossProfit: number;
  /** Total facturado del período (Σ venta.total, con IVA). */
  salesTotal: number;
  /** Ventas netas de mercadería sin IVA, base del margen bruto. */
  merchandiseNetSales: number;
  costOfGoodsSold: number;
}

/** Contribución de compras históricas tratadas como vendidas en efectivo el mismo día. */
export interface HistoricasSalesInRange {
  /** Total facturado sintético (Σ cantidad × precioVenta con IVA). */
  salesTotal: number;
  /** Ventas netas de mercadería sin IVA (a precio de catálogo). */
  merchandiseNetSales: number;
  /** CPV de la mercadería histórica (costo de compra neto). */
  costOfGoodsSold: number;
  /** Ganancia bruta sintética. */
  grossProfit: number;
  count: number;
  byDay: Map<string, { total: number; count: number }>;
}

export interface PeriodRange {
  mes: number;
  anio: number;
  desde: Date;
  hasta: Date;
  daysInMonth: number;
}

export interface PurchaseCumulativePoint {
  fechaMs: number;
  cantidadAcumulada: number;
  costoAcumulado: number;
}
