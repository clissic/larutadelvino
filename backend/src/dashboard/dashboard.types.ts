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

export interface SalesByLocationItem {
  locationId: string;
  locationName: string;
  total: number;
  orders: number;
  percentage: number;
}

export interface SalesByPaymentMethodItem {
  paymentMethod: string;
  paymentMethodLabel: string;
  total: number;
  orders: number;
  percentage: number;
}

export interface PurchasesByDayItem {
  date: string;
  day: number;
  total: number;
  purchases: number;
}

export interface StockValueByProduct {
  productId: string;
  stockActual: number;
  averageCost: number;
  value: number;
}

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

export interface StockValueResult {
  stockValue: number;
  byProduct: StockValueByProduct[];
}

export interface StockByLocationItem {
  locationId: string;
  locationName: string;
  value: number;
  percentage: number;
}

export type { GrossProfitResult } from '../common/gross-profit.types';

export interface CatalogMarginProductItem {
  productId: string;
  productCode: string;
  productName: string;
  precioCompra: number;
  precioVenta: number;
  marginPercent: number | null;
}

export interface CatalogMarginKpi {
  averageMarginPercent: number | null;
  productCount: number;
  eligibleCount: number;
  items: CatalogMarginProductItem[];
}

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

export interface AccountsReceivableKpi {
  total: number;
  overdue: number;
}

export interface SupplierCreditItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  credit: number;
}

export interface SupplierCreditKpi {
  total: number;
  items: SupplierCreditItem[];
}

export interface SupplierPayableItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  balance: number;
}

export interface AccountsPayableKpi {
  total: number;
  overdue: number;
  items: SupplierPayableItem[];
  overdueItems: SupplierPayableItem[];
}

export interface CollectionsMonthKpi {
  total: number;
  count: number;
}

export interface CreditNotesMonthKpi {
  count: number;
  subtotal: number;
}

export interface PurchaseMonthItem {
  purchaseId: string;
  date: string;
  supplierName: string;
  total: number;
  creditApplied: number;
}

export interface PurchasesMonthKpi {
  count: number;
  subtotal: number;
  total: number;
  creditApplied: number;
  items: PurchaseMonthItem[];
}

export interface TopSupplierItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  total: number;
}

export interface MonthlyHistoryItem {
  mes: number;
  anio: number;
  label: string;
  salesTotal: number;
  grossProfit: number;
  accountsReceivable: number;
  isCurrentMonth: boolean;
}

export interface PeriodComparison {
  previousMes: number | null;
  previousAnio: number | null;
  salesChangePercent: number | null;
  profitChangePercent: number | null;
  accountsReceivableChangePercent: number | null;
}

export interface DashboardPeriod {
  mes: number;
  anio: number;
}

export interface DashboardResponse {
  period: DashboardPeriod;
  salesCurrentMonth: number;
  profitCurrentMonth: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
  grossMarginPercent: number;
  averageTicket: number;
  ordersCurrentMonth: number;
  accountsReceivable: number;
  accountsReceivableDetail: AccountsReceivableKpi;
  accountsPayable: AccountsPayableKpi;
  collectionsThisMonth: CollectionsMonthKpi;
  supplierCredit: SupplierCreditKpi;
  creditAppliedThisMonth: number;
  creditNotesThisMonth: CreditNotesMonthKpi;
  purchasesThisMonth: PurchasesMonthKpi;
  periodComparison: PeriodComparison;
  stockValue: StockValueKpi;
  lowStock: LowStockKpi;
  overdueCustomers: OverdueCustomersKpi;
  monthlyOrders: MonthlyOrdersKpi;
  stockRotation: StockRotationKpi;
  salesByDay: SalesByDayItem[];
  purchasesByDay: PurchasesByDayItem[];
  topProducts: TopProductItem[];
  salesByCategory: SalesByCategoryItem[];
  salesByLocation: SalesByLocationItem[];
  salesByPaymentMethod: SalesByPaymentMethodItem[];
  stockByLocation: StockByLocationItem[];
  monthlyHistory: MonthlyHistoryItem[];
  topSuppliers: TopSupplierItem[];
  catalogMargin: CatalogMarginKpi;
}
