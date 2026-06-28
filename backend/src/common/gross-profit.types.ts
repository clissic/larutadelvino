export interface GrossProfitResult {
  grossProfit: number;
  /** Total facturado del período (Σ venta.total, con IVA). */
  salesTotal: number;
  /** Ventas netas de mercadería sin IVA, base del margen bruto. */
  merchandiseNetSales: number;
  costOfGoodsSold: number;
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
