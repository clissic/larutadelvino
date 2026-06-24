export interface SalesByDayItem {
  date: string;
  day: number;
  total: number;
  orders: number;
}

export interface TopProductItem {
  productId: string;
  productCode: string;
  productName: string;
  quantitySold: number;
  totalSold: number;
  rank: number;
}

export interface SalesByCategoryItem {
  categoryId: string | null;
  categoryName: string;
  total: number;
  percentage: number;
}

/** Detalle del valor de stock por producto. */
export interface StockValueByProduct {
  productId: string;
  stockActual: number;
  averageCost: number;
  value: number;
}

/** Ítem del detalle de valor de stock para el dashboard. */
export interface StockValueItem {
  productId: string;
  productCode: string;
  productName: string;
  linea: string;
  descripcion: string | null;
  presentacion: string;
  stockActual: number;
  averageCost: number;
  value: number;
}

export interface StockValueKpi {
  total: number;
  items: StockValueItem[];
}

/** Resultado del cálculo de valor de inventario. */
export interface StockValueResult {
  stockValue: number;
  byProduct: StockValueByProduct[];
}

/** Resultado del cálculo de ganancia bruta. */
export interface GrossProfitResult {
  grossProfit: number;
  salesTotal: number;
  costOfGoodsSold: number;
}

/** Ventas, ganancia y deudas de un mes (para cierre mensual). */
export interface MonthlyFinancialSummary {
  ventasTotal: number;
  gananciaBruta: number;
  cuentasPorCobrar: number;
}

export type StockRotationLevel = 'high' | 'medium' | 'low' | 'none';

export interface StockRotationKpi {
  value: number;
  level: StockRotationLevel;
  levelLabel: string;
  costOfGoodsSold: number;
  averageInventory: number;
  levelThresholds: {
    high: number;
    low: number;
  };
}

export interface LowStockProductItem {
  productId: string;
  ubicacionId: string;
  ubicacionNombre: string;
  linea: string;
  descripcion: string | null;
  presentacion: string;
  quantity: number;
}

export interface LowStockKpi {
  count: number;
  threshold: number;
  items: LowStockProductItem[];
}

export interface OverdueCustomerItem {
  clientId: string;
  clientCode: string;
  clientName: string;
  overdueBalance: number;
}

export interface OverdueCustomersKpi {
  count: number;
  creditDays: number;
  items: OverdueCustomerItem[];
}

export interface MonthlyOrderItem {
  orderId: string;
  date: string;
  clientName: string;
  locationName: string;
  total: number;
}

export interface MonthlyOrdersKpi {
  count: number;
  items: MonthlyOrderItem[];
}

export interface DashboardResponse {
  salesCurrentMonth: number;
  profitCurrentMonth: number;
  accountsReceivable: number;
  stockValue: StockValueKpi;
  lowStock: LowStockKpi;
  overdueCustomers: OverdueCustomersKpi;
  monthlyOrders: MonthlyOrdersKpi;
  stockRotation: StockRotationKpi;
  salesByDay: SalesByDayItem[];
  topProducts: TopProductItem[];
  salesByCategory: SalesByCategoryItem[];
}
